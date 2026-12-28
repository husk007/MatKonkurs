package com.example.data.generator

import com.example.data.model.Question
import com.example.data.model.QuestionOption
import com.squareup.moshi.Moshi
import kotlin.math.abs
import kotlin.random.Random

/**
 * Ogólnopolski Konkurs Przedmiotowy Fenek, regulamin 2026/27: klasy 1-4, 24 zadania zamknięte
 * A-D, 45 minut. Poprawna może być jedna, dwie, kilka, wszystkie albo żadna z czterech
 * odpowiedzi; punkt za zadanie tylko wtedy, gdy zaznaczono wyłącznie poprawne opcje (i tylko
 * je) - zaznaczenie zera opcji daje punkt wyłącznie wtedy, gdy żadna opcja nie jest poprawna.
 * Oryginalnie autorskie zadania wzorowane na publicznie opisanym formacie, bez kopiowania PDF.
 * Same catalog and rules as web/src/fenek-core.js.
 */
object FenekCore {
    data class Family(
        val id: String, val minGrade: Int, val topic: String, val style: String, val kind: String,
        val params: String, val rpn: String, val prompt: String, val solution: String, val optTemplate: String
    )
    data class Item(
        val family: String, val topic: String, val minGrade: Int, val style: String,
        val prompt: String, val solution: String, val options: List<String>, val correct: List<Int>
    )

    @Suppress("UNCHECKED_CAST")
    private val root: Map<String, Any?> by lazy {
        val stream = FenekCore::class.java.getResourceAsStream("/fenek.v1.json") ?: error("Missing Fenek catalog")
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
        (root["bank"] as List<List<Any?>>).map { f ->
            require(f.size == 10)
            Family(f[0] as String, (f[1] as Number).toInt(), f[2] as String, f[3] as String, f[4] as String, f[5] as String, f[6] as String, f[7] as String, f[8] as String, f[9] as String)
        }.also { fs -> require(fs.map { it.id }.toSet().size == fs.size && fs.all { it.minGrade in 1..4 && it.style in setOf("single", "multi", "claims") }) }
    }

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

    private val ROMAN = listOf(1000 to "M", 900 to "CM", 500 to "D", 400 to "CD", 100 to "C", 90 to "XC",
        50 to "L", 40 to "XL", 10 to "X", 9 to "IX", 5 to "V", 4 to "IV", 1 to "I")
    private fun toRoman(n: Long): String {
        require(n in 1..3999); var rest = n.toInt(); val sb = StringBuilder()
        for ((value, symbol) in ROMAN) { while (rest >= value) { sb.append(symbol); rest -= value } }
        return sb.toString()
    }

    fun render(text: String, v: Map<String, Long>): String = Regex("\\{([^{}]+)\\}").replace(text) { m ->
        val inner = m.groupValues[1]
        if (inner.startsWith("R:")) return@replace toRoman(v.getValue(inner.removePrefix("R:")))
        val p = inner.split('|'); val bare = p[0].startsWith("~"); val n = v.getValue(p[0].removePrefix("~")); require(p.size == 1 && !bare || p.size == 4)
        if (p.size == 1) n.toString() else { val a = abs(n); val w = if (a == 1L) p[1] else if (a % 10 in 2..4 && a % 100 !in 12..14) p[2] else p[3]; if (bare) w else "$n $w" }
    }

    private fun checkKind(kind: String, candidate: Long, ans: Long): Boolean = when (kind) {
        "even" -> candidate % 2 == 0L
        "odd" -> candidate % 2 != 0L
        "gt" -> candidate > ans
        "lt" -> candidate < ans
        "div" -> ans > 0 && candidate % ans == 0L
        "digits2" -> candidate in 10..99
        "digits3" -> candidate in 100..999
        else -> error("Unknown kind $kind")
    }

    fun instantiate(f: Family, grade: Int, r: Random32): Item {
        require(grade in 1..4 && grade >= f.minGrade)
        val ranges = f.params.split(',').filter { it.isNotBlank() }.associate { raw ->
            val x = raw.split(':'); require(x.size == 3); x[0] to (x[1].toInt() to x[2].toInt())
        }
        val v = linkedMapOf<String, Long>()
        for ((name, range) in ranges) {
            val (lo, hi) = range; require(lo <= hi && hi - lo <= 2000)
            v[name] = (lo + r.next(hi - lo + 1)).toLong()
        }
        for (e in f.rpn.split(';').filter { it.isNotBlank() }) {
            val x = e.split('=', limit = 2); require(x.size == 2 && x[0] !in v); v[x[0]] = expression(x[1], v)
        }
        if (f.kind == "div") {
            // A plain candidate is a multiple of `ans` with probability only 1/ans, so this
            // almost always produced zero correct options once `ans` grew past ~4 (owner report
            // 2026-12: whole papers of "mark all divisible by N" questions with no correct
            // answer among the four). Force a random 1-3 of the v0..v3 slots to be genuine
            // multiples near their original magnitude, and nudge the rest off any accidental
            // multiple, so the question always has a real, non-trivial answer to find. This
            // mutates `v` itself, before rendering, so the prompt's inline list of numbers and
            // the A-D options always show the identical, consistent values.
            val ans = v.getValue("ans")
            val slots = r.shuffle((0..3).toList()).take(1 + r.next(3)).toSet()
            for (i in 0..3) {
                val key = "v$i"; val x0 = v.getValue(key); val x = if (x0 == 0L) 1L else x0; val rem = x % ans
                v[key] = if (i in slots) { if (rem == 0L) x else if (x - rem >= ans) x - rem else x + (ans - rem) }
                else { if (rem == 0L) x + 1 else x }
            }
        }
        val prompt = render(f.prompt, v); val solution = render(f.solution, v)
        return when (f.style) {
            "single" -> {
                val ans = v.getValue("ans")
                val opts = linkedSetOf(ans); var d = 1L
                while (opts.size < 4) { for (x in listOf(ans - d, ans + d)) if (x >= 1 && opts.size < 4) opts.add(x); d++ }
                val shuffled = r.shuffle(opts.toList())
                val formatted = if (f.kind == "roman") shuffled.map { toRoman(it) } else shuffled.map { it.toString() }
                Item(f.id, f.topic, f.minGrade, f.style, prompt, solution, formatted, listOf(shuffled.indexOf(ans)))
            }
            "claims" -> {
                require(f.optTemplate.contains('|'))
                val opts = f.optTemplate.split('|').map { render(it, v) }
                require(opts.size == 4)
                val correct = (0..3).filter { v.getValue("shown$it") == v.getValue("true$it") }
                Item(f.id, f.topic, f.minGrade, f.style, prompt, solution, opts, correct)
            }
            else -> {
                val ans = v.getValue("ans")
                val candidates = listOf(v.getValue("v0"), v.getValue("v1"), v.getValue("v2"), v.getValue("v3"))
                val correct = candidates.indices.filter { checkKind(f.kind, candidates[it], ans) }
                Item(f.id, f.topic, f.minGrade, f.style, prompt, solution, candidates.map { it.toString() }, correct)
            }
        }
    }

    /** Prefers grade-specific families and avoids the previous paper where the bank allows; cumulative by grade. */
    fun select(grade: Int, count: Int, seed: Long, previous: List<String> = emptyList()): List<Item> {
        require(grade in 1..4 && count in 1..questionCount)
        val r = Random32(seed); val prev = previous.toSet()
        val pool = r.shuffle(families.filter { it.minGrade <= grade }); require(pool.size >= count)
        val chosen = pool.sortedBy { (grade - it.minGrade) * 2 + if (it.id in prev) 1 else 0 }.take(count)
        return r.shuffle(chosen).map { instantiate(it, grade, r) }
    }
}

object FenekQuestions {
    private fun adapt(x: FenekCore.Item, number: Int) = Question(
        id = java.util.UUID.randomUUID().toString(), number = number,
        type = "multiple_choice", prompt = x.prompt,
        options = x.options.mapIndexed { i, t -> QuestionOption(('A' + i).toString(), t) }, points = 1,
        difficulty = x.minGrade, skill = x.topic,
        subskills = listOf("mechanism:fenek-${x.family}", "source:${FenekCore.version}"),
        correctAnswer = if (x.style != "single" && x.correct.isEmpty()) "NONE" else x.correct.joinToString(",") { ('A' + it).toString() },
        fullSolution = x.solution
    )
    @Synchronized fun select(grade: Int, count: Int, rng: Random): List<Question> {
        val scope = "fenek:$grade:bank-v1:offline"
        val durable = GenerationMemory.read != null && GenerationMemory.write != null
        val previous = if (durable) GenerationMemory.recent(scope).firstOrNull().orEmpty() else emptyList()
        val rows = FenekCore.select(grade, count, rng.nextLong(), previous)
        if (durable) GenerationMemory.remember(scope, rows.map { it.family })
        return rows.mapIndexed { i, x -> adapt(x, i + 1) }
    }
    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> =
        FenekCore.families.filter { it.minGrade <= grade }.map { f ->
            { n, _, g, rng -> adapt(FenekCore.instantiate(f, g, FenekCore.Random32(rng.nextLong())), n) } }
}
