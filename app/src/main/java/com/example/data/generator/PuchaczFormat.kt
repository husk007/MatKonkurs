package com.example.data.generator

import com.squareup.moshi.Moshi

/** Shared archive-derived Puchacz format (shared/generation/puchacz.v1.json); no task text is bundled. */
object PuchaczFormat {
    @Suppress("UNCHECKED_CAST")
    private val root: Map<String, Any?> by lazy {
        val stream = PuchaczFormat::class.java.getResourceAsStream("/puchacz.v1.json") ?: error("Missing Puchacz format")
        val value = Moshi.Builder().build().adapter(Map::class.java).fromJson(stream.bufferedReader(Charsets.UTF_8).use { it.readText() }) as Map<String, Any?>
        require((value["schemaVersion"] as Number).toInt() == 1 && value["version"] == "puchacz-format-2026-v1")
        value
    }
    val durationMinutes: Int get() = (root["durationMinutes"] as Number).toInt()
    /** Points of each task in a full paper for the given stage ("1".."3") and grade (1..3). */
    @Suppress("UNCHECKED_CAST")
    fun schedule(stage: String, grade: Int): List<Int> {
        val all = root["schedules"] as Map<String, Map<String, List<Number>>>
        val points = all.getValue(stage).getValue(grade.toString()).map { it.toInt() }
        require(points.all { it in 2..12 } && points.sum() in 33..68)
        return points
    }
}
