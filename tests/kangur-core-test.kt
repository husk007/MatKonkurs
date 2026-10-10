package com.example.data.generator

fun main(args:Array<String>){
 System.setOut(java.io.PrintStream(System.out,true,"UTF-8"))
 val c=KangurCatalog.data.validate()
 fun points(n:Int)=List(n){3+it*3/n}
 fun expect(block:()->Unit){var threw=false;try{block()}catch(e:Exception){threw=true};check(threw)}
 if(args.isNotEmpty()){
  for(g in listOf(2,3,5,7))for(level in -1..1)for(seed in 0L..19L)for(f in c.families.filter{it.id in c.profile(g).families}){
   val q=KangurCore.instantiate(c,f,g,f.tier+2,KangurCore.Random32(seed),level)
   println(listOf(g,level,seed,f.id,q.answer,q.options.joinToString(","),q.prompt,q.solution).joinToString("\t"))
  };return
 }
 var checks=0;fun test(name:String,block:()->Unit){block();checks++;println("PASS $name")}
 test("four profiles cover grades 2-8 without overlap") {check(c.profiles.flatMap{it.grades}.sorted()==(2..8).toList());expect{c.profile(1)}}
 test("all categories have valid unique options and full scoring"){
  for(g in 2..8)for(seed in 0L..40L){val p=c.profile(g);val a=KangurCore.select(c,g,points(p.count),seed);check(a.size==p.count&&a.map{it.family}.distinct().size==p.count);check(a.all{it.options.distinct().size==5&&it.options.count{x->x==it.answer}==1});check(a.sumOf{it.points}==4*p.count)}
 }
 test("two full papers exclude previous construction IDs, third fails without mutation"){
  for(g in 2..8){val p=c.profile(g);val a=KangurCore.select(c,g,points(p.count),1).map{it.family};val b=KangurCore.select(c,g,points(p.count),2,listOf(a)).map{it.family};check(a.intersect(b.toSet()).isEmpty());expect{KangurCore.select(c,g,points(p.count),3,listOf(b,a))}}
 }
 test("grade switch within Maluch preserves legal prior-category IDs") {val p=points(24);val a=KangurCore.select(c,3,p,1);val b=KangurCore.select(c,4,p,1,listOf(a.map{it.family}));check(a.none{x->b.any{it.family==x.family}})}
 test("young-category bank excludes senior topics"){for(g in 2..4)check(c.families.filter{it.id in c.profile(g).families}.all{it.minimumGrade==2})}
 test("invalid inputs do not produce a paper"){expect{KangurCore.select(c,3,listOf(2),1)};expect{KangurCore.select(c,3,points(5),1,listOf(listOf("wrong")))};expect{KangurCore.select(c,3,points(5),1,listOf(listOf("leftover","leftover")))}}
 test("numeric exactness and Polish grammar"){check(KangurCore.expression("12 18 gcd",emptyMap())==6L);expect{KangurCore.expression("1 2 /",emptyMap())};check(KangurCore.render("{n|rok|lata|lat}",mapOf("n" to 3L))=="3 lata")}
 test("square regression: correct result is exactly once in the options") {val f=c.families.single{it.id=="cut-perimeter"};for(i in 0L..200L){val q=KangurCore.instantiate(c,f,3,4,KangurCore.Random32(i));check(q.answer==q.values.getValue("side")*3);check(q.options.count{it==q.answer}==1)}}
 println("$checks Kotlin core checks passed")
}
