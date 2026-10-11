package com.example.data.generator
import org.junit.Assert.*
import org.junit.Test
class LeonCatalogTest {
 @Test fun classpathResourceAndGradeIsolation(){val c=LeonCatalog.data.validate();for(g in 1..8){val p=c.profile(g);assertEquals(1,p.sources.size);assertEquals(listOf(25,25,26,25,29,29,29,29)[g-1],p.count);assertEquals(4,p.optionCount);assertTrue(c.families.filter{it.id in p.families}.all{it.minimumGrade<=g})}}
 @Test fun sourceContextIsOnePaperAndDoesNotLeakBank(){for(g in 1..8){val t=LeonCatalog.contextFor(g);assertFalse(t.contains("\"bank\""));assertFalse(t.contains(LeonCatalog.data.families.first().solution));assertTrue(t.contains("one spring-2025 source paper",ignoreCase=true))}}
 @Test fun twoFullPapersThenExplicitExhaustion(){val c=LeonCatalog.data;for(g in 1..8){val n=c.profile(g).count;val a=LeonCore.select(c,g,n,1).map{it.family};val b=LeonCore.select(c,g,n,2,listOf(a)).map{it.family};assertTrue(a.intersect(b.toSet()).isEmpty());try{LeonCore.select(c,g,n,3,listOf(b,a));fail("third full sheet must not silently recycle")}catch(_:LeonCore.Exhausted){}}}
}
