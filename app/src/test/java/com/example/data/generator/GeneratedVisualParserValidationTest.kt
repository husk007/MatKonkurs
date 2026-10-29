package com.example.data.generator

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertThrows
import org.junit.Test

/** A malformed but present optional collection must never be turned into an empty diagram. */
class GeneratedVisualParserValidationTest {
    @Test fun malformedOptionalVisualStructuresAreRejected() {
        val invalid = listOf(
            """{"type":"grid","rows":2,"cols":2,"filledCells":{}}""",
            """{"type":"grid","rows":2,"cols":2,"filledCells":null}""",
            """{"type":"number_line","min":0,"max":10,"step":1,"points":[]}""",
            """{"type":"number_line","min":0,"max":10,"step":1,"points":"A=2"}""",
            """{"type":"polygon","shape":"square","labels":[]}""",
            """{"type":"polygon","shape":"square","labels":"top=4"}""",
            """{"type":"cube_net","faceLabels":{}}""",
            """{"type":"cube_net","faceLabels":null}"""
        )
        for (json in invalid) {
            assertThrows(GenerationQualityException::class.java) {
                GeneratedVisualParser.parse(JSONObject(json))
            }
        }
    }

    @Test fun absentOptionalCollectionsAndValidValuesStillWork() {
        val valid = listOf(
            """{"type":"grid","rows":2,"cols":2}""",
            """{"type":"grid","rows":2,"cols":2,"filledCells":[[0,1]]}""",
            """{"type":"number_line","min":0,"max":10,"step":1}""",
            """{"type":"number_line","min":0,"max":10,"step":1,"points":{"A":2}}""",
            """{"type":"polygon","shape":"square"}""",
            """{"type":"polygon","shape":"square","labels":{"top":"2 cm"}}""",
            """{"type":"cube_net"}""",
            """{"type":"cube_net","faceLabels":["1","2"]}"""
        )
        for (json in valid) assertNotNull(GeneratedVisualParser.parse(JSONObject(json)))
    }

    @Test fun malformedScalarVisualLabelsAreRejected() {
        val invalid = listOf(
            """{"type":"polygon","shape":"square","labels":{"right":"4"}}""",
            """{"type":"polygon","shape":"square","labels":{"top":null}}""",
            """{"type":"bar_chart","categories":[null],"values":[2],"yMax":2}""",
            """{"type":"bar_chart","categories":[" "],"values":[2],"yMax":2}""",
            """{"type":"table","headers":[{"bad":true}],"rows":[["2"]]}""",
            """{"type":"table","headers":["Liczba"],"rows":[[null]]}""",
            """{"type":"cube_net","faceLabels":[false]}""",
            """{"type":"number_line","min":0,"max":10,"step":1,"points":{"__proto__":2}}""",
            """{"type":"matchsticks","text":{"bad":true}}"""
        )
        for (json in invalid) {
            assertThrows(GenerationQualityException::class.java) {
                GeneratedVisualParser.parse(JSONObject(json))
            }
        }
    }

    @Test fun validVisualLabelsAndNumericTableCellsArePreserved() {
        val valid = listOf(
            """{"type":"polygon","shape":"square","labels":{"top":"4 cm","left":"?"}}""",
            """{"type":"bar_chart","categories":["A"],"values":[2],"yMax":2}""",
            """{"type":"table","headers":["Liczba"],"rows":[[1],["2"],[""]]}""",
            """{"type":"cube_net","faceLabels":["","A","2"]}""",
            """{"type":"number_line","min":0,"max":10,"step":1,"points":{"A":2}}""",
            """{"type":"matchsticks","text":"o o"}"""
        )
        for (json in valid) assertNotNull(GeneratedVisualParser.parse(JSONObject(json)))
    }



    @Test fun titlesAndLabelsMustNotBeSilentlyCut() {
        val invalid = listOf(
            """{"type":"clock","hours":10,"minutes":30,"title":null}""",
            """{"type":"clock","hours":10,"minutes":30,"title":false}""",
            """{"type":"clock","hours":10,"minutes":30,"title":{"unexpected":true}}""",
            """{"type":"clock","hours":10,"minutes":30,"title":"${"T".repeat(121)}"}""",
            """{"type":"polygon","shape":"square","labels":{"top":"${"a".repeat(41)}"}}""",
            """{"type":"bar_chart","categories":["${"c".repeat(31)}"],"values":[2],"yMax":3}""",
            """{"type":"table","headers":["${"H".repeat(61)}"],"rows":[["x"]]}""",
            """{"type":"table","headers":["H"],"rows":[["${"x".repeat(81)}"]]}""",
            """{"type":"cube_net","faceLabels":["${"a".repeat(21)}"]}""",
            """{"type":"matchsticks","text":"${"a".repeat(121)}"}"""
        )
        for (json in invalid) {
            assertThrows(GenerationQualityException::class.java) {
                GeneratedVisualParser.parse(JSONObject(json))
            }
        }
    }

    @Test fun exactlyBoundedTextsArePreserved() {
        val clock = GeneratedVisualParser.parse(JSONObject(
            """{"type":"clock","hours":10,"minutes":30,"title":"${"T".repeat(120)}"}"""))
        assertEquals("T".repeat(120), clock?.title)
        val polygon = GeneratedVisualParser.parse(JSONObject(
            """{"type":"polygon","shape":"square","labels":{"top":"${"a".repeat(40)}"}}"""))
        assertEquals("a".repeat(40), polygon?.polygon?.sideLabels?.get("top"))
        val table = GeneratedVisualParser.parse(JSONObject(
            """{"type":"table","headers":["${"H".repeat(60)}"],"rows":[["${"x".repeat(80)}"]]}"""))
        assertEquals("H".repeat(60), table?.table?.headers?.first())
        assertEquals("x".repeat(80), table?.table?.rows?.first()?.first())
        assertEquals("", GeneratedVisualParser.parse(JSONObject(
            """{"type":"clock","hours":10,"minutes":30}"""))?.title)
    }

}
