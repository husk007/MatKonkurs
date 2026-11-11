package com.example.data.generator

import kotlin.math.abs

/** Finite authored Olimpus practice based on abstract archive evidence, never source prompts. */
object OlimpusCore {
    const val VERSION = "olimpus-sources-2026-v1"

    data class Profile(
        val grade: Int, val count: Int, val optionCount: Int, val durationMinutes: Int,
        val startPoints: Int, val sourceIds: List<String>, val visualTargetFull: Int,
        val weights: Map<String, Int>, val eligibleFamilyCount: Int
    )

    data class Family(
        val id: String, val difficulty: Int, val topic: String, val minimumGrade: Int,
        val params: String, val formulas: String, val prompt: String, val solution: String,
        val decisionStyle: Int
    )

    data class Catalog(val profiles: List<Profile>, val families: List<Family>) {
        fun profile(grade: Int): Profile = profiles.single { it.grade == grade }
        fun validate(): Catalog {
            require(profiles.map { it.grade }.sorted() == (4..8).toList())
            require(families.size == 81 && families.map { it.id }.toSet().size == families.size)
            profiles.forEach { p ->
                require(p.count == 30 && p.optionCount == 4 && p.durationMinutes == 80 && p.startPoints == 120)
                require(p.sourceIds.size == 2 && p.visualTargetFull in 0..30)
                val eligible = families.filter { it.minimumGrade <= p.grade }
                require(eligible.size == p.eligibleFamilyCount && eligible.size >= 60)
                require(eligible.all { it.topic in p.weights })
            }
            require(families.all { it.minimumGrade in 4..8 && it.decisionStyle in 0..6 })
            return this
        }
    }

    data class Item(
        val family: String, val topic: String, val prompt: String, val answer: Long,
        val solution: String, val options: List<String>, val correctIndices: List<Int>,
        val points: Int = 4, val difficulty: Int, val values: Map<String, Long>
    )

    class Exhausted : IllegalStateException(
        "Brak nowych konstrukcji Olimpus dla tej klasy. Nie utworzono kosmetycznej powtórki. Wybierz AI."
    )

    class Random32(seed: Long) {
        private var state = seed and 0xffffffffL
        fun next(n: Int): Int {
            require(n > 0)
            state = (1664525L * state + 1013904223L) and 0xffffffffL
            return (state * n / 4294967296L).toInt()
        }
        fun <T> shuffle(xs: List<T>): List<T> {
            val a = xs.toMutableList()
            for (i in a.lastIndex downTo 1) {
                val j = next(i + 1); val t = a[i]; a[i] = a[j]; a[j] = t
            }
            return a
        }
    }

    fun expression(text: String, values: Map<String, Long>): Long {
        val stack = mutableListOf<Long>()
        val tokens = text.split(' ').filter { it.isNotBlank() }
        require(tokens.size in 1..120)
        fun pop(): Long { require(stack.isNotEmpty()); return stack.removeAt(stack.lastIndex) }
        for (t in tokens) {
            val value = if (t == "abs") abs(pop()) else if (t in setOf("+", "-", "*", "/", "%", "min", "max", "gcd", "lcm", "pow")) {
                val b = pop(); val a = pop()
                when (t) {
                    "+" -> a + b
                    "-" -> a - b
                    "*" -> a * b
                    "/" -> { require(b != 0L && a % b == 0L); a / b }
                    "%" -> { require(b > 0 && a >= 0); a % b }
                    "min" -> minOf(a, b)
                    "max" -> maxOf(a, b)
                    "gcd" -> { var x = abs(a); var y = abs(b); while (y != 0L) { val z = x % y; x = y; y = z }; x }
                    "lcm" -> {
                        var x = abs(a); var y = abs(b); val aa = x; val bb = y
                        while (y != 0L) { val z = x % y; x = y; y = z }
                        if (x == 0L) 0L else aa / x * bb
                    }
                    else -> { require(b in 0..10); var z = 1L; repeat(b.toInt()) { z *= a; require(abs(z) <= 1_000_000_000L) }; z }
                }
            } else t.toLongOrNull() ?: values[t] ?: error("Unknown arithmetic symbol: $t")
            require(value in -1_000_000_000L..1_000_000_000L)
            stack += value
        }
        require(stack.size == 1)
        return stack.single()
    }

    fun render(text: String, values: Map<String, Long>): String = Regex("\\{([^{}]+)\\}").replace(text) { m ->
        val p = m.groupValues[1].split('|'); val bare = p[0].startsWith("~"); val n = values.getValue(p[0].removePrefix("~")); require(p.size == 1 && !bare || p.size == 4)
        if (p.size == 1) n.toString() else {
            val a = abs(n)
            val word = if (a == 1L) p[1] else if (a % 10 in 2..4 && a % 100 !in 12..14) p[2] else p[3]
            if (bare) word else "$n $word"
        }
    }

    data class Decisions(val options: List<String>, val correct: List<Int>)

    fun decisions(answer: Long, style: Int, r: Random32): Decisions {
        require(style in 0..6)
        val rows: List<Pair<String, Boolean>> = when (style) {
            0 -> listOf(answer.toString() to true, (answer + 1).toString() to false, (answer - 1).toString() to false, (answer + 2).toString() to false)
            1 -> listOf(answer.toString() to true, "${answer + 1} - 1" to true, "${answer * 2} : 2" to true, (answer + 2).toString() to false)
            2 -> listOf(
                "Wynik jest parzysty." to (answer % 2L == 0L),
                "Wynik jest podzielny przez 3." to (answer % 3L == 0L),
                "Wynik jest dodatni." to (answer > 0),
                "Wynik jest większy niż ${answer - 1}." to true
            )
            3 -> listOf(
                "Wynik jest równy $answer." to true,
                "Wynik jest większy niż ${answer - 1}." to true,
                "Wynik jest mniejszy niż $answer." to false,
                "Wynik jest co najmniej ${answer + 1}." to false
            )
            4 -> listOf(
                "Reszta z dzielenia wyniku przez 2 wynosi ${((answer % 2L) + 2L) % 2L}." to true,
                "Wynik jest podzielny przez 5." to (answer % 5L == 0L),
                "Wynik jest podzielny przez 3." to (answer % 3L == 0L),
                "Wynik nie przekracza $answer." to true
            )
            5 -> listOf(
                "Wynik jest równy ${answer + 1}." to false,
                "Wynik jest mniejszy niż ${answer - 1}." to false,
                "Wynik jest większy niż ${answer + 1}." to false,
                "Wynik jest równy ${answer - 2}." to false
            )
            else -> listOf(
                "Wynik jest równy $answer." to true,
                "Wynik jest co najmniej $answer." to true,
                "Wynik jest co najwyżej $answer." to true,
                "Wynik leży między ${answer - 1} i ${answer + 1}." to true
            )
        }
        val shuffled = r.shuffle(rows)
        require(shuffled.size == 4 && shuffled.map { it.first }.toSet().size == 4)
        return Decisions(shuffled.map { it.first }, shuffled.mapIndexedNotNull { i, x -> i.takeIf { x.second } })
    }

    fun instantiate(c: Catalog, f: Family, grade: Int, r: Random32, level: Int = 0): Item {
        require(grade in 4..8 && grade >= f.minimumGrade && level in -1..1)
        require(f.topic in c.profile(grade).weights)
        val ranges = f.params.split(',').filter { it.isNotBlank() }.associate { raw ->
            val x = raw.split(':'); require(x.size == 3); x[0] to listOf(x[1].toInt(), x[2].toInt())
        }
        val v = linkedMapOf<String, Long>()
        for (name in listOf("a", "b", "c")) {
            val rg = ranges[name] ?: continue
            require(rg[0] <= rg[1] && rg[1] - rg[0] <= 1000)
            val mid = (rg[0] + rg[1]) / 2
            val lo = if (level > 0) mid else rg[0]
            val hi = if (level < 0) mid else rg[1]
            v[name] = (lo + r.next(hi - lo + 1)).toLong()
        }
        for (entry in f.formulas.split(';').filter { it.isNotBlank() }) {
            val x = entry.split('=', limit = 2)
            require(x.size == 2 && x[0].matches(Regex("[a-zA-Z][a-zA-Z0-9_]*")) && x[0] !in v)
            v[x[0]] = expression(x[1], v)
        }
        val answer = v.getValue("ans")
        val d = decisions(answer, f.decisionStyle, r)
        return Item(f.id, f.topic, render(f.prompt, v), answer, render(f.solution, v), d.options, d.correct,
            difficulty = (f.difficulty + level).coerceIn(1, 5), values = v.toMap())
    }

    fun select(c: Catalog, grade: Int, count: Int, seed: Long, recent: List<List<String>> = emptyList(), level: Int = 0): List<Item> {
        val p = c.profile(grade)
        require(count in 1..p.count && recent.size <= 3 && level in -1..1)
        val eligible = c.families.filter { it.minimumGrade <= grade }
        val ids = eligible.map { it.id }.toSet()
        require(recent.all { row -> row.size <= c.families.size && row.distinct().size == row.size && row.all(ids::contains) })
        val excluded = recent.flatten().toSet(); val r = Random32(seed)
        val pool = r.shuffle(eligible.filter { it.id !in excluded }).toMutableList()
        if (pool.size < count) throw Exhausted()
        val seen = mutableMapOf<String, Int>(); val picked = mutableListOf<Family>()
        val target=SourceVisualPolicy.scaledTarget("olimpus",grade,null,count,p.count)
        var visualCount=0
        repeat(count) {
            val preferred=if(visualCount<target) pool.indices.filter{SourceVisualPolicy.isVisualFamily(pool[it].id)}
                else pool.indices.filter{!SourceVisualPolicy.isVisualFamily(pool[it].id)}
            val candidates=if(preferred.isNotEmpty())preferred else pool.indices.toList()
            var best = candidates.first()
            for (i in candidates.drop(1)) {
                val a = pool[i]; val b = pool[best]
                val lhs = (p.weights.getOrDefault(a.topic, 0) + 2).toLong() * (1 + 5 * seen.getOrDefault(b.topic, 0))
                val rhs = (p.weights.getOrDefault(b.topic, 0) + 2).toLong() * (1 + 5 * seen.getOrDefault(a.topic, 0))
                if (lhs > rhs) best = i
            }
            val f = pool.removeAt(best); seen[f.topic] = seen.getOrDefault(f.topic, 0) + 1; picked += f
            if(SourceVisualPolicy.isVisualFamily(f.id))visualCount++
        }
        if(visualCount<target)throw Exhausted()
        return picked.map { instantiate(c, it, grade, r, level) }
    }
}
