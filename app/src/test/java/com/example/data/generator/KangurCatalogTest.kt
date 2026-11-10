package com.example.data.generator

import org.junit.Assert.*
import org.junit.Test

/** Real Moshi/resource checks for Gradle JVM tests; not claimed executed without SDK. */
class KangurCatalogTest {
 @Test fun classpathResourceAndCategoryIsolation() {
  val c=KangurCatalog.data.validate()
  for(g in 2..8){val p=c.profile(g);assertEquals(3,p.sources.size);assertEquals(if(g<5)48 else if(g<7)60 else 78,p.families.size);assertTrue(c.families.filter{it.id in p.families}.all{it.minimumGrade<=g})}
 }
 @Test fun sourceContextHasNoArchivedCategoryOrAuthoredAnswers() {
  for(g in 2..8){val txt=KangurCatalog.contextFor(g);assertFalse(txt.contains("\"bank\""));assertFalse(txt.contains(KangurCatalog.data.families.first().solution));assertTrue(txt.contains("2023"));assertTrue(txt.contains("2024"));assertTrue(txt.contains("2025"))}
 }
 @Test fun twoFullPapersAndExhaustion() {
  val c=KangurCatalog.data
  for(g in 2..8){val n=c.profile(g).count;val pts=List(n){3+it*3/n};val a=KangurCore.select(c,g,pts,1).map{it.family};val b=KangurCore.select(c,g,pts,2,listOf(a)).map{it.family};assertTrue(a.intersect(b.toSet()).isEmpty());try{KangurCore.select(c,g,pts,3,listOf(b,a));fail("Repeated bank should be refused")}catch(expected:KangurCore.Exhausted){}}
 }
}
