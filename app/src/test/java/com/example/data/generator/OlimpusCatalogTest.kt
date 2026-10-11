package com.example.data.generator

import org.junit.Assert.*
import org.junit.Test

class OlimpusCatalogTest {
    @Test fun `catalog has five grades two archive papers each and finite recipes`() {
        val c=OlimpusCatalog.data.validate()
        assertEquals(81,c.families.size)
        for(g in 4..8){val p=c.profile(g);assertEquals(30,p.count);assertEquals(4,p.optionCount);assertEquals(80,p.durationMinutes);assertEquals(120,p.startPoints);assertEquals(2,p.sourceIds.size);assertTrue(p.eligibleFamilyCount>=60);assertTrue(OlimpusCatalog.contextFor(g).contains(OlimpusCore.VERSION))}
    }
    @Test fun `two full papers are disjoint and third is refused`() {
        val c=OlimpusCatalog.data
        for(g in 4..8){val a=OlimpusCore.select(c,g,30,1).map{it.family};val b=OlimpusCore.select(c,g,30,2,listOf(a)).map{it.family};assertEquals(60,(a+b).toSet().size);assertThrows(OlimpusCore.Exhausted::class.java){OlimpusCore.select(c,g,30,3,listOf(a+b))}}
    }
    @Test fun `decision styles include no correct and all correct`() {
        assertEquals(0,OlimpusCore.decisions(10,5,OlimpusCore.Random32(1)).correct.size)
        assertEquals(4,OlimpusCore.decisions(10,6,OlimpusCore.Random32(1)).correct.size)
    }
}
