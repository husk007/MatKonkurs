package regression

import com.example.diagnostics.*
import com.example.ui.viewmodel.GenerationTaskRunner
import java.io.File
import java.nio.file.Files
import java.util.concurrent.atomic.AtomicInteger
import kotlinx.coroutines.*

fun main() = runBlocking {
    var tests = 0
    fun test(name: String, block: () -> Unit) { block(); println("PASS $name"); tests++ }
    val root = Files.createTempDirectory("mk-journal-test-").toFile()
    try {
        fun dir(name: String) = File(root, name)
        val secret = "Bearer eySECRET pupil PUPIL_SENTINEL answer=126 https://test?token=private"
        val cause = IllegalArgumentException(secret)
        cause.stackTrace = arrayOf(StackTraceElement("com.example.Generator", "generate", "Generator.kt", 42))
        val failure = IllegalStateException(secret, cause)
        failure.stackTrace = arrayOf(StackTraceElement("com.example.Exam", "start", "Exam.kt", 20))
        failure.addSuppressed(RuntimeException(secret))
        test("trace retains types and source line, drops messages/PII/URLs/suppressed") {
            val report = SafeDiagnosticTrace.format(failure)
            check("IllegalArgumentException" in report && "Generator.kt:42" in report)
            for (word in listOf("eySECRET", "PUPIL_SENTINEL", "answer=126", "token=", "https://")) check(word !in report)
        }
        test("hostile stack metadata is bounded and sanitized") {
            val error = IllegalStateException(secret)
            error.stackTrace = arrayOf(StackTraceElement("evil\n$secret", "run", "/secret?token=$secret", 12))
            val text = SafeDiagnosticTrace.format(error)
            check("eySECRET" !in text && "[omitted]" in text && text.length <= 12_000)
        }
        test("cause cycle terminates") {
            val a = Exception(); val b = Exception(a); a.initCause(b)
            check(SafeDiagnosticTrace.format(a).length < 12_000)
        }
        val journal = DiagnosticJournal(dir("rotation"), maxBytes = 1024, fileCount = 3)
        test("events persist across journal instances") {
            journal.write(DiagnosticEvent.APP_STARTED)
            check("APP_STARTED" in DiagnosticJournal(dir("rotation"), 1024, 3).report())
        }
        test("generation event includes bounded contest and request parameters") {
            val context = DiagnosticContext(run = "deadbeef", source = "ai",
                contest = "kangur", grade = 2, stage = "1", mode = "quick",
                difficulty = "contest", questions = 5, model = "gemini-3.5-flash-lite",
                phase = "write", attempt = 2, errorCode = "unrelated-grid", elapsedMs = 8700)
            journal.write(DiagnosticEvent.GENERATION_QUALITY_REJECTED, context = context)
            val report = journal.report()
            for (value in listOf("run=deadbeef", "contest=kangur", "grade=2",
                    "stage=stage_1", "questions=5", "mode=quick", "attempt=2",
                    "reason=unrelated-grid", "elapsedMs=8700"))
                check(value in report)
        }
        test("diagnostic context rejects arbitrary user text and secrets") {
            val unsafe = DiagnosticContext(run = secret, source = secret,
                contest = secret, grade = 999, stage = secret, mode = secret,
                difficulty = secret, model = secret, phase = secret,
                errorCode = secret, questions = -1, reviewQuestions = 9999)
            val line = unsafe.safeFields()
            for (word in listOf("eySECRET", "PUPIL_SENTINEL", "answer=126", "token=", "https://"))
                check(word !in line)
            check("run=invalid" in line && "contest=other" in line &&
                "stage=other" in line && "questions=out-of-range" in line)
        }
        test("rotation caps file count and every file size") {
            repeat(1000) { journal.write(DiagnosticEvent.GENERATION_FAILED, failure) }
            val files = dir("rotation").listFiles()!!.filter { it.name.endsWith(".log") }
            check(files.size == 3 && files.all { it.length() <= 1024 })
            check(journal.report().length < 3600)
        }
        test("fatal survives subsequent rotation") {
            journal.write(DiagnosticEvent.UNCAUGHT_EXCEPTION, failure, fatal = true)
            repeat(300) { journal.write(DiagnosticEvent.APP_STARTED) }
            check("=== LAST UNCAUGHT EXCEPTION ===" in journal.report())
            check("Generator.kt:42" in journal.report())
        }
        test("seven-day retention removes stale logs and crash record on read") {
            var now = 2_000_000_000_000L
            val retained = DiagnosticJournal(dir("retention"), clock = { now })
            retained.write(DiagnosticEvent.UNCAUGHT_EXCEPTION, failure, true)
            now += 8L * 24 * 60 * 60 * 1000
            check("UNCAUGHT_EXCEPTION" !in retained.report())
        }
        test("clear removes log/crash files without touching unrelated data") {
            val unrelated = File(dir("rotation"), "database.db").apply { writeText("keep") }
            journal.clear()
            check("APP_STARTED" !in journal.report())
            check(unrelated.readText() == "keep")
        }
        test("crash handler delegates exactly once, with same exception and thread") {
            val count = AtomicInteger()
            DiagnosticCrashHandler(journal, Thread.UncaughtExceptionHandler { thread, error ->
                check(thread === Thread.currentThread()); check(error === failure); count.incrementAndGet()
            }).uncaughtException(Thread.currentThread(), failure)
            check(count.get() == 1)
        }
        test("I/O failure cannot swallow or replace the original crash") {
            val broken = dir("not-a-directory").apply { writeText("blocked") }
            val count = AtomicInteger()
            DiagnosticCrashHandler(DiagnosticJournal(broken), Thread.UncaughtExceptionHandler { _, error ->
                check(error === failure); count.incrementAndGet()
            }).uncaughtException(Thread.currentThread(), failure)
            check(count.get() == 1)
        }
        test("concurrent writers preserve the size cap and event boundaries") {
            val parallel = DiagnosticJournal(dir("parallel"), 4096, 4)
            val workers = (1..8).map { Thread { repeat(150) { parallel.write(DiagnosticEvent.SCREEN_HOME) } }.apply { start() } }
            workers.forEach { it.join() }
            check(dir("parallel").listFiles()!!.all { it.length() <= 4096 })
            check(parallel.report().lines().filter { "SCREEN_HOME" in it }.all { it.endsWith(" SCREEN_HOME") })
        }
        val target = DiagnosticJournal(dir("async"))
        LocalDiagnostics.install(target)
        test("async export flushes earlier events and never emits secret exception text") {
            LocalDiagnostics.event(DiagnosticEvent.GENERATION_FAILED, failure)
            val report = LocalDiagnostics.report()
            check("GENERATION_FAILED" in report && "eySECRET" !in report)
        }
        test("async clear follows already queued writes") {
            repeat(30) { LocalDiagnostics.event(DiagnosticEvent.APP_STARTED) }
            LocalDiagnostics.clear()
            check("APP_STARTED" !in LocalDiagnostics.report())
        }
        val runner = GenerationTaskRunner(this)
        var failures = 0
        var finished = 0
        runner.start({ failures++ }, { finished++ }) { throw failure }
        yield()
        test("handled generation error is logged and preserves failure/finished callbacks") {
            check(failures == 1 && finished == 1)
            val report = LocalDiagnostics.report()
            check("GENERATION_FAILED" in report && "Generator.kt:42" in report)
        }
        runner.start({ error("cancellation is not failure") }, {}) { delay(10000) }
        yield(); runner.cancel(); yield()
        test("generation cancellation is recorded, not mislabeled as failure") {
            check("GENERATION_CANCELLED" in LocalDiagnostics.report())
        }
        LocalDiagnostics.clear()
        println("$tests diagnostic tests passed (JVM; not an Android build)")
    } finally { root.deleteRecursively() }
}
