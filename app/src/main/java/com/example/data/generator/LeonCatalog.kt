package com.example.data.generator

import com.squareup.moshi.Moshi

/** Only abstract source observations plus authored recipes are bundled. */
object LeonCatalog {
    private val adapter = Moshi.Builder().build().adapter(Any::class.java)
    @Suppress("UNCHECKED_CAST") private fun Any?.obj() = this as? Map<String, Any?> ?: error("Invalid LEON object")
    private fun Any?.list() = this as? List<*> ?: error("Invalid LEON array")
    private fun Any?.str() = this as? String ?: error("Invalid LEON string")
    private fun Any?.num(): Int { val n=this as? Number ?: error("Invalid LEON number"); require(n.toDouble()==n.toInt().toDouble()); return n.toInt() }
    private fun Any?.strings()=list().map{it.str()}
    private fun Any?.ints()=list().map{it.num()}
    private val root: Map<String,Any?> by lazy {
        val stream=LeonCatalog::class.java.getResourceAsStream("/leon.v1.json") ?: error("Missing LEON source catalog")
        val value=stream.bufferedReader(Charsets.UTF_8).use{adapter.fromJson(it.readText()).obj()}
        require(value["schemaVersion"].num()==1 && value["version"]==LeonCore.VERSION)
        value
    }
    val data: LeonCore.Catalog by lazy {
        val profiles=root["profiles"].list().map { raw -> val p=raw.obj()
            LeonCore.Profile(p["grade"].num(),p["count"].num(),p["optionCount"].num(),p["durationMinutes"].num(),
                p["sourceIds"].strings(),p["topicWeights"].obj().mapValues{it.value.num()},p["familyIds"].strings())
        }
        val families=root["bank"].list().map { raw -> val f=raw.list(); require(f.size==8)
            LeonCore.Family(f[0].str(),f[1].num(),f[2].str(),f[3].num(),f[4].str(),f[5].str(),f[6].str(),f[7].str())
        }
        LeonCore.Catalog(profiles,families).validate()
    }
    @Suppress("UNCHECKED_CAST") private val openTasks get() = root["openTasks"].obj()
    val openTaskCount: Int get() = openTasks["count"].num()
    val openTaskPoints: Int get() = openTasks["points"].num()
    fun contextFor(grade:Int):String {
        val p=data.profile(grade)
        val sources=root["sources"].list().map{it.obj()}.filter{it["id"] in p.sources}
        require(sources.size==1 && sources.all{it["grade"].num()==grade && it["school"]=="primary"})
        val rawProfile=root["profiles"].list().map{it.obj()}.single{it["grade"].num()==grade}
        return adapter.toJson(mapOf(
            "matrixVersion" to LeonCore.VERSION,"grade" to grade,"sourceCount" to 1,"sourceIds" to p.sources,
            "sources" to sources,"topicCounts" to p.weights,"sourceQuestionType" to rawProfile["sourceQuestionType"],
            "instruction" to "Create original grade-appropriate LEON-style practice from abstract skills only. Exactly one spring-2025 source paper is available for this grade, so frequencies are descriptive rather than statistical. Use four A-D options. Historical papers mix single and multiple selection; state the intended answer type unambiguously. Independently solve every task. Never copy or closely paraphrase historical prompts. Never require a missing image. Do not infer current official duration or scoring from this source paper.",
            "limitations" to rawProfile["limitations"]
        ))
    }
}
