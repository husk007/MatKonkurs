package com.example.data.generator

import com.squareup.moshi.Moshi

/** Only reviewed abstract source observations plus authored recipes are bundled. */
object OlimpusCatalog {
    private val adapter = Moshi.Builder().build().adapter(Any::class.java)
    @Suppress("UNCHECKED_CAST") private fun Any?.obj() = this as? Map<String, Any?> ?: error("Invalid Olimpus object")
    private fun Any?.list() = this as? List<*> ?: error("Invalid Olimpus array")
    private fun Any?.str() = this as? String ?: error("Invalid Olimpus string")
    private fun Any?.num(): Int { val n = this as? Number ?: error("Invalid Olimpus number"); require(n.toDouble() == n.toInt().toDouble()); return n.toInt() }
    private fun Any?.strings() = list().map { it.str() }

    private val root: Map<String, Any?> by lazy {
        val stream = OlimpusCatalog::class.java.getResourceAsStream("/olimpus.v1.json") ?: error("Missing Olimpus source catalog")
        val value = stream.bufferedReader(Charsets.UTF_8).use { adapter.fromJson(it.readText()).obj() }
        require(value["schemaVersion"].num() == 1 && value["version"] == OlimpusCore.VERSION)
        value
    }

    val data: OlimpusCore.Catalog by lazy {
        val profiles = root["profiles"].list().map { raw -> val p = raw.obj()
            OlimpusCore.Profile(
                p["grade"].num(), p["count"].num(), p["optionCount"].num(), p["durationMinutes"].num(), p["startPoints"].num(),
                p["sourceIds"].strings(), p["visualTargetFull"].num(),
                p["topicWeights"].obj().mapValues { it.value.num() }, p["eligibleFamilyCount"].num()
            )
        }
        val families = root["bank"].list().map { raw -> val f = raw.list(); require(f.size == 9)
            OlimpusCore.Family(f[0].str(), f[1].num(), f[2].str(), f[3].num(), f[4].str(), f[5].str(), f[6].str(), f[7].str(), f[8].num())
        }
        OlimpusCore.Catalog(profiles, families).validate()
    }

    fun contextFor(grade: Int): String {
        val p = data.profile(grade)
        val sources = root["sources"].list().map { it.obj() }.filter { it["id"] in p.sourceIds }
        require(sources.size == 2 && sources.all { it["grade"].num() == grade && it["school"] == "primary" })
        return adapter.toJson(mapOf(
            "matrixVersion" to OlimpusCore.VERSION,
            "grade" to grade,
            "sourceCount" to 2,
            "sourceIds" to p.sourceIds,
            "sources" to sources,
            "officialCurrent" to root["officialProfile"],
            "topicWeights" to p.weights,
            "officialTopics" to root["officialTopics"].obj()[grade.toString()],
            "visualTargetFull" to p.visualTargetFull,
            "instruction" to root["generationPolicy"].obj()["instruction"],
            "limitations" to root["generationPolicy"].obj()["offlineLimitations"],
            "note" to "Archiwalne PDF-y 2024 i 2025 dostarczają obserwacji treści i reprezentacji. Bieżące 30 pytań / 4 decyzje / 80 minut / 120 punktów startowych pochodzą z osobno przypiętego oficjalnego regulaminu 2026."
        ))
    }

    fun visualTargetFor(grade: Int, count: Int): Int {
        val p = data.profile(grade)
        return if (count >= 5) kotlin.math.ceil(count.toDouble() * p.visualTargetFull / p.count).toInt().coerceAtLeast(1) else 0
    }
}
