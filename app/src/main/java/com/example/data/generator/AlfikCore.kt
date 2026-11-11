package com.example.data.generator

import kotlin.math.abs

/** Original source-linked local practice. Pure JVM engine; no network or pupil data. */
object AlfikCore {
    const val VERSION = "alfik-sources-2026-v3"
    data class Profile(val grade: Int, val count: Int, val options: Int, val range: List<Int>,
        val families: List<String>, val topics: Set<String>, val sources: List<String>,
        val topicWeights: Map<String, Int> = emptyMap(), val visualTargetFull: Int = 0)
    data class Family(val id: String, val tier: Int, val topic: String, val grades: Set<Int>,
        val params: Map<String, List<Int>>, val variables: List<Pair<String, String>>,
        val prompt: String, val solution: String, val visualKind: String? = null)
    data class Catalog(val profiles: List<Profile>, val families: List<Family>) {
        fun profile(grade: Int): Profile = profiles.single { it.grade == grade }
        fun validate(): Catalog {
            require(profiles.map { it.grade }.sorted() == (1..8).toList())
            require(families.map { it.id }.distinct().size == families.size)
            for (p in profiles) {
                require(p.count == when (p.grade) { 1 -> 21; 2 -> 24; 3 -> 27; else -> 30 })
                require(p.options == if (p.grade == 1) 4 else 5)
                require(p.sources.size >= 2 && p.range.size == 2 && p.range[0] <= p.range[1])
                require(p.topicWeights.values.all { it in 0..5000 })
                require(p.visualTargetFull in 0..p.count)
                require(p.families.distinct().size == p.families.size)
                val pool = families.filter { it.id in p.families }
                require(pool.size == p.families.size && pool.all { p.grade in it.grades && it.topic in p.topics })
                require((1..3).all { tier -> pool.count { it.tier == tier } >= p.count / 3 })
            }
            return this
        }
    }
    data class Item(val family: String, val topic: String, val prompt: String, val answer: Long,
        val solution: String, val options: List<Long>, val points: Int, val difficulty: Int,
        val values: Map<String, Long>, val visualKind: String? = null)
    class Exhausted : IllegalStateException("Brak nowych wzorcow Alfika w tej puli. Nie utworzono powtorki. Wybierz generowanie AI.")
    class Random32(seed: Long) {
        private var state = seed and 0xffffffffL
        fun next(n: Int): Int {
            require(n > 0)
            state = (1664525L * state + 1013904223L) and 0xffffffffL
            return (state * n / 4294967296L).toInt()
        }
        fun <T> shuffle(input: List<T>): List<T> {
            val list = input.toMutableList()
            for (i in list.lastIndex downTo 1) { val j = next(i + 1); val x = list[i]; list[i] = list[j]; list[j] = x }
            return list
        }
    }
    fun expression(text: String, values: Map<String, Long>): Long {
        val stack = mutableListOf<Long>()
        val tokens = text.split(' ').filter { it.isNotEmpty() }
        require(tokens.size in 1..80)
        fun pop(): Long { require(stack.isNotEmpty()); return stack.removeAt(stack.lastIndex) }
        for (token in tokens) {
            val value = when (token) {
                "abs" -> abs(pop())
                "+", "-", "*", "/", "%", "min", "max", "gcd" -> {
                    val b = pop(); val a = pop()
                    when (token) {
                        "+" -> a + b; "-" -> a - b; "*" -> a * b
                        "/" -> { require(b != 0L && a % b == 0L); a / b }
                        "%" -> { require(b > 0 && a >= 0); a % b }
                        "min" -> minOf(a, b); "max" -> maxOf(a, b)
                        else -> { var x = abs(a); var y = abs(b); while (y != 0L) { val z = x % y; x = y; y = z }; x }
                    }
                }
                else -> token.toLongOrNull() ?: values[token] ?: error("Unknown arithmetic token")
            }
            require(value in -1000000000L..1000000000L)
            stack.add(value)
        }
        require(stack.size == 1)
        return stack.single()
    }
    fun render(text: String, values: Map<String, Long>): String = Regex("\\{([^{}]+)\\}").replace(text) { match ->
        val parts = match.groupValues[1].split('|'); val bare = parts[0].startsWith("~"); val number = values.getValue(parts[0].removePrefix("~"))
        require(parts.size == 1 && !bare || parts.size == 4)
        if (parts.size == 1) number.toString() else {
            val a = abs(number); val word = if (a == 1L) parts[1] else if (a % 10 in 2..4 && a % 100 !in 12..14) parts[2] else parts[3]
            if (bare) word else "$number $word"
        }
    }
    fun instantiate(catalog: Catalog, family: Family, grade: Int, points: Int, rng: Random32, level: Int = 0): Item {
        val p = catalog.profile(grade)
        require(grade in family.grades && family.id in p.families && family.topic in p.topics && level in -1..1)
        require(points in 3..5)
        val values = linkedMapOf<String, Long>()
        for (name in listOf("a", "b", "c")) {
            val range = family.params[name] ?: if (name == "c") (if (grade <= 3) listOf(1, 3) else listOf(2, 6)) else p.range
            require(range.size == 2 && range[0] <= range[1] && range[1] - range[0] <= 1000)
            val middle = (range[0] + range[1]) / 2
            val low = if (level > 0) middle else range[0]; val high = if (level < 0) middle else range[1]
            values[name] = (low + rng.next(high - low + 1)).toLong()
        }
        for ((name, formula) in family.variables) {
            require(name.matches(Regex("[a-zA-Z][a-zA-Z0-9_]{0,30}")) && name !in values)
            values[name] = expression(formula, values)
        }
        val answer = values.getValue("ans")
        val options = linkedSetOf(answer)
        var offset = 1L
        while (options.size < p.options) {
            for (value in listOf(answer - offset, answer + offset)) {
                if ((answer < 0 || value >= 0) && options.size < p.options) options.add(value)
            }
            offset++
        }
        return Item(family.id, family.topic, render(family.prompt, values), answer,
            render(family.solution, values), rng.shuffle(options.toList()), points,
            (family.tier + 1 + level).coerceIn(1, 5), values.toMap(), family.visualKind)
    }
    fun select(catalog: Catalog, grade: Int, points: List<Int>, seed: Long, recent: List<List<String>> = emptyList(), level: Int = 0): List<Item> {
        val profile = catalog.profile(grade)
        require(points.size in 1..profile.count && points.all { it in 3..5 } && recent.size <= 3)
        require(recent.all { it.size <= 30 && it.distinct().size == it.size && it.all(profile.families::contains) })
        val excluded = recent.flatten().toSet()
        val rng = Random32(seed)
        val buckets = (1..3).associateWith { tier -> rng.shuffle(catalog.families.filter {
            it.id in profile.families && it.tier == tier && it.id !in excluded
        }).toMutableList() }
        for (tier in 1..3) if (buckets.getValue(tier).size < points.count { it == tier + 2 }) throw Exhausted()
        // Independently indexed source evidence tempers topics. Keep variety: sixfold
        // diminishing returns within a sheet. Integer cross-products avoid float
        // rounding/parity drift across Kotlin and JavaScript. Random shuffle breaks ties.
        val seen = mutableMapOf<String, Int>()
        val visualTarget = if (profile.visualTargetFull == 0) 0 else
            ((points.size * profile.visualTargetFull + profile.count - 1) / profile.count)
                .coerceAtLeast(if (points.size >= 5) 1 else 0)
        var visualCount = 0
        return points.mapIndexed { index, score ->
            val bucket = buckets.getValue(score - 2)
            val remainingSlots = points.size - index
            val stillNeeded = (visualTarget - visualCount).coerceAtLeast(0)
            val visualIndexes = bucket.indices.filter { bucket[it].visualKind != null }
            if (stillNeeded > 0 && remainingSlots <= stillNeeded && visualIndexes.isEmpty()) throw Exhausted()
            val candidateIndexes = if (stillNeeded > 0 && visualIndexes.isNotEmpty()) visualIndexes else bucket.indices.toList()
            var best = candidateIndexes.first()
            for (i in candidateIndexes.drop(1)) {
                val candidate = bucket[i]; val chosen = bucket[best]
                // Owner report 2026-11-11: families written for fewer (older) grades beat the shared ones.
                val lhs = (profile.topicWeights.getOrDefault(candidate.topic, 0) + 8).toLong() * (9 - candidate.grades.size) *
                    (1 + 6 * seen.getOrDefault(chosen.topic, 0))
                val rhs = (profile.topicWeights.getOrDefault(chosen.topic, 0) + 8).toLong() * (9 - chosen.grades.size) *
                    (1 + 6 * seen.getOrDefault(candidate.topic, 0))
                if (lhs > rhs) best = i
            }
            val family = bucket.removeAt(best)
            seen[family.topic] = seen.getOrDefault(family.topic, 0) + 1
            if (family.visualKind != null) visualCount++
            instantiate(catalog, family, grade, score, rng, level)
        }
    }
}
