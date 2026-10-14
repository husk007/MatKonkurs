package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.VisualSpec
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.ceil
import java.util.Locale

@Composable
fun VisualSpecRenderer(
    visual: VisualSpec,
    modifier: Modifier = Modifier
) {
    Surface(
        modifier = modifier
            .fillMaxWidth()
            .padding(vertical = 12.dp),
        shape = RoundedCornerShape(12.dp),
        color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
        border = androidx.compose.foundation.BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            visual.title?.let {
                Text(
                    text = it,
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(bottom = 8.dp)
                )
            }

            when (visual.type) {
                "clock" -> {
                    visual.clock?.let { clock ->
                        ClockRenderer(hours = clock.hours, minutes = clock.minutes)
                    }
                }
                "number_line" -> {
                    visual.numberLine?.let { nl ->
                        NumberLineRenderer(
                            min = nl.min,
                            max = nl.max,
                            step = nl.step,
                            points = nl.labeledPoints
                        )
                    }
                }
                "polygon" -> {
                    visual.polygon?.let { poly ->
                        PolygonRenderer(poly)
                    }
                }
                "grid" -> {
                    visual.grid?.let { g ->
                        GridRenderer(
                            rows = g.rows,
                            cols = g.cols,
                            filledCells = g.filledCells
                        )
                    }
                }
                "bar_chart" -> {
                    visual.barChart?.let { bc ->
                        BarChartRenderer(
                            categories = bc.categories,
                            values = bc.values,
                            yMax = bc.yMax
                        )
                    }
                }
                "table" -> { visual.table?.let { t -> TableRenderer(headers = t.headers, rows = t.rows) } }
                "cube_net" -> { visual.cubeNet?.let { CubeNetRenderer(it.faceLabels) } }
                else -> {
                    // Matchstick or fallback
                    visual.matchsticks?.let { ms ->
                        Text(
                            text = ms.equationText,
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun ClockRenderer(hours: Int, minutes: Int) {
    val faceColor = MaterialTheme.colorScheme.surface
    val strokeColor = MaterialTheme.colorScheme.onSurface
    val hourHandColor = MaterialTheme.colorScheme.primary
    val minuteHandColor = MaterialTheme.colorScheme.secondary

    Canvas(modifier = Modifier.size(160.dp)) {
        val center = Offset(size.width / 2, size.height / 2)
        val radius = size.width / 2 - 8.dp.toPx()

        // Clock face
        drawCircle(
            color = faceColor,
            radius = radius,
            center = center
        )
        drawCircle(
            color = strokeColor,
            radius = radius,
            center = center,
            style = Stroke(width = 3.dp.toPx())
        )

        // 12 hour ticks
        for (i in 0 until 12) {
            val angle = Math.toRadians((i * 30 - 90).toDouble())
            val tickStart = Offset(
                x = (center.x + (radius - 12.dp.toPx()) * cos(angle)).toFloat(),
                y = (center.y + (radius - 12.dp.toPx()) * sin(angle)).toFloat()
            )
            val tickEnd = Offset(
                x = (center.x + radius * cos(angle)).toFloat(),
                y = (center.y + radius * sin(angle)).toFloat()
            )
            drawLine(
                color = strokeColor,
                start = tickStart,
                end = tickEnd,
                strokeWidth = if (i % 3 == 0) 3.dp.toPx() else 1.5f.dp.toPx()
            )
        }

        // Hour hand
        val hourAngle = Math.toRadians(((hours % 12 + minutes / 60.0) * 30 - 90))
        val hourEnd = Offset(
            x = (center.x + radius * 0.5f * cos(hourAngle)).toFloat(),
            y = (center.y + radius * 0.5f * sin(hourAngle)).toFloat()
        )
        drawLine(
            color = hourHandColor,
            start = center,
            end = hourEnd,
            strokeWidth = 4.dp.toPx()
        )

        // Minute hand
        val minuteAngle = Math.toRadians((minutes * 6 - 90).toDouble())
        val minuteEnd = Offset(
            x = (center.x + radius * 0.75f * cos(minuteAngle)).toFloat(),
            y = (center.y + radius * 0.75f * sin(minuteAngle)).toFloat()
        )
        drawLine(
            color = minuteHandColor,
            start = center,
            end = minuteEnd,
            strokeWidth = 2.5f.dp.toPx()
        )

        // Center pin
        drawCircle(
            color = strokeColor,
            radius = 4.dp.toPx(),
            center = center
        )
    }
}

private fun formatAxisValue(value: Double): String {
    val whole = value.toLong()
    return if (whole.toDouble() == value) whole.toString()
    else String.format(Locale.ROOT, "%.2f", value).trimEnd('0').trimEnd('.')
}

@Composable
fun NumberLineRenderer(
    min: Double,
    max: Double,
    step: Double,
    points: Map<String, Double>
) {
    val strokeColor = MaterialTheme.colorScheme.onSurface
    val primaryColor = MaterialTheme.colorScheme.primary

    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Canvas(modifier = Modifier
            .fillMaxWidth()
            .height(100.dp)
            .padding(horizontal = 24.dp)
        ) {
            val range = (max - min).takeIf { it.isFinite() && it > 0.0 } ?: 1.0
            val lineY = size.height / 2
            val leftX = 16.dp.toPx()
            val rightX = size.width - 16.dp.toPx()
            val usableWidth = rightX - leftX

            // Main line
            drawLine(
                color = strokeColor,
                start = Offset(leftX, lineY),
                end = Offset(rightX, lineY),
                strokeWidth = 2.dp.toPx()
            )

            // Arrow at the end
            drawLine(
                color = strokeColor,
                start = Offset(rightX - 10.dp.toPx(), lineY - 6.dp.toPx()),
                end = Offset(rightX, lineY),
                strokeWidth = 2.dp.toPx()
            )
            drawLine(
                color = strokeColor,
                start = Offset(rightX - 10.dp.toPx(), lineY + 6.dp.toPx()),
                end = Offset(rightX, lineY),
                strokeWidth = 2.dp.toPx()
            )

            // Numeric labels are essential: the old line only showed anonymous ticks.
            val safeStep = step.takeIf { it > 0 && it.isFinite() } ?: 1.0
            val rawSteps = ceil(range / safeStep)
            val stepsCount = rawSteps.toInt().coerceIn(1, 20)
            val stride = ceil((stepsCount + 1) / 7.0).toInt().coerceAtLeast(1)
            val labelSize = 12.sp.toPx()
            val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
                color = strokeColor.toArgb()
                textSize = labelSize
                textAlign = android.graphics.Paint.Align.CENTER
            }
            for (i in 0..stepsCount) {
                val tickVal = if (rawSteps > 20.0) min + range * i / stepsCount
                    else if (i == stepsCount) max else (min + i * safeStep).coerceAtMost(max)
                val fraction = ((tickVal - min) / range).coerceIn(0.0, 1.0)
                val tickX = leftX + (usableWidth * fraction).toFloat()
                drawLine(
                    color = strokeColor,
                    start = Offset(tickX, lineY - 8.dp.toPx()),
                    end = Offset(tickX, lineY + 8.dp.toPx()),
                    strokeWidth = 1.5f.dp.toPx()
                )
                if (i == 0 || i == stepsCount || i % stride == 0)
                    drawContext.canvas.nativeCanvas.drawText(formatAxisValue(tickVal), tickX,
                        lineY + 25.dp.toPx(), paint)
            }

            // Labeled points
            points.forEach { (label, value) ->
                val fraction = (value - min) / range
                val pointX = leftX + (usableWidth * fraction).toFloat()
                drawCircle(
                    color = primaryColor,
                    radius = 5.dp.toPx(),
                    center = Offset(pointX, lineY)
                )
            }
        }

        // Point badges below line
        if (points.isNotEmpty()) {
            Row(
                modifier = Modifier.padding(top = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(16.dp)
            ) {
                points.forEach { (label, value) ->
                    Text(
                        text = "$label = ${formatAxisValue(value)}",
                        style = MaterialTheme.typography.bodySmall,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }
    }
}

@Composable
fun PolygonRenderer(polygon: com.example.data.model.PolygonSpec) {
    val strokeColor = MaterialTheme.colorScheme.onSurface
    val fillColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.2f)

    Box(
        modifier = Modifier
            .size(160.dp)
            .padding(8.dp),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height

            when (polygon.shapeType) {
                "triangle" -> {
                    val path = Path().apply {
                        moveTo(w / 2f, 10f)
                        lineTo(w - 10f, h - 10f)
                        lineTo(10f, h - 10f)
                        close()
                    }
                    drawPath(path, fillColor)
                    drawPath(path, strokeColor, style = Stroke(width = 3.dp.toPx()))
                }
                "trapezoid" -> {
                    val path = Path().apply { moveTo(w * 0.28f, 12f); lineTo(w * 0.72f, 12f); lineTo(w - 10f, h - 12f); lineTo(10f, h - 12f); close() }
                    drawPath(path, fillColor); drawPath(path, strokeColor, style = Stroke(width = 3.dp.toPx()))
                }
                "circle" -> {
                    drawCircle(fillColor, radius = (w / 2f) - 10f, center = Offset(w / 2f, h / 2f))
                    drawCircle(strokeColor, radius = (w / 2f) - 10f, center = Offset(w / 2f, h / 2f), style = Stroke(width = 3.dp.toPx()))
                }
                else -> {
                    // Rectangle or Square
                    val rectSize = Size(w - 20f, h - 20f)
                    drawRect(fillColor, topLeft = Offset(10f, 10f), size = rectSize)
                    drawRect(strokeColor, topLeft = Offset(10f, 10f), size = rectSize, style = Stroke(width = 3.dp.toPx()))
                }
            }
        }

        // Side labels if provided
        polygon.sideLabels["top"]?.let {
            Text(
                text = it,
                modifier = Modifier.align(Alignment.TopCenter),
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold
            )
        }
        polygon.sideLabels["left"]?.let {
            Text(
                text = it,
                modifier = Modifier.align(Alignment.CenterStart),
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold
            )
        }
    }
}

@Composable
fun GridRenderer(
    rows: Int,
    cols: Int,
    filledCells: List<List<Int>>
) {
    val actualRows = rows.coerceIn(2, 8)
    val actualCols = cols.coerceIn(2, 8)
    val filledSet = filledCells.mapNotNull {
        if (it.size >= 2) Pair(it[0], it[1]) else null
    }.toSet()

    Column(
        modifier = Modifier
            .border(2.dp, MaterialTheme.colorScheme.onSurface, RoundedCornerShape(4.dp))
            .padding(2.dp),
        verticalArrangement = Arrangement.spacedBy(2.dp)
    ) {
        for (r in 0 until actualRows) {
            Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                for (c in 0 until actualCols) {
                    val isFilled = filledSet.contains(Pair(r, c))
                    Box(
                        modifier = Modifier
                            .size(28.dp)
                            .background(
                                if (isFilled) MaterialTheme.colorScheme.primary
                                else MaterialTheme.colorScheme.surface
                            )
                            .border(1.dp, MaterialTheme.colorScheme.outlineVariant)
                    )
                }
            }
        }
    }
}

@Composable
fun BarChartRenderer(
    categories: List<String>,
    values: List<Float>,
    yMax: Float
) {
    val barColor = MaterialTheme.colorScheme.primary
    val maxVal = if (yMax > 0) yMax else (values.maxOrNull() ?: 10f)

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(140.dp)
            .padding(horizontal = 16.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
        verticalAlignment = Alignment.Bottom
    ) {
        categories.zip(values).forEach { (cat, v) ->
            val fraction = (v / maxVal).coerceIn(0.05f, 1f)
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Bottom,
                modifier = Modifier.weight(1f)
            ) {
                Text(
                    text = v.toInt().toString(),
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(2.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth(0.6f)
                        .fillMaxHeight(fraction)
                        .background(barColor, RoundedCornerShape(topStart = 4.dp, topEnd = 4.dp))
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = cat,
                    style = MaterialTheme.typography.labelSmall,
                    maxLines = 1,
                    fontSize = 10.sp
                )
            }
        }
    }
}

@Composable
fun TableRenderer(
    headers: List<String>,
    rows: List<List<String>>
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(4.dp))
    ) {
        if (headers.isNotEmpty()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(MaterialTheme.colorScheme.primaryContainer)
                    .padding(8.dp),
                horizontalArrangement = Arrangement.SpaceAround
            ) {
                headers.forEach { h ->
                    Text(
                        text = h,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
        rows.forEachIndexed { idx, row ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(if (idx % 2 == 0) MaterialTheme.colorScheme.surface else MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.3f))
                    .padding(8.dp),
                horizontalArrangement = Arrangement.SpaceAround
            ) {
                row.forEach { cell ->
                    Text(
                        text = cell,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }
}


@Composable
fun CubeNetRenderer(faceLabels: List<String>) {
    val labels = (faceLabels + List(6) { (it + 1).toString() }).take(6)
    val cells = listOf(0 to 1, 1 to 0, 1 to 1, 1 to 2, 1 to 3, 2 to 1)
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        for (r in 0..2) {
            Row {
                for (c in 0..3) {
                    val i = cells.indexOf(r to c)
                    Box(
                        modifier = Modifier.size(42.dp).then(if (i >= 0) Modifier.border(1.dp, MaterialTheme.colorScheme.onSurface).background(MaterialTheme.colorScheme.surface) else Modifier),
                        contentAlignment = Alignment.Center
                    ) { if (i >= 0) Text(labels[i], fontWeight = FontWeight.Bold) }
                }
            }
        }
    }
}
