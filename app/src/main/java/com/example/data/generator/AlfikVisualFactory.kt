package com.example.data.generator

import com.example.data.model.*

/** Original structured diagrams derived only from generated public task parameters. */
object AlfikVisualFactory {
    fun forItem(item: AlfikCore.Item): VisualSpec? {
        val v=item.values
        fun n(key:String, fallback:Long=0)=v[key]?:fallback
        fun grid(rows:Int, cols:Int, filled:List<List<Int>> = emptyList(), title:String)=VisualSpec(
            type="grid", title=title, grid=GridSpec(rows.coerceIn(2,8),cols.coerceIn(2,8),filledCells=filled))
        return when(item.visualKind){
            "grid-rectangle" -> {
                val r=n("a").toInt().coerceIn(2,8); val c=n("b").toInt().coerceIn(2,8)
                grid(r,c,(0 until r).flatMap { y -> (0 until c).map { x -> listOf(y,x) } },"Układ kropek")
            }
            "grid-hole" -> {
                val r=n("rows").toInt().coerceIn(3,8); val c=n("cols").toInt().coerceIn(3,8)
                grid(r,c,(1 until r-1).flatMap { y -> (1 until c-1).map { x -> listOf(y,x) } },"Po usunięciu zewnętrznego brzegu")
            }
            "checkerboard" -> {
                val s=n("side").toInt().coerceIn(3,7)
                grid(s,s,(0 until s).flatMap { y -> (0 until s).filter { x -> (x+y)%2==0 }.map { x -> listOf(y,x) } },"Czarne pola planszy")
            }
            "layer-grid" -> {
                val r=n("a").toInt().coerceIn(2,8); val c=n("b").toInt().coerceIn(2,8)
                grid(r,c,(0 until r).flatMap { y -> (0 until c).map { x -> listOf(y,x) } },"Jedna pozostawiona warstwa")
            }
            "cross-grid" -> {
                val arm=n("a").toInt().coerceIn(1,3); val s=arm*2+1; val mid=arm
                grid(s,s,(0 until s).flatMap { y -> (0 until s).filter { x -> x==mid || y==mid }.map { x -> listOf(y,x) } },"Krzyż z pól")
            }
            "square-grid" -> {
                val s=n("side").toInt().coerceIn(2,8)
                grid(s,s,(0 until s).flatMap { y -> (0 until s).map { x -> listOf(y,x) } },"Powiększony kwadrat kropek")
            }
            "expanded-grid" -> {
                val r=(n("a")+1).toInt().coerceIn(2,8); val c=(n("b")+1).toInt().coerceIn(2,8)
                grid(r,c,(0 until r-1).flatMap { y -> (0 until c-1).map { x -> listOf(y,x) } },"Stary prostokąt i nowy rząd z kolumną")
            }
            "border-grid" -> {
                val s=n("side").toInt().coerceIn(3,8)
                val cells=(0 until s).flatMap { y -> (0 until s).filter { x -> y==0||x==0||y==s-1||x==s-1 }.map { x -> listOf(y,x) } }
                grid(s,s,cells,"Pola na zewnętrznym brzegu")
            }
            "number-line" -> {
                val start=n("a").toDouble(); val end=n("end").toDouble()
                VisualSpec("number_line","Dwa jednakowe skoki",numberLine=NumberLineSpec(start,end,(end-start)/2.0,linkedMapOf("start" to start,"koniec" to end)))
            }
            "rectangle" -> {
                val a=n("a",n("width",2)); val b=n("b",n("height",2))
                VisualSpec("polygon","Prostokąt z danych",polygon=PolygonSpec("rectangle", sideLabels=mapOf("top" to "$a cm","left" to "$b cm")))
            }
            "triangle" -> VisualSpec("polygon","Trzeci bok jest niewiadomą",polygon=PolygonSpec("triangle",sideLabels=mapOf("top" to "${n("a")} cm","left" to "${n("b")} cm")))
            "clock" -> VisualSpec("clock","Wskazanie zegara",clock=ClockSpec(n("hour",1).toInt().coerceIn(1,12),30))
            "matchsticks" -> VisualSpec("matchsticks","Łańcuch kwadratów",matchsticks=MatchsticksSpec("□" + "─□".repeat(n("a").toInt().coerceIn(1,8)),"Sąsiednie kwadraty mają wspólny bok"))
            "dice-table" -> VisualSpec("table","Dane z rzutów",table=TableSpec(listOf("Rzut / suma","Wartość"), listOf(listOf("pierwszy",n("a").toString()),listOf("łącznie",n("sum").toString()),listOf("szukany","?"))))
            "symbol-table" -> VisualSpec("table","Wartości symboli",table=TableSpec(listOf("Dane","Wartość"),listOf(listOf("pierwszy parametr",n("a").toString()),listOf("drugi parametr",n("b").toString()))))
            "balance-table" -> VisualSpec("table","Dwa ważenia",table=TableSpec(listOf("Układ","Masa"),listOf(listOf("2 walce","${n("aa")} g"),listOf("walec + stożek","${n("ab")} g"))))
            "color-bars" -> VisualSpec("bar_chart","Liczba pól przed przemalowaniem",barChart=BarChartSpec(categories=listOf("czerwone","niebieskie"),values=listOf(n("red").toFloat(),n("a").toFloat()),yMax=maxOf(n("red"),n("a")).toFloat()))
            "polygon" -> VisualSpec("polygon","Schemat wielokąta",polygon=PolygonSpec("triangle",sideLabels=mapOf("top" to "${n("a")} boków")))
            "table" -> VisualSpec("table","Dane bryły",table=TableSpec(listOf("Parametr","Wartość"),listOf(listOf("liczba boków podstawy",n("a").toString()),listOf("liczba ścian",n("faces").takeIf{it>0}?.toString() ?: "—"))))
            else -> null
        }
    }
}