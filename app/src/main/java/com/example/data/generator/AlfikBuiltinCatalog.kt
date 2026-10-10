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
                p["parameterRange"].numbers(), p["allowedFamilies"].strings(), p["sourceTopicIds"].strings().toSet(), p["sourceIds"].strings())
        },
        families = root["families"].list().map { row ->
            val f = row.map()
            AlfikCore.Family(f["id"].text(), f["tier"].number(), f["topic"].text(), f["grades"].numbers().toSet(),
                f["params"].map().entries.associate { it.key.text() to it.value.numbers() },
                f["variables"].list().map { it.map().let { v -> v["name"].text() to v["expression"].text() } },
                f["prompt"].text(), f["solution"].text())
        }
    ).validate() }

    fun contextFor(grade: Int): String {
        val p = data.profile(grade)
        val rawProfile = root["profiles"].list().map { it.map() }.single { it["grade"].number() == grade }
        val sources = root["sources"].list().map { it.map() }.filter { it["id"] in p.sources }
        require(sources.size == p.sources.size && sources.all { it["grade"].number() == grade && it["school"] == "primary" })
        // Deliberately omit authored offline templates AND their solutions from AI context.
        return adapter.toJson(mapOf("version" to AlfikCore.VERSION, "grade" to grade, "school" to "primary",
            "sourceIds" to p.sources,
            "sources" to sources.map { s -> s.filterKeys { it in listOf("id", "sha256", "edition", "grade", "topics", "questionCount") } },
            "instruction" to "Use broad observed skills for new reasoning and representations, not copied question order, stories or numbers. This is a reviewed sample, not all 110 files. Historical layouts stay separate; use current technical slots. No absent diagrams.",
            "exclusions" to rawProfile["exclusions"], "limitations" to rawProfile["limitations"]))
    }
}
