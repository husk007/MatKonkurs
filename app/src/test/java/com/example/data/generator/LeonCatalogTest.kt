package com.example.data.generator
import org.junit.Assert.*
import org.junit.Test
class LeonCatalogTest {
 @Test fun classpathResourceAndGradeIsolation(){val c=LeonCatalog.data.validate();for(g in 1..8){val p=c.profile(g);assertEquals(1,p.sources.size);assertEquals(listOf(25,25,26,25,29,29,29,29)[g-1],p.count);assertEquals(4,p.optionCount);assertTrue(c.families.filter{it.id in p.families}.all{it.minimumGrade<=g})}}
 @Test fun sourceContextIsOnePaperAndDoesNotLeakBank(){for(g in 1..8){val t=LeonCatalog.contextFor(g);assertFalse(t.contains("\"bank\""));assertFalse(t.contains(LeonCatalog.data.families.first().solution));assertTrue(t.contains("one spring-2025 source paper",ignoreCase=true))}}
 @Test fun twoFullPapersThenExplicitExhaustion(){val c=LeonCatalog.data;for(g in 1..8){val n=c.profile(g).count;val a=LeonCore.select(c,g,n,1).map{it.family};val b=LeonCore.select(c,g,n,2,listOf(a)).map{it.family};assertTrue(a.intersect(b.toSet()).isEmpty());try{LeonCore.select(c,g,n,3,listOf(b,a));fail("third full sheet must not silently recycle")}catch(_:LeonCore.Exhausted){}}}
 @Test fun olderGradesUseGradeAppropriateFamilies(){val c=LeonCatalog.data;val min=c.families.associate{it.id to it.minimumGrade};val floor=mapOf(4 to 0.3,5 to 0.45,6 to 0.75,7 to 0.8,8 to 0.8)
  for(g in 4..8)for(seed in 0L until 20L){val qs=LeonCore.select(c,g,c.profile(g).count,seed);val share=qs.count{min.getValue(it.family)>=4}.toDouble()/qs.size;assertTrue("grade $g seed $seed share $share",share>=floor.getValue(g))}
  for(g in 1..2)assertTrue(c.profile(g).families.all{min.getValue(it)<=2})
  assertTrue(c.profile(3).families.all{min.getValue(it)<=3} && c.profile(3).families.count{min.getValue(it)==3}>=16)
  val c8=c.families.single{it.id=="mean-new-value"};val q=LeonCore.instantiate(c,c8,6,LeonCore.Random32(5));val a=q.values.getValue("a");val b=q.values.getValue("b");assertEquals((b+1)*(a+1)-a*b,q.answer)}
}
