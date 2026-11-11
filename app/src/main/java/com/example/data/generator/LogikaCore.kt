package com.example.data.generator

import com.example.data.model.DifficultyLevel
import com.example.data.model.Question
import com.example.data.model.QuestionOption
import com.squareup.moshi.Moshi
import kotlin.math.abs
import kotlin.random.Random

/**
 * Olimpus Logika (Olimpiada Zadań Logicznych), regulamin 2026/27: 26 pytań, 4 stwierdzenia A-D,
 * z których prawdziwe jest od jednego do wszystkich, 45 minut, start 104, maks. 208.
 * Same catalog and rules as web/src/logika-core.js.
 */
object LogikaCore {
    data class Family(val id: String, val level: Int, val topic: String, val params: String, val rpn: String, val prompt: String, val solution: String)
    data class Item(val family: String, val topic: String, val level: Int, val prompt: String, val answer: Long,
                    val solution: String, val options: List<String>, val correct: List<Int>)

    @Suppress("UNCHECKED_CAST")
    private val root: Map<String, Any?> by lazy {
        val stream = LogikaCore::class.java.getResourceAsStream("/logika.v1.json") ?: error("Missing Logika catalog")
        Moshi.Builder().build().adapter(Map::class.java).fromJson(stream.bufferedReader(Charsets.UTF_8).use { it.readText() }) as Map<String, Any?>
    }
    val version: String get() = root["version"] as String
    @Suppress("UNCHECKED_CAST")
    private val profile: Map<String, Any?> get() = root["profile"] as Map<String, Any?>
    val questionCount get() = (profile["questionCount"] as Number).toInt()
    val durationMinutes get() = (profile["durationMinutes"] as Number).toInt()
    val startPoints get() = (profile["startPoints"] as Number).toInt()
    @Suppress("UNCHECKED_CAST")
    val families: List<Family> by lazy {
        (root["bank"] as List<List<Any?>>).map { f -> require(f.size == 7)
            Family(f[0] as String, (f[1] as Number).toInt(), f[2] as String, f[3] as String, f[4] as String, f[5] as String, f[6] as String) }
            .also { fs -> require(fs.map { it.id }.toSet().size == fs.size && fs.all { it.level in 1..3 }) }
    }
    @Suppress("UNCHECKED_CAST")
    fun level(grade: Int): Int { require(grade in 1..8)
        return (profile["levels"] as Map<String, List<Number>>).entries.first { (_, gs) -> gs.any { it.toInt() == grade } }.key.toInt() }

    class Random32(seed: Long) {
        private var state = seed and 0xffffffffL
        fun next(n: Int): Int { require(n > 0); state = (1664525L * state + 1013904223L) and 0xffffffffL; return (state * n / 4294967296L).toInt() }
        fun <T> shuffle(xs: List<T>): List<T> { val a = xs.toMutableList(); for (i in a.lastIndex downTo 1) { val j = next(i + 1); val t = a[i]; a[i] = a[j]; a[j] = t }; return a }
    }

    fun expression(text: String, v: Map<String, Long>): Long {
        val stack = mutableListOf<Long>(); val tokens = text.split(' ').filter { it.isNotBlank() }; require(tokens.size in 1..80)
        fun pop(): Long { require(stack.isNotEmpty()); return stack.removeAt(stack.lastIndex) }
        for (t in tokens) {
            val x = when (t) {
                "+", "-", "*", "/", "%", "min", "max", "pow" -> { val b = pop(); val a = pop()
                    when (t) { "+" -> a + b; "-" -> a - b; "*" -> a * b
                        "/" -> { require(b != 0L && a % b == 0L); a / b }
                        "%" -> { require(b > 0 && a >= 0); a % b }
                        "min" -> minOf(a, b); "max" -> maxOf(a, b)
                        else -> { require(b in 0..10); var r = 1L; repeat(b.toInt()) { r *= a }; r } } }
                else -> t.toLongOrNull() ?: v[t] ?: error("Unknown token $t")
            }
            require(abs(x) <= 1_000_000_000L); stack += x
        }
        require(stack.size == 1); return stack[0]
    }
    fun render(text: String, v: Map<String, Long>): String = Regex("\\{([^{}]+)\\}").replace(text) { m ->
        val p = m.groupValues[1].split('|'); val bare = p[0].startsWith("~"); val n = v.getValue(p[0].removePrefix("~")); require(p.size == 1 && !bare || p.size == 4)
        if (p.size == 1) n.toString() else { val a = abs(n); val w = if (a == 1L) p[1] else if (a % 10 in 2..4 && a % 100 !in 12..14) p[2] else p[3]; if (bare) w else "$n $w" }
    }

    private val kinds = mapOf(1 to listOf("eq", "gt", "lt", "parity"), 2 to listOf("eq", "gt", "lt", "parity", "div", "rem", "digits"),
        3 to listOf("eq", "gt", "lt", "parity", "div", "rem", "digits", "prime", "square"))
    private fun isPrime(x: Long): Boolean { if (x < 2) return false; var d = 2L; while (d * d <= x) { if (x % d == 0L) return false; d++ }; return true }
    private fun isSquare(x: Long): Boolean { if (x < 0) return false; val q = Math.round(Math.sqrt(x.toDouble())); return q * q == x }
    private fun claim(kind: String, ans: Long, want: Boolean, r: Random32): String? = when (kind) {
        "eq" -> "Wynik jest równy ${if (want) ans else ans + (if (r.next(2) == 1) 1 else -1) * (1 + r.next(3))}."
        "gt" -> "Wynik jest większy od ${if (want) ans - 1 - r.next(5) else ans + r.next(5)}."
        "lt" -> "Wynik jest mniejszy od ${if (want) ans + 1 + r.next(5) else ans - r.next(5)}."
        "parity" -> "Wynik jest liczbą ${if (want == (ans % 2 == 0L)) "parzystą" else "nieparzystą"}."
        "div" -> { val ds = listOf(3L, 4L, 5L, 6L, 7L, 9L).filter { (ans % it == 0L) == want }; if (ds.isEmpty()) null else "Wynik jest podzielny przez ${ds[r.next(ds.size)]}." }
        "rem" -> { val d = 3 + r.next(5); val real = (ans % d).toInt(); "Reszta z dzielenia wyniku przez $d jest równa ${if (want) real else (real + 1 + r.next(d - 1)) % d}." }
        "digits" -> { val s = ans.toString().sumOf { it - '0' }; "Suma cyfr wyniku wynosi ${if (want) s else s + 1 + r.next(3)}." }
        "prime" -> if (isPrime(ans) == want) "Wynik jest liczbą pierwszą." else null
        "square" -> if (isSquare(ans) == want) "Wynik jest kwadratem liczby całkowitej." else null
        else -> null
    }
    /** Four statements; 1-4 true, each non-empty pattern equally likely. */
    fun statements(ans: Long, level: Int, r: Random32): Pair<List<String>, List<Int>> {
        require(ans >= 0); val pattern = 1 + r.next(15); val truth = List(4) { (pattern shr it) and 1 == 1 }
        val used = mutableSetOf<String>(); val out = mutableListOf<String>()
        for (want in truth) { var text: String? = null
            for (k in r.shuffle(kinds.getValue(level).filter { it !in used })) { text = claim(k, ans, want, r); if (text != null) { used += k; break } }
            out += requireNotNull(text) }
        return out to truth.indices.filter { truth[it] }
    }
    fun instantiate(f: Family, grade: Int, r: Random32): Item {
        val level = level(grade); require(f.level <= level)
        val ranges = f.params.split(',').filter { it.isNotBlank() }.associate { val x = it.split(':'); require(x.size == 3); x[0] to (x[1].toInt() to x[2].toInt()) }
        val v = linkedMapOf<String, Long>()
        for (name in listOf("a", "b", "c")) { val (lo, hi) = ranges[name] ?: if (name == "c") 1 to 3 else 2 to 9; require(lo <= hi); v[name] = (lo + r.next(hi - lo + 1)).toLong() }
        for (e in f.rpn.split(';')) { val x = e.split('=', limit = 2); require(x.size == 2 && x[0] !in v); v[x[0]] = expression(x[1], v) }
        val ans = v.getValue("ans"); val (options, correct) = statements(ans, level, r)
        return Item(f.id, f.topic, f.level, render(f.prompt, v), ans, render(f.solution, v), options, correct)
    }
    /** Prefers the paper's own level and avoids the previous paper where the bank allows. */
    fun select(grade: Int, count: Int, seed: Long, previous: List<String> = emptyList()): List<Item> {
        val level = level(grade); require(count in 1..questionCount)
        val r = Random32(seed); val prev = previous.toSet()
        val pool = r.shuffle(families.filter { it.level <= level }); require(pool.size >= count)
        val chosen = pool.sortedBy { (level - it.level) * 2 + if (it.id in prev) 1 else 0 }.take(count)
        return r.shuffle(chosen).map { instantiate(it, grade, r) }
    }
}

object LogikaQuestions {
    private fun adapt(x: LogikaCore.Item, number: Int) = Question(
        id = java.util.UUID.randomUUID().toString(), number = number, type = "multiple_choice", prompt = x.prompt,
        options = x.options.mapIndexed { i, t -> QuestionOption(('A' + i).toString(), t) }, points = 4, difficulty = 1 + x.level,
        skill = x.topic, subskills = listOf("mechanism:logika-${x.family}", "source:${LogikaCore.version}"),
        correctAnswer = x.correct.joinToString(",") { ('A' + it).toString() }, fullSolution = x.solution)
    @Synchronized fun select(grade: Int, count: Int, rng: Random): List<Question> {
        val scope = "logika:${LogikaCore.level(grade)}:bank-v1:offline"
        val durable = GenerationMemory.read != null && GenerationMemory.write != null
        val previous = if (durable) GenerationMemory.recent(scope).firstOrNull().orEmpty() else emptyList()
        val rows = LogikaCore.select(grade, count, rng.nextLong(), previous)
        if (durable) GenerationMemory.remember(scope, rows.map { it.family })
        return rows.mapIndexed { i, x -> adapt(x, i + 1) }
    }
    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> =
        LogikaCore.families.filter { it.level <= LogikaCore.level(grade) }.map { f ->
            { n, _, g, rng -> adapt(LogikaCore.instantiate(f, g, LogikaCore.Random32(rng.nextLong())), n) } }
}
