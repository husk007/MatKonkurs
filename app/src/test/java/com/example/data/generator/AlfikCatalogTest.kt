package com.example.data.generator

import com.squareup.moshi.Moshi
import org.junit.Assert.*
import org.junit.Test

/** Execute in Gradle to test the REAL Moshi loader and Java resource packaging. */
class AlfikCatalogTest {
 @Test fun loadsCanonicalResourceWithRealMoshi(){
  val data=AlfikBuiltinCatalog.data.validate()
  assertEquals(8,data.profiles.size)
  assertEquals(180,data.families.size)
  assertEquals(60,data.profile(1).families.size)
 }
 @Test fun contextHasOnlyMatchingReviewedPrimarySources(){
  val adapter=Moshi.Builder().build().adapter(Map::class.java)
  for(g in 1..8){
   val raw=AlfikBuiltinCatalog.contextFor(g)
   val data=checkNotNull(adapter.fromJson(raw))
   assertEquals(g.toDouble(),data["grade"])
   val sources=data["sources"] as List<*>
   assertEquals(listOf(6,11,11,10,10,10,8,7)[g-1],sources.size)
   assertTrue(sources.all{(it as Map<*,*>)["grade"]==g.toDouble()})
   assertFalse(raw.contains("correctAnswer"));assertFalse(data.containsKey("families"))
  }
 }
 @Test(expected=NoSuchElementException::class) fun rejectsUnsupportedGrade(){AlfikBuiltinCatalog.data.profile(9)}
}
