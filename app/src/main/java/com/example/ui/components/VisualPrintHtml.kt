package com.example.ui.components

import com.example.data.model.VisualSpec

private fun h(value: String): String = value
    .replace("&", "&amp;")
    .replace("<", "&lt;")
    .replace(">", "&gt;")
    .replace("\"", "&quot;")
    .replace("'", "&#39;")

/** Self-contained print HTML for structured diagrams; never emits remote URLs or model HTML. */
fun visualToPrintHtml(visual: VisualSpec?): String {
    if (visual == null) return ""
    val title = h(visual.title.orEmpty())
    val body = when (visual.type) {
        "grid" -> visual.grid?.let { grid ->
            buildString {
                append("<table style='border-collapse:collapse;margin:6px auto'>")
                val filled = grid.filledCells.mapNotNull { if (it.size >= 2) it[0] to it[1] else null }.toSet()
                for (row in 0 until grid.rows.coerceIn(2, 8)) {
                    append("<tr>")
                    for (col in 0 until grid.cols.coerceIn(2, 8)) {
                        val background = if ((row to col) in filled) "#555" else "#fff"
                        append("<td style='width:20px;height:20px;border:1px solid #333;background:$background'></td>")
                    }
                    append("</tr>")
                }
                append("</table>")
            }
        }.orEmpty()
        "clock" -> visual.clock?.let { clock ->
            "<div style='text-align:center;font-size:22px;border:2px solid #333;border-radius:50%;width:90px;height:90px;line-height:90px;margin:6px auto'>" +
                clock.hours.toString().padStart(2, '0') + ":" + clock.minutes.toString().padStart(2, '0') + "</div>"
        }.orEmpty()
        "number_line" -> visual.numberLine?.let { line ->
            val points = line.labeledPoints.entries.joinToString(" &nbsp; ") { h(it.key) + "=" + h(it.value.toString()) }
            "<div style='border-top:2px solid #333;margin:18px 20px 8px;padding-top:5px'>$points</div>"
        }.orEmpty()
        "polygon" -> visual.polygon?.let { polygon ->
            val labels = polygon.sideLabels.entries.joinToString(" · ") { h(it.key) + ": " + h(it.value) }
            "<div style='margin:8px auto;padding:18px;border:2px solid #333;width:140px;text-align:center'>" +
                h(polygon.shapeType) + " " + labels + "</div>"
        }.orEmpty()
        "bar_chart" -> visual.barChart?.let { chart ->
            val rows = chart.categories.zip(chart.values).joinToString("") { (category, value) ->
                val width = (value.coerceAtLeast(0f) * 6).coerceAtMost(180f)
                "<tr><td>${h(category)}</td><td><div style='height:12px;background:#555;width:${width}px'></div></td><td>${h(value.toString())}</td></tr>"
            }
            "<table style='margin:6px auto'>$rows</table>"
        }.orEmpty()
        "table" -> visual.table?.let { table ->
            val headers = table.headers.joinToString("") { "<th style='border:1px solid #333;padding:4px'>${h(it)}</th>" }
            val rows = table.rows.joinToString("") { row ->
                "<tr>" + row.joinToString("") { "<td style='border:1px solid #333;padding:4px'>${h(it)}</td>" } + "</tr>"
            }
            "<table style='border-collapse:collapse;margin:6px auto'><tr>$headers</tr>$rows</table>"
        }.orEmpty()
        "matchsticks" -> visual.matchsticks?.let {
            "<div style=\'text-align:center;font-size:24px;margin:8px\'>${h(it.equationText)}</div>"
        }.orEmpty()
        "cube_net" -> visual.cubeNet?.let { net ->
            val labels = (net.faceLabels + List(6) { (it + 1).toString() }).take(6)
            val cells = mapOf("0-1" to 0,"1-0" to 1,"1-1" to 2,"1-2" to 3,"1-3" to 4,"2-1" to 5)
            buildString {
                append("<table style=\'border-collapse:collapse;margin:6px auto\'>")
                for (r in 0..2) { append("<tr>"); for (c in 0..3) {
                    val i = cells["$r-$c"]
                    if (i == null) append("<td style=\'width:28px;height:28px\'></td>")
                    else append("<td style=\'width:28px;height:28px;border:1px solid #333;text-align:center\'>" + h(labels[i]) + "</td>")
                }; append("</tr>") }; append("</table>")
            }
        }.orEmpty()
        else -> ""
    }
    return if (body.isBlank()) "" else
        "<figure style='break-inside:avoid;text-align:center'><figcaption><strong>$title</strong></figcaption>$body</figure>"
}
