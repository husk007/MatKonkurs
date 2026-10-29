package com.example.data.generator

import com.example.data.model.*
import org.json.JSONArray
import org.json.JSONObject

/** Strict allowlist for model-generated diagrams. No SVG/HTML/URLs are accepted. */
object GeneratedVisualParser {
    private fun JSONObject.text(key:String,max:Int)=optString(key,"").trim().take(max)
    // Model labels must not silently stringify JSON null, booleans or containers.
    private fun label(value:Any?, max:Int, required:Boolean=false, allowNumber:Boolean=false):String {
        if(value !is String && !(allowNumber && value is Number && value.toDouble().isFinite()))
            throw GenerationQualityException("visual-label")
        val text=value.toString()
        if(text.length>max) throw GenerationQualityException("visual-label")
        if(required && text.isBlank()) throw GenerationQualityException("visual-label")
        return text
    }
    private fun number(obj:JSONObject,key:String,min:Double,max:Double):Double {
        val n=obj.optDouble(key,Double.NaN); if(!n.isFinite()||n<min||n>max) throw GenerationQualityException("invalid-visual-$key"); return n
    }
    private fun int(obj:JSONObject,key:String,min:Int,max:Int):Int { val n=number(obj,key,min.toDouble(),max.toDouble()); if(n.toInt().toDouble()!=n)throw GenerationQualityException("invalid-visual-$key");return n.toInt() }
    fun parse(obj:JSONObject?):VisualSpec? {
        if(obj==null)return null
        val type=obj.text("type",30)
        val title=if(obj.has("title")) label(obj.opt("title"),120).trim() else ""
        val allowed = when(type) {
            "grid" -> setOf("type","title","rows","cols","filledCells")
            "clock" -> setOf("type","title","hours","minutes")
            "number_line" -> setOf("type","title","min","max","step","points")
            "polygon" -> setOf("type","title","shape","labels")
            "bar_chart" -> setOf("type","title","categories","values","yMax")
            "table" -> setOf("type","title","headers","rows")
            "matchsticks" -> setOf("type","title","text")
            "cube_net" -> setOf("type","title","faceLabels")
            else -> throw GenerationQualityException("visual-type")
        }
        for (key in obj.keys()) if (key !in allowed) throw GenerationQualityException("visual-field")
        return when(type){
            "grid"->{ val rows=int(obj,"rows",2,8);val cols=int(obj,"cols",2,8);val a=obj.optJSONArray("filledCells")?:if(obj.has("filledCells"))throw GenerationQualityException("visual-grid-fields") else JSONArray();if(a.length()>64)throw GenerationQualityException("visual-grid-size");val cells=(0 until a.length()).map{i->val c=a.optJSONArray(i)?:throw GenerationQualityException("visual-cell");if(c.length()!=2)throw GenerationQualityException("visual-cell");listOf(c.getInt(0),c.getInt(1)).also{if(it[0] !in 0 until rows||it[1] !in 0 until cols)throw GenerationQualityException("visual-cell")}};VisualSpec("grid",title=title,grid=GridSpec(rows,cols,cells)) }
            "clock"->VisualSpec("clock",title=title,clock=ClockSpec(int(obj,"hours",0,23),int(obj,"minutes",0,59)))
            "number_line"->{val min=number(obj,"min",-10000.0,10000.0);val max=number(obj,"max",-10000.0,10000.0);val step=number(obj,"step",0.0001,10000.0);if(max<=min)throw GenerationQualityException("visual-line-range");val pts=linkedMapOf<String,Double>();val po=obj.optJSONObject("points")?:if(obj.has("points"))throw GenerationQualityException("visual-points") else JSONObject();for(k in po.keys()){if(pts.size>=8||k.isBlank()||k.length>20||k in setOf("__proto__","constructor","prototype"))throw GenerationQualityException("visual-points");val v=po.optDouble(k,Double.NaN);if(!v.isFinite()||v<min||v>max)throw GenerationQualityException("visual-point");pts[k]=v};VisualSpec("number_line",title=title,numberLine=NumberLineSpec(min,max,step,pts))}
            "polygon"->{val shape=obj.text("shape",20);if(shape !in setOf("rectangle","triangle","square","trapezoid","circle"))throw GenerationQualityException("visual-shape");val labels=obj.optJSONObject("labels")?:if(obj.has("labels"))throw GenerationQualityException("visual-labels") else JSONObject();val m=linkedMapOf<String,String>();for(k in labels.keys())if(k !in setOf("top","left"))throw GenerationQualityException("visual-labels");for(k in listOf("top","left"))if(labels.has(k))m[k]=label(labels.get(k),40);VisualSpec("polygon",title=title,polygon=PolygonSpec(shape,sideLabels=m))}
            "bar_chart"->{val cats=obj.optJSONArray("categories")?:throw GenerationQualityException("visual-bars");val vals=obj.optJSONArray("values")?:throw GenerationQualityException("visual-bars");if(cats.length() !in 1..8||cats.length()!=vals.length())throw GenerationQualityException("visual-bars");val c=(0 until cats.length()).map{label(cats.get(it),30,true)};val v=(0 until vals.length()).map{vals.getDouble(it).toFloat().also{x->if(!x.isFinite()||x<0||x>100000)throw GenerationQualityException("visual-bars")}};VisualSpec("bar_chart",title=title,barChart=BarChartSpec(categories=c,values=v,yMax=maxOf(v.maxOrNull()?:1f,number(obj,"yMax",0.001,100000.0).toFloat()))) }
            "table"->{val hs=obj.optJSONArray("headers")?:throw GenerationQualityException("visual-table");val rs=obj.optJSONArray("rows")?:throw GenerationQualityException("visual-table");if(hs.length() !in 1..5||rs.length()>8)throw GenerationQualityException("visual-table");val headers=(0 until hs.length()).map{label(hs.get(it),60,true)};val rows=(0 until rs.length()).map{i->val row=rs.getJSONArray(i);if(row.length()!=headers.size)throw GenerationQualityException("visual-table");(0 until row.length()).map{label(row.get(it),80,allowNumber=true)}};VisualSpec("table",title=title,table=TableSpec(headers,rows))}
            "matchsticks"->{val t=label(obj.opt("text"),120,true).trim();if(t.isBlank())throw GenerationQualityException("visual-matchsticks");VisualSpec("matchsticks",title=title,matchsticks=MatchsticksSpec(t))}
            "cube_net"->{val a=obj.optJSONArray("faceLabels")?:if(obj.has("faceLabels"))throw GenerationQualityException("visual-cube-labels") else JSONArray();if(a.length() !in 0..6)throw GenerationQualityException("visual-cube-net");val labels=(0 until a.length()).map{label(a.get(it),20)};VisualSpec("cube_net",title=title,cubeNet=CubeNetSpec(labels))}
            else->throw GenerationQualityException("visual-type")
        }
    }
    fun toJson(v:VisualSpec?):Any? { if(v==null)return JSONObject.NULL; val o=JSONObject().put("type",v.type).put("title",v.title.orEmpty()); when(v.type){
        "grid"->v.grid?.let{g->o.put("rows",g.rows).put("cols",g.cols).put("filledCells",JSONArray(g.filledCells.map{JSONArray(it)}))}
        "clock"->v.clock?.let{o.put("hours",it.hours).put("minutes",it.minutes)}
        "number_line"->v.numberLine?.let{n->o.put("min",n.min).put("max",n.max).put("step",n.step).put("points",JSONObject(n.labeledPoints))}
        "polygon"->v.polygon?.let{p->o.put("shape",p.shapeType).put("labels",JSONObject(p.sideLabels))}
        "bar_chart"->v.barChart?.let{b->o.put("categories",JSONArray(b.categories)).put("values",JSONArray(b.values)).put("yMax",b.yMax)}
        "table"->v.table?.let{t->o.put("headers",JSONArray(t.headers)).put("rows",JSONArray(t.rows.map{JSONArray(it)}))}
        "matchsticks"->v.matchsticks?.let{o.put("text",it.equationText)}
        "cube_net"->v.cubeNet?.let{o.put("faceLabels",JSONArray(it.faceLabels))}
    };return o }
}