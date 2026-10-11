package com.example.data.generator

import kotlin.math.abs

/** Finite authored OMJ practice driven by abstract corpus evidence, never source prompts. */
object OMJCore {
    const val VERSION = "omj-sources-2026-v1"
    const val TEST = "test"
    const val OPEN = "open"
    data class TestFamily(val id:String,val difficulty:Int,val topic:String,val minimumGrade:Int,
        val params:String,val formulas:String,val prompt:String,val solution:String,val claimStyle:Int)
    data class OpenFamily(val id:String,val difficulty:Int,val topic:String,val minimumGrade:Int,
        val prompt:String,val answer:String,val solution:String)
    data class Catalog(val testFamilies:List<TestFamily>,val openFamilies:List<OpenFamily>,
        val testWeights:Map<String,Int>,val openWeights:Map<String,Int>) {
        fun validate():Catalog {
            require(testFamilies.size==60 && openFamilies.size==30)
            require((testFamilies.map{it.id}+openFamilies.map{it.id}).toSet().size==90)
            require(testFamilies.all{it.minimumGrade in 6..8 && it.claimStyle in 0..4 && it.topic in testWeights})
            require(openFamilies.all{it.minimumGrade in 6..8 && it.topic in openWeights})
            require(testWeights.isNotEmpty() && openWeights.isNotEmpty())
            return this
        }
    }
    data class TestItem(val family:String,val topic:String,val prompt:String,val statements:List<String>,
        val truth:List<Boolean>,val solution:String,val difficulty:Int,val answer:Long,val values:Map<String,Long>)
    data class OpenItem(val family:String,val topic:String,val prompt:String,val answer:String,
        val solution:String,val difficulty:Int)
    class Exhausted(mode:String):IllegalStateException("Brak nowych konstrukcji OMJ dla trybu $mode. Nie utworzono kosmetycznej powtorki. Wybierz AI.")
    class Random32(seed:Long){private var state=seed and 0xffffffffL
        fun next(n:Int):Int{require(n>0);state=(1664525L*state+1013904223L) and 0xffffffffL;return (state*n/4294967296L).toInt()}
        fun <T> shuffle(xs:List<T>):List<T>{val a=xs.toMutableList();for(i in a.lastIndex downTo 1){val j=next(i+1);val t=a[i];a[i]=a[j];a[j]=t};return a}}
    fun expression(text:String,values:Map<String,Long>):Long{
        val stack=mutableListOf<Long>();val tokens=text.split(' ').filter{it.isNotBlank()};require(tokens.size in 1..100)
        fun pop():Long{require(stack.isNotEmpty());return stack.removeAt(stack.lastIndex)}
        for(t in tokens){
            val v=if(t=="abs") abs(pop()) else if(t in setOf("+","-","*","/","%","min","max","gcd","lcm","pow")){
                val b=pop();val a=pop();when(t){
                    "+"->a+b;"-"->a-b;"*"->a*b
                    "/"->{require(b!=0L&&a%b==0L);a/b}
                    "%"->{require(b>0&&a>=0);a%b}
                    "min"->minOf(a,b);"max"->maxOf(a,b)
                    "gcd"->{var x=abs(a);var y=abs(b);while(y!=0L){val z=x%y;x=y;y=z};x}
                    "lcm"->{var x=abs(a);var y=abs(b);val aa=x;val bb=y;while(y!=0L){val z=x%y;x=y;y=z};if(x==0L)0L else aa/x*bb}
                    else->{require(b in 0..10);var z=1L;repeat(b.toInt()){z*=a;require(abs(z)<=1_000_000_000L)};z}
                }
            }else t.toLongOrNull()?:values[t]?:error("Unknown arithmetic symbol: $t")
            require(v in -1_000_000_000L..1_000_000_000L);stack+=v
        }
        require(stack.size==1);return stack.single()
    }
    fun render(text:String,v:Map<String,Long>):String=Regex("\\{([^{}]+)}").replace(text){m->
        val p=m.groupValues[1].split('|');val n=v.getValue(p[0]);require(p.size==1||p.size==4)
        if(p.size==1)n.toString() else {val a=abs(n);val word=if(a==1L)p[1] else if(a%10 in 2..4&&a%100 !in 12..14)p[2] else p[3];"$n $word"}}
    private fun claims(ans:Long,style:Int):Pair<List<String>,List<Boolean>> = when(style){
        0->listOf("Wynik jest równy $ans.","Wynik jest większy od ${ans+1}.","Wynik jest co najmniej ${ans-1}.") to listOf(true,false,true)
        1->listOf("Wynik jest parzysty.","Wynik jest podzielny przez 3.","Wynik jest większy od 0.") to listOf(ans%2==0L,ans%3==0L,ans>0)
        2->listOf("Wynik jest podzielny przez 2.","Wynik jest podzielny przez 5.","Wynik jest mniejszy od ${ans+2}.") to listOf(ans%2==0L,ans%5==0L,true)
        3->listOf("Wynik jest większy niż ${ans-1}.","Wynik jest równy ${ans+2}.","Wynik nie przekracza ${ans+1}.") to listOf(true,false,true)
        else->listOf("Reszta z dzielenia wyniku przez 2 jest równa ${ans%2}.","Wynik jest wielokrotnością 6.","Wynik jest dodatni.") to listOf(true,ans%6==0L,ans>0)
    }
    fun instantiate(c:Catalog,f:TestFamily,grade:Int,r:Random32,level:Int=0):TestItem{
        require(grade in 6..8&&grade>=f.minimumGrade&&level in -1..1)
        val ranges=f.params.split(',').filter{it.isNotBlank()}.associate{raw->val x=raw.split(':');require(x.size==3);x[0] to listOf(x[1].toInt(),x[2].toInt())}
        val v=linkedMapOf<String,Long>()
        for(name in listOf("a","b","c")){
            val rg=ranges[name]?:if(name=="c")listOf(1,3) else listOf(2,12)
            require(rg[0]<=rg[1]&&rg[1]-rg[0]<=1000)
            val mid=(rg[0]+rg[1])/2;val lo=if(level>0)mid else rg[0];val hi=if(level<0)mid else rg[1]
            v[name]=(lo+r.next(hi-lo+1)).toLong()
        }
        for(entry in f.formulas.split(';')){val x=entry.split('=',limit=2);require(x.size==2&&x[0].matches(Regex("[a-zA-Z][a-zA-Z0-9_]*"))&&x[0] !in v);v[x[0]]=expression(x[1],v)}
        val ans=v.getValue("ans");val cs=claims(ans,f.claimStyle)
        return TestItem(f.id,f.topic,render(f.prompt,v),cs.first,cs.second,render(f.solution,v),(f.difficulty+level).coerceIn(1,5),ans,v.toMap())
    }
    private fun <T> weighted(pool:MutableList<T>,count:Int,r:Random32,topic:(T)->String,weights:Map<String,Int>):List<T>{
        val seen=mutableMapOf<String,Int>();val out=mutableListOf<T>()
        repeat(count){var best=0
            for(i in 1 until pool.size){val a=pool[i];val b=pool[best];val ta=topic(a);val tb=topic(b)
                val lhs=(weights.getOrDefault(ta,0)+2).toLong()*(1+5*seen.getOrDefault(tb,0));val rhs=(weights.getOrDefault(tb,0)+2).toLong()*(1+5*seen.getOrDefault(ta,0));if(lhs>rhs)best=i}
            val f=pool.removeAt(best);seen[topic(f)]=seen.getOrDefault(topic(f),0)+1;out+=f}
        return out
    }
    fun selectTest(c:Catalog,grade:Int,count:Int,seed:Long,recent:List<List<String>> = emptyList(),level:Int=0):List<TestItem>{
        require(grade in 6..8&&count in 1..20&&recent.size<=3&&level in -1..1)
        val ids=c.testFamilies.map{it.id}.toSet();require(recent.all{it.size<=60&&it.distinct().size==it.size&&it.all(ids::contains)})
        val excluded=recent.flatten().toSet();val r=Random32(seed);val pool=r.shuffle(c.testFamilies.filter{it.minimumGrade<=grade&&it.id !in excluded}).toMutableList();if(pool.size<count)throw Exhausted(TEST)
        return weighted(pool,count,r,{it.topic},c.testWeights).map{instantiate(c,it,grade,r,level)}
    }
    fun selectOpen(c:Catalog,grade:Int,count:Int,seed:Long,recent:List<List<String>> = emptyList(),level:Int=0):List<OpenItem>{
        require(grade in 6..8&&count in 1..20&&recent.size<=3&&level in -1..1)
        val ids=c.openFamilies.map{it.id}.toSet();require(recent.all{it.size<=30&&it.distinct().size==it.size&&it.all(ids::contains)})
        val excluded=recent.flatten().toSet();val r=Random32(seed);val pool=r.shuffle(c.openFamilies.filter{it.minimumGrade<=grade&&it.id !in excluded}).toMutableList();if(pool.size<count)throw Exhausted(OPEN)
        return weighted(pool,count,r,{it.topic},c.openWeights).map{OpenItem(it.id,it.topic,it.prompt,it.answer,it.solution,(it.difficulty+level).coerceIn(1,5))}
    }
}
