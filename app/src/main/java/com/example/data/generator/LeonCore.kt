package com.example.data.generator

import kotlin.math.abs

/** Finite, authored LEON practice. Source PDFs provide abstract topic evidence only. */
object LeonCore {
    const val VERSION = "leon-sources-2026-v1"
    data class Profile(
        val grade: Int, val count: Int, val optionCount: Int, val durationMinutes: Int,
        val sources: List<String>, val weights: Map<String, Int>, val families: List<String>
    )
    data class Family(
        val id: String, val difficulty: Int, val topic: String, val minimumGrade: Int,
        val params: String, val formulas: String, val prompt: String, val solution: String
    )
    data class Catalog(val profiles: List<Profile>, val families: List<Family>) {
        fun profile(grade: Int) = profiles.single { it.grade == grade }
        fun validate(): Catalog {
            require(profiles.map { it.grade }.sorted() == (1..8).toList())
            require(families.size == 126 && families.map { it.id }.toSet().size == families.size)
            for (p in profiles) {
                require(p.count == listOf(25,25,26,25,29,29,29,29)[p.grade - 1])
                require(p.optionCount == 4 && p.sources.size == 1)
                require(p.families.distinct().size == p.families.size && p.families.size >= 2 * p.count)
                require(p.weights.values.all { it in 0..50 })
                val allowed = families.filter { it.id in p.families }
                require(allowed.size == p.families.size && allowed.all { it.minimumGrade <= p.grade && it.topic in p.weights })
            }
            return this
        }
    }
    data class Item(
        val family: String, val topic: String, val prompt: String, val answer: Long,
        val solution: String, val options: List<Long>, val points: Int = 1,
        val difficulty: Int, val values: Map<String, Long>
    )
    class Exhausted : IllegalStateException(
        "Brak nowych konstrukcji LEON w tej klasie. Nie utworzono kosmetycznej powtorki. Wybierz AI."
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
        require(tokens.size in 1..80)
        fun pop(): Long { require(stack.isNotEmpty()); return stack.removeAt(stack.lastIndex) }
        for (t in tokens) {
            val value = if (t == "abs") abs(pop()) else if (t in setOf("+","-","*","/","%","min","max","gcd")) {
                val b = pop(); val a = pop()
                when (t) {
                    "+" -> a + b; "-" -> a - b; "*" -> a * b
                    "/" -> { require(b != 0L && a % b == 0L); a / b }
                    "%" -> { require(b > 0 && a >= 0); a % b }
                    "min" -> minOf(a,b); "max" -> maxOf(a,b)
                    else -> { var x = abs(a); var y = abs(b); while (y != 0L) { val z=x%y; x=y; y=z }; x }
                }
            } else t.toLongOrNull() ?: values[t] ?: error("Unknown arithmetic symbol")
            require(value in -1000000000L..1000000000L)
            stack.add(value)
        }
        require(stack.size == 1)
        return stack.single()
    }
    fun render(text: String, values: Map<String, Long>): String = Regex("\\{([^{}]+)\\}").replace(text) { m ->
        val p = m.groupValues[1].split('|'); val bare = p[0].startsWith("~"); val n = values.getValue(p[0].removePrefix("~")); require(p.size == 1 && !bare || p.size == 4)
        if (p.size == 1) n.toString() else {
            val a = abs(n); val word = if (a == 1L) p[1] else if (a % 10 in 2..4 && a % 100 !in 12..14) p[2] else p[3]
            if (bare) word else "$n $word"
        }
    }
    fun instantiate(c: Catalog, f: Family, grade: Int, r: Random32, level: Int = 0): Item {
        val p = c.profile(grade)
        require(f.id in p.families && grade >= f.minimumGrade && level in -1..1)
        val ranges = f.params.split(',').filter { it.isNotBlank() }.associate { raw ->
            val x = raw.split(':'); require(x.size == 3); x[0] to listOf(x[1].toInt(), x[2].toInt())
        }
        val v = linkedMapOf<String, Long>()
        for (name in listOf("a","b","c")) {
            val rg = ranges[name] ?: if (name == "c") listOf(1,3) else when {
                grade <= 1 -> listOf(2,6)
                grade <= 3 -> listOf(2,10)
                grade <= 5 -> listOf(3,15)
                else -> listOf(4,20)
            }
            require(rg[0] <= rg[1] && rg[1] - rg[0] <= 1000)
            val mid = (rg[0] + rg[1]) / 2
            val lo = if (level > 0) mid else rg[0]
            val hi = if (level < 0) mid else rg[1]
            v[name] = (lo + r.next(hi - lo + 1)).toLong()
        }
        for (entry in f.formulas.split(';')) {
            val x = entry.split('=', limit = 2); require(x.size == 2 && x[0].matches(Regex("[a-zA-Z][a-zA-Z0-9_]*")) && x[0] !in v)
            v[x[0]] = expression(x[1], v)
        }
        val ans = v.getValue("ans")
        val opts = linkedSetOf(ans); var d = 1L
        while (opts.size < 4) {
            for (x in listOf(ans-d, ans+d)) if ((ans < 0 || x >= 0) && opts.size < 4) opts.add(x)
            d++
        }
        return Item(f.id, f.topic, render(f.prompt,v), ans, render(f.solution,v), r.shuffle(opts.toList()),
            difficulty = (f.difficulty + level).coerceIn(1,5), values = v.toMap())
    }
    fun select(c: Catalog, grade: Int, count: Int, seed: Long, recent: List<List<String>> = emptyList(), level: Int = 0): List<Item> {
        val p = c.profile(grade)
        require(count in 1..p.count && recent.size <= 3 && level in -1..1)
        require(recent.all { row -> row.size <= p.count && row.distinct().size == row.size && row.all(p.families::contains) })
        val excluded = recent.flatten().toSet(); val r = Random32(seed)
        val pool = r.shuffle(c.families.filter { it.id in p.families && it.id !in excluded }).toMutableList()
        if (pool.size < count) throw Exhausted()
        val seen = mutableMapOf<String,Int>(); val out = mutableListOf<Item>()
        val target=SourceVisualPolicy.scaledTarget("leon",grade,null,count,p.count)
        var visualCount=0
        repeat(count) {
            val preferred=if(visualCount<target) pool.indices.filter{SourceVisualPolicy.isVisualFamily(pool[it].id)}
                else pool.indices.filter{!SourceVisualPolicy.isVisualFamily(pool[it].id)}
            val candidates=if(preferred.isNotEmpty())preferred else pool.indices.toList()
            var best = candidates.first()
            for (i in candidates.drop(1)) {
                val a=pool[i]; val b=pool[best]
                // Owner report 2026-11-11: prefer families written for the higher grade.
                val lhs=(p.weights.getOrDefault(a.topic,0)+2).toLong()*(1+a.minimumGrade)*(1+5*seen.getOrDefault(b.topic,0))
                val rhs=(p.weights.getOrDefault(b.topic,0)+2).toLong()*(1+b.minimumGrade)*(1+5*seen.getOrDefault(a.topic,0))
                if(lhs>rhs) best=i
            }
            val f=pool.removeAt(best); seen[f.topic]=seen.getOrDefault(f.topic,0)+1
            if(SourceVisualPolicy.isVisualFamily(f.id))visualCount++
            out += instantiate(c,f,grade,r,level)
        }
        if(visualCount<target)throw Exhausted()
        return out
    }
}
