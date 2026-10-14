package com.example.data.generator

import com.google.firebase.ai.type.Schema

/**
 * Strict JSON shapes for both Gemini calls. Mathematical/visual truth is validated
 * separately; the model schema prevents many truncated or malformed objects.
 */
internal object GeminiStructuredSchemas {
    private val cell = Schema.array(Schema.integer())
    private val labeledPoints = Schema.obj(
        mapOf("start" to Schema.double(), "A" to Schema.double(),
            "B" to Schema.double(), "C" to Schema.double()),
        optionalProperties = listOf("start", "A", "B", "C")
    )
    private val labels = Schema.obj(
        mapOf("top" to Schema.string(), "left" to Schema.string()),
        optionalProperties = listOf("top", "left")
    )
    private val diagram = Schema.anyOf(listOf(
        Schema.obj(mapOf(
            "type" to Schema.enumeration(listOf("grid")), "title" to Schema.string(),
            "rows" to Schema.integer(), "cols" to Schema.integer(),
            "filledCells" to Schema.array(cell)
        ), optionalProperties = listOf("filledCells")),
        Schema.obj(mapOf(
            "type" to Schema.enumeration(listOf("clock")), "title" to Schema.string(),
            "hours" to Schema.integer(), "minutes" to Schema.integer()
        )),
        Schema.obj(mapOf(
            "type" to Schema.enumeration(listOf("number_line")), "title" to Schema.string(),
            "min" to Schema.double(), "max" to Schema.double(),
            "step" to Schema.double(), "points" to labeledPoints
        )),
        Schema.obj(mapOf(
            "type" to Schema.enumeration(listOf("polygon")), "title" to Schema.string(),
            "shape" to Schema.enumeration(listOf("rectangle", "triangle", "square", "trapezoid", "circle")),
            "labels" to labels
        ), optionalProperties = listOf("labels")),
        Schema.obj(mapOf(
            "type" to Schema.enumeration(listOf("bar_chart")), "title" to Schema.string(),
            "categories" to Schema.array(Schema.string()), "values" to Schema.array(Schema.double()),
            "yMax" to Schema.double()
        )),
        Schema.obj(mapOf(
            "type" to Schema.enumeration(listOf("table")), "title" to Schema.string(),
            "headers" to Schema.array(Schema.string()), "rows" to Schema.array(Schema.array(Schema.string()))
        )),
        Schema.obj(mapOf(
            "type" to Schema.enumeration(listOf("matchsticks")), "title" to Schema.string(),
            "text" to Schema.string()
        )),
        Schema.obj(mapOf(
            "type" to Schema.enumeration(listOf("cube_net")), "title" to Schema.string(),
            "faceLabels" to Schema.array(Schema.string())
        ), optionalProperties = listOf("faceLabels"))
    ))
    private val planItem = Schema.obj(mapOf(
        "number" to Schema.integer(), "mechanism" to Schema.string(),
        "topic" to Schema.string(), "representation" to Schema.string()
    ))
    private val optionItem = Schema.obj(mapOf("id" to Schema.string(), "text" to Schema.string()))
    private val statementItem = Schema.obj(mapOf("id" to Schema.string(), "text" to Schema.string()))
    private val questionItem = Schema.obj(mapOf(
        "number" to Schema.integer(), "type" to Schema.string(), "mechanism" to Schema.string(),
        "prompt" to Schema.string(), "options" to Schema.array(optionItem),
        "statements" to Schema.array(statementItem), "correctAnswer" to Schema.string(),
        "fullSolution" to Schema.string(), "scoringRubric" to Schema.string(),
        "skill" to Schema.string(), "visual" to diagram
    ), optionalProperties = listOf("scoringRubric", "visual"))

    val generation = Schema.obj(mapOf(
        "plan" to Schema.array(planItem), "questions" to Schema.array(questionItem)
    ))

    private val verifiedAnswer = Schema.obj(mapOf(
        "number" to Schema.integer(), "answer" to Schema.string(), "solution" to Schema.string(),
        "unambiguous" to Schema.boolean(), "correctPolish" to Schema.boolean(),
        "gradeAppropriate" to Schema.boolean(), "visualConsistent" to Schema.boolean(),
        "answerNotShownInVisual" to Schema.boolean()
    ))
    val verification = Schema.obj(mapOf(
        "distinctMechanisms" to Schema.boolean(), "answers" to Schema.array(verifiedAnswer)
    ))
}
