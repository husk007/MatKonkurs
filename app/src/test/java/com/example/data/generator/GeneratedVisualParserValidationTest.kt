package com.example.data.generator

import org.json.JSONObject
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
}
