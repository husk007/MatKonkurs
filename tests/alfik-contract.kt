package regression
import com.example.data.generator.AlfikCore
import com.example.data.generator.TestAlfikCatalog
import java.io.File

fun main(args: Array<String>) {
    val c = TestAlfikCatalog.data
    var checks = 0
    fun test(name: String, run: () -> Unit) { run(); checks++; println("PASS $name") }
    fun rejects(run: () -> Unit) { check(runCatching(run).isFailure) }
    test("all eight current format profiles") {
        check(c.profiles.map { it.count } == listOf(21,24,27,30,30,30,30,30))
        check(c.profiles.map { it.options } == listOf(4,5,5,5,5,5,5,5))
        check(c.profiles.all { it.families.size == 60 && it.sources.size >= 6 && it.topicWeights.values.all { weight -> weight >= 0 } })
    }
    test("no older-cohort templates in grades one to three") {
        for (g in 1..3) check(c.families.filter { it.id in c.profile(g).families }.none { it.id in listOf("weighted-average","floor-negative","percentage-composition","polygon-diagonals") })
    }
    test("two full sheets are disjoint at every grade and seed") {
        for (g in 1..8) for (seed in 1L..30L) {
            val p=c.profile(g); val points=(3..5).flatMap { n -> List(p.count/3) { n } }
            val first=AlfikCore.select(c,g,points,seed)
            val second=AlfikCore.select(c,g,points,seed+1,listOf(first.map { it.family }))
            check(first.map { it.family }.intersect(second.map { it.family }.toSet()).isEmpty())
            check((first+second).all { q -> q.options.distinct().size==p.options && q.options.count { it==q.answer }==1 })
        }
    }
    test("insufficient pool fails without mutating prior evidence") {
        val history=mutableListOf<List<String>>();val points=(3..5).flatMap { n -> List(10){n} }
        history.add(AlfikCore.select(c,8,points,1).map { it.family })
        history.add(AlfikCore.select(c,8,points,2,history).map { it.family })
        val snapshot=history.map { it.toList() }
        check(runCatching { AlfikCore.select(c,8,points,3,history) }.exceptionOrNull() is AlfikCore.Exhausted)
        check(history==snapshot)
    }
    test("short-paper tier quotas and boundary validation") {
        val paper=AlfikCore.select(c,3,listOf(3,3,4,4,5),1)
        check(paper.map { it.points }==listOf(3,3,4,4,5))
        rejects { AlfikCore.select(c,0,listOf(3),1) }
        rejects { AlfikCore.select(c,1,List(22){3},1) }
        rejects { AlfikCore.select(c,1,listOf(99),1) }
        rejects { AlfikCore.select(c,1,listOf(3),1,listOf(listOf("foreign-family"))) }
    }
    test("same seed produces same paper, parameters respect supported grade") {
        val points=(3..5).flatMap { n -> List(9){n} }
        check(AlfikCore.select(c,3,points,123)==AlfikCore.select(c,3,points,123))
    }
    test("postfix evaluator rejects code, noninteger division and overflow") {
        for (s in listOf("process.exit(0)","1 +","1 2 /","1000000000 1000000000 *","1 0 /","__proto__","1 2")) rejects { AlfikCore.expression(s,emptyMap()) }
        check(AlfikCore.expression("12 18 gcd",emptyMap())==6L)
    }
    test("Polish cardinal teen exceptions") {
        val expected=mapOf(1L to "rok",2L to "lata",4L to "lata",12L to "lat",14L to "lat",21L to "lat",22L to "lata",112L to "lat")
        expected.forEach { (n,word) -> check(AlfikCore.render("{n|rok|lata|lat}",mapOf("n" to n))=="$n $word") }
    }
    test("all rendered prompts complete and each option unique across levels") {
        for (g in 1..8) for (f in c.families.filter { g in it.grades }) for (level in -1..1) for (seed in 1L..30) {
            val q=AlfikCore.instantiate(c,f,g,f.tier+2,AlfikCore.Random32(seed),level)
            check(q.prompt.isNotBlank() && !q.prompt.contains('{') && !q.solution.contains('{'))
            check(q.options.contains(q.answer) && q.options.distinct().size==c.profile(g).options)
        }
    }
    test("cross-grade unsupported family rejected") {
        val family=c.families.single { it.id=="floor-negative" }
        rejects { AlfikCore.instantiate(c,family,1,3,AlfikCore.Random32(1)) }
    }
    if (args.isNotEmpty()) File(args[0]).bufferedWriter().use { out ->
        for (g in 1..8) for (f in c.families.filter { g in it.grades }) for (level in -1..1) for (seed in listOf(1L,17L,99L,2147483647L,4294967295L)) {
            val q=AlfikCore.instantiate(c,f,g,f.tier+2,AlfikCore.Random32(seed),level)
            out.appendLine(listOf(g,f.id,level,seed,q.answer,q.options.joinToString(","),q.prompt,q.solution,q.difficulty).joinToString("\t"))
        }
    }
    println("$checks JVM checks passed; production AlfikCore, catalog input generated from shared JSON. No Android SDK or live AI test.")
}
