package com.example.data.generator

import kotlin.math.abs

/** Category-isolated, finite, authored practice; never original source questions. */
object KangurCore {
    const val VERSION = "kangur-sources-2026-v1"
    data class Profile(val category: String, val grades: List<Int>, val count: Int,
        val range: List<Int>, val sources: List<String>, val weights: Map<String, Int>, val families: List<String>)
    data class Family(val id: String, val tier: Int, val topic: String, val minimumGrade: Int,
        val params: String, val formulas: String, val prompt: String, val solution: String)
    data class Catalog(val profiles: List<Profile>, val families: List<Family>) {
        fun profile(grade: Int) = profiles.single { grade in it.grades }
        fun validate(): Catalog {
            require(profiles.map { it.category }.toSet() == setOf("z", "m", "b", "k"))
            require(profiles.flatMap { it.grades }.sorted() == (2..8).toList())
            require(families.map { it.id }.toSet().size == families.size)
            for (p in profiles) {
                require(p.count == when(p.category) { "z" -> 21; "m" -> 24; else -> 30 })
                require(p.sources.size == 3 && p.sources.distinct().size == 3)
                require(p.range.size == 2 && p.range[0] >= 1 && p.range[1] >= p.range[0])
                require(p.weights.isNotEmpty() && p.weights.values.all { it in 0..315 })
                val pool = families.filter { it.id in p.families }
                require(pool.size == p.families.size && p.families.distinct().size == p.families.size)
                require(pool.all { it.minimumGrade <= p.grades.min() && it.topic in p.weights })
                require((1..3).all { tier -> pool.count { it.tier == tier } >= 2 * p.count / 3 })
            }
            return this
        }
    }
    data class Item(val family: String, val topic: String, val prompt: String, val answer: Long,
        val solution: String, val options: List<Long>, val points: Int, val difficulty: Int,
        val values: Map<String, Long>)
    class Exhausted : IllegalStateException("Brak nowych konstrukcji Kangura w tej kategorii. Nie utworzono powtorki. Wybierz AI.")
    class Random32(seed: Long) {
        private var state = seed and 0xffffffffL
        fun next(n: Int): Int { require(n > 0); state=(1664525L*state+1013904223L) and 0xffffffffL; return (state*n/4294967296L).toInt() }
        fun <T> shuffle(xs: List<T>): List<T> { val a=xs.toMutableList(); for(i in a.lastIndex downTo 1){val j=next(i+1);val t=a[i];a[i]=a[j];a[j]=t};return a }
    }
    fun expression(text: String, values: Map<String, Long>): Long {
        val stack=mutableListOf<Long>();val tokens=text.split(' ').filter { it.isNotBlank() };require(tokens.size in 1..80)
        fun pop():Long{require(stack.isNotEmpty());return stack.removeAt(stack.lastIndex)}
        for(t in tokens){
            val v=if(t=="abs") abs(pop()) else if(t in setOf("+","-","*","/","%","min","max","gcd")) {
                val b=pop();val a=pop();when(t){
                    "+"->a+b;"-"->a-b;"*"->a*b
                    "/"->{require(b!=0L&&a%b==0L);a/b}
                    "%"->{require(b>0&&a>=0);a%b}
                    "min"->minOf(a,b);"max"->maxOf(a,b)
                    else->{var x=abs(a);var y=abs(b);while(y!=0L){val z=x%y;x=y;y=z};x}
                }
            }else t.toLongOrNull()?:values[t]?:error("Unknown arithmetic symbol")
            require(v in -1000000000L..1000000000L);stack.add(v)
        }
        require(stack.size==1);return stack.single()
    }
    fun render(text:String,v:Map<String,Long>):String=Regex("\\{([^{}]+)\\}").replace(text){m->
        val p=m.groupValues[1].split('|');val bare=p[0].startsWith("~");val n=v.getValue(p[0].removePrefix("~"));require(p.size==1&&!bare||p.size==4)
        if(p.size==1)n.toString()else {val a=abs(n);val word=if(a==1L)p[1]else if(a%10 in 2..4&&a%100 !in 12..14)p[2]else p[3];if(bare)word else "$n $word"}
    }
    fun instantiate(c:Catalog,f:Family,grade:Int,points:Int,r:Random32,level:Int=0):Item{
        val p=c.profile(grade);require(f.id in p.families&&grade>=f.minimumGrade&&points in 3..5&&level in -1..1)
        val ranges=f.params.split(',').filter{it.isNotBlank()}.associate { val x=it.split(':');require(x.size==3);x[0] to listOf(x[1].toInt(),x[2].toInt()) }
        val v=linkedMapOf<String,Long>()
        for(name in listOf("a","b","c")){
            val rg=ranges[name]?:if(name=="c")listOf(1,3)else p.range
            require(rg.size==2&&rg[0]<=rg[1]&&rg[1]-rg[0]<=1000)
            val mid=(rg[0]+rg[1])/2;val lo=if(level>0)mid else rg[0];val hi=if(level<0)mid else rg[1]
            v[name]=(lo+r.next(hi-lo+1)).toLong()
        }
        for(entry in f.formulas.split(';')){val x=entry.split('=',limit=2);require(x.size==2&&x[0].matches(Regex("[a-zA-Z][a-zA-Z0-9_]*"))&&x[0] !in v);v[x[0]]=expression(x[1],v)}
        val ans=v.getValue("ans");val opts=linkedSetOf(ans);var d=1L
        while(opts.size<5){for(x in listOf(ans-d,ans+d))if((ans<0||x>=0)&&opts.size<5)opts.add(x);d++}
        return Item(f.id,f.topic,render(f.prompt,v),ans,render(f.solution,v),r.shuffle(opts.toList()),points,(f.tier+1+level).coerceIn(1,5),v.toMap())
    }
    fun select(c:Catalog,grade:Int,points:List<Int>,seed:Long,recent:List<List<String>> = emptyList(),level:Int=0):List<Item>{
        val p=c.profile(grade);require(points.size in 1..p.count&&points.all{it in 3..5}&&level in -1..1)
        require(recent.size<=3&&recent.all{it.size<=30&&it.distinct().size==it.size&&it.all(p.families::contains)})
        val excluded=recent.flatten().toSet();val r=Random32(seed)
        val buckets=(1..3).associateWith{tier->r.shuffle(c.families.filter{it.id in p.families&&it.tier==tier&&it.id !in excluded}).toMutableList()}
        for(tier in 1..3)if(buckets.getValue(tier).size<points.count{it==tier+2})throw Exhausted()
        val seen=mutableMapOf<String,Int>()
        val target=SourceVisualPolicy.scaledTarget("kangur",grade,p.category,points.size,p.count)
        var visualCount=0
        val out=points.map{pts->
            val pool=buckets.getValue(pts-2)
            val preferred=if(visualCount<target) pool.indices.filter{SourceVisualPolicy.isVisualFamily(pool[it].id)}
                else pool.indices.filter{!SourceVisualPolicy.isVisualFamily(pool[it].id)}
            val candidates=if(preferred.isNotEmpty())preferred else pool.indices.toList()
            var best=candidates.first()
            for(i in candidates.drop(1)){val a=pool[i];val b=pool[best]
                val lhs=(p.weights.getOrDefault(a.topic,0)+3).toLong()*(1+6*seen.getOrDefault(b.topic,0))
                val rhs=(p.weights.getOrDefault(b.topic,0)+3).toLong()*(1+6*seen.getOrDefault(a.topic,0))
                if(lhs>rhs)best=i
            }
            val f=pool.removeAt(best);seen[f.topic]=seen.getOrDefault(f.topic,0)+1
            if(SourceVisualPolicy.isVisualFamily(f.id))visualCount++
            instantiate(c,f,grade,pts,r,level)
        }
        if(visualCount<target)throw Exhausted()
        return out
    }
}
