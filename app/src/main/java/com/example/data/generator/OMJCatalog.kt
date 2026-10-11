package com.example.data.generator

import com.squareup.moshi.Moshi

/** Abstract corpus metadata plus authored OMJ practice recipes. */
object OMJCatalog {
    private val adapter=Moshi.Builder().build().adapter(Any::class.java)
    @Suppress("UNCHECKED_CAST") private fun Any?.obj()=this as? Map<String,Any?>?:error("Invalid OMJ object")
    private fun Any?.list()=this as? List<*>?:error("Invalid OMJ array")
    private fun Any?.str()=this as? String?:error("Invalid OMJ string")
    private fun Any?.num():Int{val n=this as? Number?:error("Invalid OMJ number");require(n.toDouble()==n.toInt().toDouble());return n.toInt()}
    private val root:Map<String,Any?> by lazy{val stream=OMJCatalog::class.java.getResourceAsStream("/omj.v1.json")?:error("Missing OMJ source catalog");val v=stream.bufferedReader(Charsets.UTF_8).use{adapter.fromJson(it.readText()).obj()};require(v["schemaVersion"].num()==1&&v["version"]==OMJCore.VERSION);v}
    val data:OMJCore.Catalog by lazy{
        val topics=root["topics"].obj()
        fun weights(mode:String)=topics[mode].obj().mapValues{it.value.num()}
        val test=root["testBank"].list().map{raw->val f=raw.list();require(f.size==9);OMJCore.TestFamily(f[0].str(),f[1].num(),f[2].str(),f[3].num(),f[4].str(),f[5].str(),f[6].str(),f[7].str(),f[8].num())}
        val open=root["openBank"].list().map{raw->val f=raw.list();require(f.size==7);OMJCore.OpenFamily(f[0].str(),f[1].num(),f[2].str(),f[3].num(),f[4].str(),f[5].str(),f[6].str())}
        OMJCore.Catalog(test,open,weights("test"),weights("open")).validate()
    }
    fun contextFor(mode:String):String{
        require(mode in setOf(OMJCore.TEST,OMJCore.OPEN));val current=root["currentProfiles"].obj()[mode].obj();val history=root["history"].obj();val policy=root["generationPolicy"].obj()
        return adapter.toJson(mapOf("matrixVersion" to OMJCore.VERSION,"mode" to mode,"currentProfile" to current,
            "recentTopicEvidence" to root["topics"].obj()[mode],"historicalEvidence" to history[if(mode==OMJCore.TEST)"test" else "open"],
            "instruction" to policy["instruction"],"limitations" to policy["offlineLimitations"],"aiSkills" to policy["aiSkills"],
            "note" to "The supplied OMJ test/open papers are common across participants and are not grade-specific. The source archive contains historical OMG/OMJ materials; current format is taken only from the latest supplied complete paper for the requested mode."))
    }
}
