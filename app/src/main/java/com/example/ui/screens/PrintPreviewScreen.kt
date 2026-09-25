package com.example.ui.screens

import android.content.Context
import android.content.Intent
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.GeneratedTest
import com.example.data.model.Question
import com.example.data.model.QuestionType
import com.example.data.model.VisualSpec
import com.example.ui.components.VisualSpecRenderer
import com.example.ui.viewmodel.MatKonkursViewModel
import com.example.ui.viewmodel.PrintMode
import com.example.ui.viewmodel.Screen
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.cos
import kotlin.math.sin

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PrintPreviewScreen(
    test: GeneratedTest,
    initialMode: PrintMode,
    allowSolutions: Boolean,
    viewModel: MatKonkursViewModel,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val uiState by viewModel.uiState.collectAsState()
    val safeInitial = if (!allowSolutions && initialMode == PrintMode.WITH_SOLUTIONS) {
        PrintMode.WITHOUT_ANSWERS
    } else {
        initialMode
    }
    var currentPrintMode by remember(test.testId, allowSolutions) {
        mutableStateOf(safeInitial)
    }

    val availableModes = remember(allowSolutions) {
        if (allowSolutions) PrintMode.entries
        else PrintMode.entries.filterNot { it == PrintMode.WITH_SOLUTIONS }
    }
    val todayStr = SimpleDateFormat("dd.MM.yyyy", Locale("pl", "PL")).format(Date())

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        "Arkusz PDF / druk",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                },
                navigationIcon = {
                    IconButton(onClick = { viewModel.navigateTo(Screen.Home) }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Wróć")
                    }
                },
                actions = {
                    IconButton(
                        onClick = { shareTestAsText(context, test, currentPrintMode) }
                    ) {
                        Icon(Icons.Default.Share, contentDescription = "Udostępnij")
                    }
                    Button(
                        onClick = {
                            launchAndroidPrint(
                                context = context,
                                test = test,
                                studentName = uiState.studentName,
                                mode = currentPrintMode,
                                dateStr = todayStr
                            )
                        },
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                        modifier = Modifier.padding(end = 4.dp)
                    ) {
                        Icon(Icons.Default.Print, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Drukuj / PDF", fontSize = 13.sp)
                    }
                }
            )
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 16.dp),
            contentPadding = PaddingValues(top = 16.dp, bottom = 48.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            item {
                Surface(
                    color = MaterialTheme.colorScheme.primaryContainer,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            Icons.Default.Info,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Text(
                            text = if (allowSolutions) {
                                "Możesz wydrukować arkusz, kartę odpowiedzi albo wersję z rozwiązaniami."
                            } else {
                                "Podczas aktywnego testu rozwiązania są zablokowane. Możesz wydrukować arkusz lub pustą kartę odpowiedzi."
                            },
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                }
            }

            item {
                Text(
                    "Wariant wydruku",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(6.dp))
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(availableModes) { mode ->
                        FilterChip(
                            selected = currentPrintMode == mode,
                            onClick = { currentPrintMode = mode },
                            label = { Text(mode.label, fontSize = 13.sp) }
                        )
                    }
                }
            }

            item {
                Button(
                    onClick = {
                        launchAndroidPrint(
                            context,
                            test,
                            uiState.studentName,
                            currentPrintMode,
                            todayStr
                        )
                    },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Icon(Icons.Default.Download, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("ZAPISZ JAKO PDF / DRUKUJ", fontWeight = FontWeight.Bold)
                }
            }

            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Column(modifier = Modifier.padding(20.dp)) {
                        Text(
                            test.title.uppercase(),
                            color = Color.Black,
                            fontWeight = FontWeight.Bold,
                            style = MaterialTheme.typography.titleMedium
                        )
                        Text(
                            "Konkurs: ${test.contestName} • Klasa ${test.grade} • Data: $todayStr",
                            color = Color.DarkGray,
                            style = MaterialTheme.typography.bodySmall
                        )
                        Text(
                            "Uczeń: ${uiState.studentName.ifBlank { "...................." }}",
                            color = Color.Black,
                            style = MaterialTheme.typography.bodySmall
                        )
                        HorizontalDivider(
                            modifier = Modifier.padding(vertical = 12.dp),
                            color = Color.Black
                        )

                        if (currentPrintMode == PrintMode.WITH_ANSWER_KEY) {
                            Text(
                                "KARTA ODPOWIEDZI UCZNIA",
                                color = Color.Black,
                                fontWeight = FontWeight.Bold
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                            test.questions.forEach { q ->
                                Text(
                                    answerSheetLine(q),
                                    color = Color.DarkGray,
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }
                            HorizontalDivider(modifier = Modifier.padding(vertical = 12.dp))
                        }

                        test.questions.forEach { q ->
                            Text(
                                "Zadanie ${q.number}. (${q.points} pkt) ${q.prompt}",
                                color = Color.Black,
                                style = MaterialTheme.typography.bodyMedium
                            )

                            q.visual?.let {
                                Spacer(modifier = Modifier.height(6.dp))
                                VisualSpecRenderer(visual = it)
                            }

                            q.statements.forEach { statement ->
                                Text(
                                    "${statement.id}) ${statement.text}    [T] [N]",
                                    color = Color.Black,
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }

                            q.options.forEach { option ->
                                Text(
                                    "${option.id}) ${option.text}",
                                    color = Color.Black,
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }

                            if (q.options.isEmpty() && q.statements.isEmpty()) {
                                Text(
                                    if (q.type == QuestionType.OPEN_REASONING.typeId)
                                        "Rozwiązanie: __________________________________________________________"
                                    else
                                        "Odpowiedź: ______________________________",
                                    color = Color.DarkGray,
                                    style = MaterialTheme.typography.bodySmall
                                )
                            }

                            if (currentPrintMode == PrintMode.WITH_SOLUTIONS && allowSolutions) {
                                Spacer(modifier = Modifier.height(6.dp))
                                Surface(color = Color(0xFFF1F5F9), shape = RoundedCornerShape(4.dp)) {
                                    Column(modifier = Modifier.fillMaxWidth().padding(8.dp)) {
                                        Text(
                                            "Prawidłowa odpowiedź: ${q.correctAnswer}",
                                            color = Color(0xFF166534),
                                            fontWeight = FontWeight.Bold,
                                            style = MaterialTheme.typography.labelSmall
                                        )
                                        Text(
                                            "Rozwiązanie: ${q.fullSolution}",
                                            color = Color.Black,
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                }
                            }

                            HorizontalDivider(
                                modifier = Modifier.padding(vertical = 10.dp),
                                color = Color.LightGray
                            )
                        }

                        Text(
                            "MatKonkurs – niezależne narzędzie treningowe",
                            color = Color.Gray,
                            style = MaterialTheme.typography.labelSmall
                        )
                    }
                }
            }
        }
    }
}

fun shareTestAsText(context: Context, test: GeneratedTest, mode: PrintMode) {
    val sb = StringBuilder()
    sb.appendLine(test.title.uppercase())
    sb.appendLine("Konkurs: ${test.contestName} • Klasa ${test.grade}")
    sb.appendLine("Czas: ${test.durationMinutes} min • Maksimum: ${test.maxPoints} pkt")
    sb.appendLine("----------------------------------------")

    test.questions.forEach { q ->
        sb.appendLine()
        sb.appendLine("Zadanie ${q.number}. (${q.points} pkt)")
        sb.appendLine(q.prompt)
        q.statements.forEach { sb.appendLine("  ${it.id}) ${it.text} [T/N]") }
        q.options.forEach { sb.appendLine("  ${it.id}) ${it.text}") }
        if (mode == PrintMode.WITH_SOLUTIONS) {
            sb.appendLine("Odpowiedź: ${q.correctAnswer}")
            sb.appendLine("Rozwiązanie: ${q.fullSolution}")
        }
    }

    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_SUBJECT, test.title)
        putExtra(Intent.EXTRA_TEXT, sb.toString())
    }
    context.startActivity(Intent.createChooser(intent, "Udostępnij arkusz konkursowy"))
}

fun launchAndroidPrint(
    context: Context,
    test: GeneratedTest,
    studentName: String,
    mode: PrintMode,
    dateStr: String
) {
    val printManager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return
    val html = buildPrintableHtml(test, studentName, mode, dateStr)

    val webView = WebView(context)
    webView.webViewClient = object : WebViewClient() {
        override fun onPageFinished(view: WebView?, url: String?) {
            val printAdapter = webView.createPrintDocumentAdapter("MatKonkurs-${test.contestId}")
            printManager.print(
                "MatKonkurs Arkusz",
                printAdapter,
                PrintAttributes.Builder().build()
            )
        }
    }
    webView.loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
}

private fun buildPrintableHtml(
    test: GeneratedTest,
    studentName: String,
    mode: PrintMode,
    dateStr: String
): String {
    val out = StringBuilder()
    out.append(
        """
        <!DOCTYPE html>
        <html>
        <head>
        <meta charset="utf-8">
        <style>
          @page { size: A4; margin: 14mm; }
          body { font-family: Arial, sans-serif; color:#000; line-height:1.4; font-size:13px; }
          .header { border-bottom:2px solid #000; padding-bottom:8px; margin-bottom:16px; }
          .q { page-break-inside:avoid; border-bottom:1px dotted #bbb; padding:8px 0 12px; }
          .answers { margin:6px 0; }
          .answer-card { border:1px solid #000; padding:8px; margin-bottom:16px; }
          .solution { background:#f3f4f6; border-left:3px solid #333; padding:8px; margin-top:8px; }
          .write-line { margin-top:10px; border-bottom:1px solid #777; height:20px; }
          .footer { margin-top:20px; font-size:10px; color:#666; text-align:center; }
        </style>
        </head>
        <body>
        """.trimIndent()
    )

    out.append("<div class='header'>")
    out.append("<h2>${escapeHtml(test.title)}</h2>")
    out.append("<div>Konkurs: ${escapeHtml(test.contestName)} • Klasa ${test.grade} • Czas: ${test.durationMinutes ?: 0} min</div>")
    out.append("<div><strong>Uczeń:</strong> ${escapeHtml(studentName.ifBlank { "...................." })} &nbsp; <strong>Data:</strong> ${escapeHtml(dateStr)}</div>")
    out.append("</div>")

    if (mode == PrintMode.WITH_ANSWER_KEY) {
        out.append("<div class='answer-card'><strong>KARTA ODPOWIEDZI UCZNIA</strong><br>")
        test.questions.forEach { q ->
            out.append(escapeHtml(answerSheetLine(q)))
            out.append("<br>")
        }
        out.append("</div>")
    }

    test.questions.forEach { q ->
        out.append("<div class='q'>")
        out.append("<div><strong>Zadanie ${q.number}.</strong> (${q.points} pkt) ${escapeHtml(q.prompt)}</div>")

        q.visual?.let { visual ->
            out.append(visualToHtml(visual))
        }

        if (q.statements.isNotEmpty()) {
            out.append("<div class='answers'>")
            q.statements.forEach {
                out.append("<div><strong>${escapeHtml(it.id)})</strong> ${escapeHtml(it.text)} &nbsp; [T] [N]</div>")
            }
            out.append("</div>")
        }

        if (q.options.isNotEmpty()) {
            out.append("<div class='answers'>")
            q.options.forEach {
                out.append("<div><strong>${escapeHtml(it.id)})</strong> ${escapeHtml(it.text)}</div>")
            }
            out.append("</div>")
        }

        if (q.options.isEmpty() && q.statements.isEmpty()) {
            val lines = if (q.type == QuestionType.OPEN_REASONING.typeId) 5 else 1
            repeat(lines) { out.append("<div class='write-line'></div>") }
        }

        if (mode == PrintMode.WITH_SOLUTIONS) {
            out.append("<div class='solution'><strong>Odpowiedź: ${escapeHtml(q.correctAnswer)}</strong><br>")
            out.append("${escapeHtml(q.fullSolution)}</div>")
        }
        out.append("</div>")
    }

    out.append("<div class='footer'>MatKonkurs – niezależne narzędzie treningowe</div>")
    out.append("</body></html>")
    return out.toString()
}

private fun visualToHtml(visual: VisualSpec): String {
    val title = visual.title?.takeIf { it.isNotBlank() }
        ?.let { "<div style='font-weight:bold;margin:6px 0'>${escapeHtml(it)}</div>" }
        .orEmpty()

    val body = when (visual.type) {
        "grid" -> visual.grid?.let { grid ->
            val filled = grid.filledCells.mapNotNull {
                if (it.size >= 2) it[0] to it[1] else null
            }.toSet()
            buildString {
                append("<table style='border-collapse:collapse;margin:8px auto'>")
                for (r in 0 until grid.rows.coerceIn(1, 12)) {
                    append("<tr>")
                    for (col in 0 until grid.cols.coerceIn(1, 12)) {
                        val bg = if ((r to col) in filled) "#222" else "#fff"
                        append("<td style='width:24px;height:24px;border:1px solid #000;background:$bg'></td>")
                    }
                    append("</tr>")
                }
                append("</table>")
            }
        }.orEmpty()

        "table" -> visual.table?.let { table ->
            buildString {
                append("<table style='border-collapse:collapse;margin:8px auto'>")
                if (table.headers.isNotEmpty()) {
                    append("<tr>")
                    table.headers.forEach {
                        append("<th style='border:1px solid #000;padding:5px'>${escapeHtml(it)}</th>")
                    }
                    append("</tr>")
                }
                table.rows.forEach { row ->
                    append("<tr>")
                    row.forEach {
                        append("<td style='border:1px solid #000;padding:5px'>${escapeHtml(it)}</td>")
                    }
                    append("</tr>")
                }
                append("</table>")
            }
        }.orEmpty()

        "clock" -> visual.clock?.let { clock ->
            val cx = 70.0
            val cy = 70.0
            val radius = 58.0
            val hourAngle = Math.toRadians(((clock.hours % 12 + clock.minutes / 60.0) * 30.0) - 90.0)
            val minuteAngle = Math.toRadians((clock.minutes * 6.0) - 90.0)
            val hx = cx + 31.0 * cos(hourAngle)
            val hy = cy + 31.0 * sin(hourAngle)
            val mx = cx + 47.0 * cos(minuteAngle)
            val my = cy + 47.0 * sin(minuteAngle)
            buildString {
                append("<svg width='140' height='140' viewBox='0 0 140 140' style='display:block;margin:8px auto'>")
                append("<circle cx='70' cy='70' r='58' fill='white' stroke='black' stroke-width='2'/>")
                for (i in 0 until 12) {
                    val a = Math.toRadians(i * 30.0 - 90.0)
                    val x1 = cx + 50.0 * cos(a)
                    val y1 = cy + 50.0 * sin(a)
                    val x2 = cx + radius * cos(a)
                    val y2 = cy + radius * sin(a)
                    append("<line x1='$x1' y1='$y1' x2='$x2' y2='$y2' stroke='black'/>")
                }
                append("<line x1='70' y1='70' x2='$hx' y2='$hy' stroke='black' stroke-width='4'/>")
                append("<line x1='70' y1='70' x2='$mx' y2='$my' stroke='black' stroke-width='2'/>")
                append("<circle cx='70' cy='70' r='3' fill='black'/></svg>")
            }
        }.orEmpty()

        "number_line" -> visual.numberLine?.let { line ->
            val span = (line.max - line.min).takeIf { it > 0 } ?: 1.0
            buildString {
                append("<svg width='100%' height='80' viewBox='0 0 500 80' style='margin:8px 0'>")
                append("<line x1='25' y1='40' x2='475' y2='40' stroke='black' stroke-width='2'/>")
                line.labeledPoints.forEach { (label, value) ->
                    val x = 25.0 + ((value - line.min) / span).coerceIn(0.0, 1.0) * 450.0
                    append("<circle cx='$x' cy='40' r='4' fill='black'/>")
                    append("<text x='$x' y='65' text-anchor='middle' font-size='12'>${escapeHtml(label)}=$value</text>")
                }
                append("<text x='25' y='20' font-size='11'>${line.min}</text>")
                append("<text x='450' y='20' font-size='11'>${line.max}</text>")
                append("</svg>")
            }
        }.orEmpty()

        "polygon" -> visual.polygon?.let { polygon ->
            val shape = when (polygon.shapeType) {
                "circle" -> "<circle cx='80' cy='65' r='48' fill='white' stroke='black' stroke-width='2'/>"
                "triangle" -> "<polygon points='80,10 145,115 15,115' fill='white' stroke='black' stroke-width='2'/>"
                else -> "<rect x='20' y='18' width='120' height='94' fill='white' stroke='black' stroke-width='2'/>"
            }
            "<svg width='160' height='130' viewBox='0 0 160 130' style='display:block;margin:8px auto'>$shape</svg>"
        }.orEmpty()

        "bar_chart" -> visual.barChart?.let { chart ->
            val max = (chart.yMax.takeIf { it > 0 } ?: chart.values.maxOrNull() ?: 1f)
            buildString {
                append("<div style='display:flex;align-items:flex-end;gap:12px;height:150px;margin:10px 20px;border-bottom:1px solid #000'>")
                chart.categories.zip(chart.values).forEach { (category, value) ->
                    val height = ((value / max).coerceIn(0f, 1f) * 110f).toInt().coerceAtLeast(2)
                    append("<div style='text-align:center;flex:1'><div style='font-size:10px'>$value</div>")
                    append("<div style='height:${height}px;background:#555;margin:2px auto;width:65%'></div>")
                    append("<div style='font-size:10px'>${escapeHtml(category)}</div></div>")
                }
                append("</div>")
            }
        }.orEmpty()

        "matchsticks" -> visual.matchsticks?.let {
            "<div style='font-size:22px;font-weight:bold;text-align:center;margin:12px'>${escapeHtml(it.equationText)}</div>"
        }.orEmpty()

        "cube_net" -> visual.cubeNet?.let { net ->
            "<div style='text-align:center;margin:8px'>Siatka sześcianu: ${
                escapeHtml(net.faceLabels.joinToString(" | "))
            }</div>"
        }.orEmpty()

        else -> ""
    }

    return if (body.isBlank() && title.isBlank()) "" else "<div class='visual'>$title$body</div>"
}

private fun answerSheetLine(question: Question): String = when (question.type) {
    QuestionType.TRUE_FALSE_STATEMENTS.typeId ->
        "Zad. ${question.number}: a [T][N]  b [T][N]  c [T][N]"

    QuestionType.SINGLE_CHOICE.typeId,
    QuestionType.MULTIPLE_CHOICE.typeId ->
        "Zad. ${question.number}: " + question.options.joinToString(" ") { "[${it.id}]" }

    QuestionType.OPEN_REASONING.typeId ->
        "Zad. ${question.number}: rozwiązanie na arkuszu"

    else ->
        "Zad. ${question.number}: __________________"
}

private fun escapeHtml(value: String): String =
    value.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\"", "&quot;")
        .replace("'", "&#39;")
