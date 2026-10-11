package com.example.data.generator

import org.junit.Assert.assertEquals
import org.junit.Test

class OMJAnswerReviewPolicyTest {
    private fun v(answer:Boolean, reasoning:String)=AnswerReviewPolicy.Verdict(answer,reasoning,true,.99,"Ocena testowa")
    @Test fun `OMJ open practice follows three one zero source shape`() {
        assertEquals(3.0,AnswerReviewPolicy.combine("open_reasoning",3,v(true,"correct"),v(true,"correct"),"omj_open").awardedPoints,0.0)
        assertEquals(1.0,AnswerReviewPolicy.combine("open_reasoning",3,v(false,"partial"),v(false,"partial"),"omj_open").awardedPoints,0.0)
        assertEquals(0.0,AnswerReviewPolicy.combine("open_reasoning",3,v(true,"missing"),v(true,"missing"),"omj_open").awardedPoints,0.0)
    }
}
