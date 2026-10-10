package com.example.data.generator

import com.squareup.moshi.Moshi

/** Only abstract observations plus authored recipes are bundled, never original PDFs. */
object KangurCatalog {
    private val adapter = Moshi.Builder().build().adapter(Any::class.java)
    @Suppress("UNCHECKED_CAST") private fun Any?.obj() = this as? Map<String, Any?> ?: error("Invalid Kangur object")
    private fun Any?.list() = this as? List<*> ?: error("Invalid Kangur array")
    private fun Any?.str() = this as? String ?: error("Invalid Kangur string")
    private fun Any?.num(): Int { val n=this as? Number ?: error("Invalid Kangur number");require(n.toDouble()==n.toInt().toDouble());return n.toInt() }
    private fun Any?.strings()=list().map{it.str()}
    private fun Any?.ints()=list().map{it.num()}
    private val root: Map<String,Any?> by lazy {
        val stream=KangurCatalog::class.java.getResourceAsStream("/kangur.v1.json") ?: error("Missing Kangur source catalog")
        val value=stream.bufferedReader(Charsets.UTF_8).use{adapter.fromJson(it.readText()).obj()}
        require(value["schemaVersion"].num()==1 && value["version"]==KangurCore.VERSION)
        value
    }
    val data: KangurCore.Catalog by lazy {
        val profiles=root["profiles"].list().map { raw -> val p=raw.obj()
            KangurCore.Profile(p["category"].str(),p["grades"].ints(),p["count"].num(),p["range"].ints(),
                p["sourceIds"].strings(),p["weights"].obj().mapValues{it.value.num()},p["familyIds"].strings())
        }
        val families=root["bank"].list().map { raw -> val f=raw.list();require(f.size==8)
            KangurCore.Family(f[0].str(),f[1].num(),f[2].str(),f[3].num(),f[4].str(),f[5].str(),f[6].str(),f[7].str())
        }
        KangurCore.Catalog(profiles,families).validate()
    }
    fun contextFor(grade:Int):String {
        val p=data.profile(grade)
        val sources=root["sources"].list().map{it.obj()}.filter{it["id"] in p.sources}
        require(sources.size==3 && sources.all{it["kind"]=="paper"&&it["school"]=="primary"&&it["category"]==p.category&&grade in it["grades"].ints()})
        return adapter.toJson(mapOf("matrixVersion" to KangurCore.VERSION,"category" to p.category,"grade" to grade,
            "sourceIds" to p.sources,"sources" to sources,"topicCounts" to p.weights,
            "instruction" to "Create original single-choice questions with five distinct options and exactly one correct answer. Use abstract category observations only, never historic task copies or name/number-only variants. Set skill to a topicCounts key. Independently solve every question. Honor category and grade; Junior and Student are excluded. Never require an absent image: provide complete supported visual data or self-contained text. Evidence is from 2023-2025 only, not the 2026 answer key. Editorial inspection is not independent verification of all source solutions."))
    }
}
