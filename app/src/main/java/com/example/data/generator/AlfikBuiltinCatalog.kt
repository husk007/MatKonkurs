package com.example.data.generator

import com.squareup.moshi.Moshi

/** Moshi's built-in Map adapter is JVM-safe; no Android org.json or reflection adapter. */
object AlfikBuiltinCatalog {
    private val adapter by lazy { Moshi.Builder().build().adapter(Map::class.java) }
    private val root: Map<*, *> by lazy { checkNotNull(AlfikBuiltinCatalog::class.java.getResourceAsStream("/alfik.v1.json")) {
        "Missing reviewed Alfik catalog"
    }.bufferedReader(Charsets.UTF_8).use { reader -> checkNotNull(adapter.fromJson(reader.readText())) }.also {
        require(it["schemaVersion"].number() == 1 && it["version"] == AlfikCore.VERSION && it["contestId"] == "alfik")
    } }

    private fun Any?.map() = this as? Map<*, *> ?: error("Invalid catalog object")
    private fun Any?.list() = this as? List<*> ?: error("Invalid catalog array")
    private fun Any?.text() = this as? String ?: error("Invalid catalog text")
    private fun Any?.number(): Int {
        val number = (this as? Number)?.toDouble() ?: error("Invalid catalog number")
        require(number.isFinite() && number == number.toInt().toDouble())
        return number.toInt()
    }
    private fun Any?.strings() = list().map { it.text() }
    private fun Any?.numbers() = list().map { it.number() }
    val data: AlfikCore.Catalog by lazy { AlfikCore.Catalog(
        profiles = root["profiles"].list().map { row ->
            val p = row.map()
            require(p["school"] == "primary" && p["stage"] == "1")
            AlfikCore.Profile(p["grade"].number(), p["questionCount"].number(), p["optionCount"].number(),
                p["parameterRange"].numbers(), p["allowedFamilies"].strings(), p["sourceTopicIds"].strings().toSet(), p["sourceIds"].strings(),
                p["topicWeights"]?.map()?.entries?.associate { it.key.text() to it.value.number() } ?: emptyMap(),
                p["visualTargetFull"]?.number() ?: 0)
        },
        families = root["families"].list().map { row ->
            val f = row.map()
            AlfikCore.Family(f["id"].text(), f["tier"].number(), f["topic"].text(), f["grades"].numbers().toSet(),
                f["params"].map().entries.associate { it.key.text() to it.value.numbers() },
                f["variables"].list().map { it.map().let { v -> v["name"].text() to v["expression"].text() } },
                f["prompt"].text(), f["solution"].text(), f["visualKind"] as? String)
        }
    ).validate() }

    fun visualTargetFor(grade: Int, questionCount: Int): Int {
        val p = data.profile(grade)
        require(questionCount in 1..p.count)
        if (p.visualTargetFull == 0) return 0
        return ((questionCount * p.visualTargetFull + p.count - 1) / p.count)
            .coerceAtLeast(if (questionCount >= 5) 1 else 0)
    }

    fun contextFor(grade: Int): String {
        val p = data.profile(grade)
        val rawProfile = root["profiles"].list().map { it.map() }.single { it["grade"].number() == grade }
        val sources = root["sources"].list().map { it.map() }.filter { it["id"] in p.sources }
        require(sources.size == p.sources.size && sources.all { it["grade"].number() == grade && it["school"] == "primary" })
        // Abstract paper signals, no historical tasks, local paths or offline answers.
        return adapter.toJson(mapOf("version" to AlfikCore.VERSION, "grade" to grade, "school" to "primary",
            "sourceCount" to sources.size, "sourceIds" to p.sources,
            "sources" to sources.map { s -> s.filterKeys { it in setOf("id", "sha256", "editionId", "grade", "questionCount", "classificationConfidence") } },
            "observedTopicCounts" to rawProfile["topicWeights"],
            "observedMechanisms" to rawProfile["methodObservations"],
            "visualRiskPositions" to rawProfile["visualRiskPositions"], "visualConfirmedCandidates" to rawProfile["visualConfirmedCandidates"],
            "visualMotifs" to rawProfile["visualMotifs"], "visualTargetFull" to rawProfile["visualTargetFull"],
            "instruction" to "The dataset comprises EVERY available matching primary-grade Alfik paper from the 110-PDF local archive. Topic frequencies were classified using text heuristics; all source pages were scanned for visual structure; generated diagrams are original structured visuals, not historical images. Use these abstract signals as inspiration and create fresh, independently solvable problems, not paraphrases. Historical edition counts differ; honor the current practice slots, single-choice format and the child's grade. Never require a missing image.",
            "exclusions" to rawProfile["exclusions"], "limitations" to rawProfile["limitations"]))
    }
}
