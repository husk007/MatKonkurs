package com.example.data.generator

fun main(args:Array<String>){
 System.setOut(java.io.PrintStream(System.out,true,"UTF-8"))
 val c=LeonCatalog.data.validate()
 fun expect(block:()->Unit){var threw=false;try{block()}catch(e:Exception){threw=true};check(threw)}
 if(args.isNotEmpty()){
  for(g in 1..8)for(level in -1..1)for(seed in 0L..19L)for(f in c.families.filter{it.id in c.profile(g).families}){
   val q=LeonCore.instantiate(c,f,g,LeonCore.Random32(seed),level)
   println(listOf(g,level,seed,f.id,q.answer,q.options.joinToString(","),q.prompt,q.solution).joinToString("\t"))
  };return
 }
 var checks=0;fun test(name:String,block:()->Unit){block();checks++;println("PASS $name")}
 test("eight grade profiles use exact source counts") {check(c.profiles.map{it.count}==listOf(25,25,26,25,29,29,29,29));check(c.profiles.all{it.optionCount==4&&it.sources.size==1})}
 test("all profiles can build two disjoint full sheets") {for(g in 1..8){val p=c.profile(g);val a=LeonCore.select(c,g,p.count,1);val b=LeonCore.select(c,g,p.count,2,listOf(a.map{it.family}));check(a.size==p.count&&b.size==p.count);check(a.map{it.family}.intersect(b.map{it.family}.toSet()).isEmpty());check(a.all{it.options.size==4&&it.options.distinct().size==4&&it.options.count{x->x==it.answer}==1})}}
 test("third full sheet exhausts finite structural bank") {for(g in 1..8){val p=c.profile(g);val a=LeonCore.select(c,g,p.count,3);val b=LeonCore.select(c,g,p.count,4,listOf(a.map{it.family}));expect{LeonCore.select(c,g,p.count,5,listOf(b.map{it.family},a.map{it.family}))}}}
 test("source weighting still keeps within-sheet topic diversity") {for(g in 1..8){val p=c.profile(g);val rows=LeonCore.select(c,g,p.count,9);check(rows.map{it.topic}.distinct().size>=5)}}
 test("invalid history and grades fail closed") {expect{c.profile(0)};expect{LeonCore.select(c,1,26,1)};expect{LeonCore.select(c,1,5,1,listOf(listOf("missing")))};expect{LeonCore.select(c,1,5,1,listOf(listOf("missing-total","missing-total")))}}
 test("arithmetic engine exactness and grammar") {check(LeonCore.expression("12 18 gcd",emptyMap())==6L);expect{LeonCore.expression("1 2 /",emptyMap())};check(LeonCore.render("{n|rok|lata|lat}",mapOf("n" to 3L))=="3 lata")}
 test("deterministic seed and immutable caller history") {val h=listOf<List<String>>();check(LeonCore.select(c,3,5,42,h)==LeonCore.select(c,3,5,42,h));check(h.isEmpty())}
 test("numeric answers are represented exactly once") {for(g in 1..8)for(seed in 0L..100L)for(f in c.families.filter{it.id in c.profile(g).families}){val q=LeonCore.instantiate(c,f,g,LeonCore.Random32(seed));check(q.options.count{it==q.answer}==1)}}
 println("$checks Kotlin LEON core checks passed")
}
