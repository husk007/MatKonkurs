package com.example.ui.screens

import android.content.Context
import android.content.Intent
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.GeneratedTest
import com.example.data.model.MathNotation
import com.example.data.model.Question
import com.example.ui.components.MathText
import com.example.ui.components.VisualSpecRenderer
import com.example.ui.components.visualToPrintHtml
import com.example.ui.viewmodel.MatKonkursViewModel
import com.example.ui.viewmodel.PrintMode
import com.example.ui.viewmodel.Screen
import com.example.ui.viewmodel.securePrintMode
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PrintPreviewScreen(
    test: GeneratedTest,
    initialMode: PrintMode,
    allowSolutions: Boolean,
    viewModel: MatKonkursViewModel,
    autoPrint: Boolean = false,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    var currentPrintMode by remember(initialMode, allowSolutions) {
        mutableStateOf(securePrintMode(initialMode, allowSolutions))
    }
    val effectivePrintMode = securePrintMode(currentPrintMode, allowSolutions)
    val uiState by viewModel.uiState.collectAsState()

    val todayStr = SimpleDateFormat("dd.MM.yyyy", Locale("pl", "PL")).format(Date())

    // Print-only generation should open the Android PDF/print chooser immediately,
    // without making the user open a test or tap a second download button.
    var autoPrintLaunched by rememberSaveable(test.testId) { mutableStateOf(false) }
    LaunchedEffect(test.testId, autoPrint) {
        if (autoPrint && !autoPrintLaunched) {
            autoPrintLaunched = true
            launchAndroidPrint(context, test, uiState.studentName, PrintMode.WITHOUT_ANSWERS, todayStr, allowSolutions)
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Pobierz arkusz PDF", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) },
                navigationIcon = {
                    IconButton(onClick = { viewModel.navigateTo(Screen.Home) }) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Wróć")
                    }
                },
                actions = {
                    IconButton(
                        onClick = {
                            shareTestAsText(context, test, currentPrintMode, allowSolutions)
                        }
                    ) {
                        Icon(Icons.Default.Share, contentDescription = "Udostępnij")
                    }
                    Button(
                        onClick = {
                            launchAndroidPrint(context, test, uiState.studentName, currentPrintMode, todayStr, allowSolutions)
                        },
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                        modifier = Modifier.padding(end = 4.dp)
                    ) {
                        Icon(Icons.Default.Print, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Drukuj / PDF", fontSize = 13.sp, maxLines = 1)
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
            // PDF Download Instructions Banner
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
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(24.dp)
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column {
                            Text(
                                text = "Jak pobrać plik PDF na telefonie:",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.onPrimaryContainer
                            )
                            Text(
                                text = "Kliknij niebieski przycisk „Drukuj / PDF” powyżej, a w oknie systemowym jako drukarkę wybierz „Zapisz jako PDF” i kliknij ikonę pobierania.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.9f)
                            )
                        }
                    }
                }
            }

            // Mode Selector
            item {
                Column {
                    Text(
                        text = "Wybierz wariant arkusza do druku:",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        items(PrintMode.entries.filter { allowSolutions || it != PrintMode.WITH_SOLUTIONS }) { mode ->
                            val isSel = effectivePrintMode == mode
                            FilterChip(
                                selected = isSel,
                                onClick = { currentPrintMode = securePrintMode(mode, allowSolutions) },
                                label = { Text(mode.label, fontSize = 13.sp) }
                            )
                        }
                    }
                }
            }

            // Direct Big Action Button
            item {
                Button(
                    onClick = {
                        launchAndroidPrint(context, test, uiState.studentName, currentPrintMode, todayStr, allowSolutions)
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 10.dp)
                ) {
                    Icon(Icons.Default.Download, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("POBIERZ ARKUSZ PDF / DRUKUJ", fontWeight = FontWeight.Bold, fontSize = 14.sp, maxLines = 1)
                }
            }

            // Simulated A4 Monochrome Page Container
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(8.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    border = androidx.compose.foundation.BorderStroke(1.dp, Color.LightGray)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(20.dp)
                    ) {
                        // Print Header
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = test.title.uppercase(),
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.Black
                                )
                                Text(
                                    text = "Konkurs: ${test.contestName} • Klasa ${test.grade}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color.DarkGray
                                )
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = "Uczeń: ${uiState.studentName.ifBlank { "..................." }}",
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.Black
                                )
                                Text(
                                    text = "Data: $todayStr",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color.DarkGray
                                )
                            }
                        }

                        HorizontalDivider(
                            modifier = Modifier.padding(vertical = 12.dp),
                            color = Color.Black,
                            thickness = 1.5.dp
                        )

                        // Bubble grid if answer key requested
                        if (effectivePrintMode == PrintMode.WITH_ANSWER_KEY) {
                            Surface(
                                color = Color(0xFFF8FAFC),
                                shape = RoundedCornerShape(6.dp),
                                border = androidx.compose.foundation.BorderStroke(1.dp, Color.Black),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(bottom = 16.dp)
                            ) {
                                Column(modifier = Modifier.padding(10.dp)) {
                                    Text(
                                        text = "KARTA ODPOWIEDZI UCZNIA:",
                                        fontWeight = FontWeight.Bold,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = Color.Black
                                    )
                                    Spacer(modifier = Modifier.height(6.dp))
                                    Text(
                                        text = test.questions.joinToString("   ") { q ->
                                            when (q.type) {
                                                "true_false_statements" -> "Zad. ${q.number}: a) [P/F] b) [P/F] c) [P/F]"
                                                "numeric", "short_text", "open_reasoning" -> "Zad. ${q.number}: ..............."
                                                else -> "Zad. ${q.number}: [A] [B] [C] [D] [E]"
                                            }
                                        },
                                        style = MaterialTheme.typography.bodySmall,
                                        color = Color.DarkGray,
                                        lineHeight = 22.sp
                                    )
                                }
                            }
                        }

                        // Questions list
                        test.questions.forEach { q ->
                            Column(modifier = Modifier.padding(vertical = 8.dp)) {
                                Row(verticalAlignment = Alignment.Top) {
                                    Text(
                                        text = "${q.number}.",
                                        fontWeight = FontWeight.Bold,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = Color.Black,
                                        modifier = Modifier.width(28.dp)
                                    )
                                    Column(modifier = Modifier.weight(1f)) {
                                        MathText(
                                            text = "(${q.points} pkt) ${q.prompt}",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = Color.Black,
                                            lineHeight = 20.sp
                                        )

                                        q.visual?.let {
                                            Spacer(modifier = Modifier.height(6.dp))
                                            VisualSpecRenderer(visual = it)
                                        }

                                        if (q.options.isNotEmpty()) {
                                            Spacer(modifier = Modifier.height(6.dp))
                                            Row(
                                                modifier = Modifier.fillMaxWidth(),
                                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                                            ) {
                                                q.options.forEach { opt ->
                                                    MathText(
                                                        text = "${opt.id}) ${opt.text}",
                                                        style = MaterialTheme.typography.bodySmall,
                                                        color = Color.Black
                                                    )
                                                }
                                            }
                                        }

                                        if (q.statements.isNotEmpty()) {
                                            Spacer(modifier = Modifier.height(6.dp))
                                            q.statements.forEach { statement ->
                                                MathText(
                                                    text = "${statement.id}) ${statement.text}   [P] [F]",
                                                    style = MaterialTheme.typography.bodySmall,
                                                    color = Color.Black
                                                )
                                            }
                                        }

                                        if (effectivePrintMode == PrintMode.WITH_SOLUTIONS) {
                                            Spacer(modifier = Modifier.height(6.dp))
                                            Surface(
                                                color = Color(0xFFF1F5F9),
                                                shape = RoundedCornerShape(4.dp),
                                                modifier = Modifier.fillMaxWidth()
                                            ) {
                                                Column(modifier = Modifier.padding(6.dp)) {
                                                    Text(
                                                        text = "Prawidłowa odpowiedź: ${printableAnswer(q)}",
                                                        fontWeight = FontWeight.Bold,
                                                        style = MaterialTheme.typography.labelSmall,
                                                        color = Color(0xFF16A34A)
                                                    )
                                                    MathText(
                                                        text = "Rozwiązanie: ${q.fullSolution}",
                                                        style = MaterialTheme.typography.bodySmall,
                                                        color = Color.Black
                                                    )
                                                }
                                            }
                                        }
                                    }
                                }
                                HorizontalDivider(
                                    modifier = Modifier.padding(top = 10.dp),
                                    color = Color.LightGray,
                                    thickness = 0.5.dp
                                )
                            }
                        }

                        // Footer
                        Spacer(modifier = Modifier.height(16.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "MatKonkurs – Niezależne narzędzie treningowe",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color.Gray
                            )
                            Text(
                                text = "Strona 1 z 1",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color.Gray
                            )
                        }
                    }
                }
            }
        }
    }
}

private fun printableAnswer(q: Question): String = formatExplicitAnswer(q, q.correctAnswer)

fun shareTestAsText(context: Context, test: GeneratedTest, requestedMode: PrintMode, allowSolutions: Boolean) {
    val mode = securePrintMode(requestedMode, allowSolutions)
    val sb = StringBuilder()
    sb.appendLine("${test.title.uppercase()}")
    sb.appendLine("Konkurs: ${test.contestName} • Klasa ${test.grade}")
    sb.appendLine("Czas: ${test.durationMinutes} min • Punkty: ${test.maxPoints}")
    sb.appendLine("----------------------------------------")
    test.questions.forEach { q ->
        sb.appendLine("\nZadanie ${q.number}. (${q.points} pkt)")
        sb.appendLine(MathNotation.display(q.prompt))
        q.statements.forEach { stmt -> sb.appendLine("  ${stmt.id}) ${MathNotation.display(stmt.text)}   [P] [F]") }
        q.options.forEach { opt ->
            sb.appendLine("  ${opt.id}) ${MathNotation.display(opt.text)}")
        }
        if (mode == PrintMode.WITH_SOLUTIONS) {
            sb.appendLine(">> Odpowiedź: ${printableAnswer(q)}")
            sb.appendLine(">> Rozwiązanie: ${MathNotation.display(q.fullSolution)}")
        }
    }
    sb.appendLine("\n----------------------------------------")
    sb.appendLine("Wygenerowano w aplikacji MatKonkurs")

    val intent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_SUBJECT, test.title)
        putExtra(Intent.EXTRA_TEXT, sb.toString())
    }
    context.startActivity(Intent.createChooser(intent, "Udostępnij arkusz konkursowy"))
}

internal fun escapeHtmlForPrint(value: String): String = value
    .replace("&", "&amp;")
    .replace("<", "&lt;")
    .replace(">", "&gt;")
    .replace("\"", "&quot;")
    .replace("'", "&#39;")

/** HTML-escape after TeX normalization; only our static <sup>/<sub> tags are added. */
internal fun mathForPrint(raw: String): String =
    escapeHtmlForPrint(MathNotation.display(raw))
        .replace(Regex("""\^\{([^{}]+)\}"""), "<sup>$1</sup>")
        .replace(Regex("""\^([0-9]+)"""), "<sup>$1</sup>")
        .replace(Regex("""_\{([^{}]+)\}"""), "<sub>$1</sub>")
        .replace(Regex("""_([0-9]+)"""), "<sub>$1</sub>")

private const val PRINT_CSS = """
  @page {
    size: A4;
    margin: 14mm;
  }
  body {
    font-family: Arial, sans-serif;
    color: #000;
    line-height: 1.4;
    font-size: 13px;
  }
  .header {
    border-bottom: 2px solid #000;
    padding-bottom: 8px;
    margin-bottom: 16px;
    display: flex;
    justify-content: space-between;
  }
  .q-block {
    margin-bottom: 12px;
    page-break-inside: avoid;
    border-bottom: 1px dotted #ccc;
    padding-bottom: 8px;
  }
  .q-num {
    font-weight: bold;
  }
  .options {
    margin-top: 6px;
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
  .sol-box {
    margin-top: 6px;
    background: #f4f4f4;
    padding: 6px;
    border-left: 3px solid #333;
    font-size: 11px;
  }
  .bubble-grid {
    border: 1px solid #000;
    padding: 8px;
    margin-bottom: 16px;
    font-size: 11px;
  }
  .footer {
    margin-top: 20px;
    font-size: 10px;
    color: #666;
    text-align: center;
  }
  .sheet + .sheet {
    page-break-before: always;
  }
"""

/** One test's header + questions, as a self-contained `<section class="sheet">` block. */
private fun testSectionHtml(test: GeneratedTest, mode: PrintMode, headerRight: String): String {
    val safeTitle = escapeHtmlForPrint(test.title)
    val safeContestName = escapeHtmlForPrint(test.contestName)
    val htmlBuilder = StringBuilder()
    htmlBuilder.append("<section class=\"sheet\"><div class=\"header\">")
    htmlBuilder.append("<div><h2 style=\"margin: 0 0 4px 0;\">$safeTitle</h2>")
    htmlBuilder.append("<div>Konkurs: $safeContestName \u2022 Klasa ${test.grade} \u2022 Czas: ${test.durationMinutes} min</div></div>")
    htmlBuilder.append("<div style=\"text-align: right;\">$headerRight</div></div>")

    if (mode == PrintMode.WITH_ANSWER_KEY) {
        htmlBuilder.append("<div class='bubble-grid'><strong>KARTA ODPOWIEDZI UCZNIA:</strong><br>")
        test.questions.forEach { q ->
            htmlBuilder.append(escapeHtmlForPrint(when (q.type) {
                "true_false_statements" -> "Zad. ${q.number}: a) [P/F] b) [P/F] c) [P/F]"
                "numeric", "short_text", "open_reasoning" -> "Zad. ${q.number}: ................"
                else -> "Zad. ${q.number}: [A] [B] [C] [D] [E]"
            }) + " &nbsp;&nbsp;&nbsp; ")
        }
        htmlBuilder.append("</div>")
    }

    test.questions.forEach { q ->
        val safePrompt = mathForPrint(q.prompt)
        val safeCorrectAnswer = mathForPrint(printableAnswer(q))
        val safeSolution = mathForPrint(q.fullSolution)
        htmlBuilder.append("<div class='q-block'>")
        htmlBuilder.append("<div><span class='q-num'>Zadanie ${q.number}.</span> (${q.points} pkt) $safePrompt</div>")
        htmlBuilder.append(visualToPrintHtml(q.visual))
        if (q.options.isNotEmpty()) {
            htmlBuilder.append("<div class='options'>")
            q.options.forEach { opt ->
                htmlBuilder.append("<span><strong>${escapeHtmlForPrint(opt.id)})</strong> ${mathForPrint(opt.text)}</span>")
            }
            htmlBuilder.append("</div>")
        } else if (q.statements.isNotEmpty()) {
            htmlBuilder.append("<div class='tf-statements'>")
            q.statements.forEach { stmt ->
                htmlBuilder.append("<div style='margin:5px 0'><strong>${escapeHtmlForPrint(stmt.id)})</strong> ${mathForPrint(stmt.text)} &nbsp; [P] [F]</div>")
            }
            htmlBuilder.append("</div>")
        } else {
            htmlBuilder.append("<div style='margin-top: 8px;'>Odpowiedź: ................................................................</div>")
        }

        if (mode == PrintMode.WITH_SOLUTIONS) {
            htmlBuilder.append("<div class='sol-box'>")
            htmlBuilder.append("<strong>Prawidłowa odpowiedź: $safeCorrectAnswer</strong><br>")
            htmlBuilder.append("Rozwiązanie: $safeSolution")
            htmlBuilder.append("</div>")
        }
        htmlBuilder.append("</div>")
    }
    htmlBuilder.append("</section>")
    return htmlBuilder.toString()
}

private fun printDocumentHtml(title: String, bodySections: String): String = """
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${escapeHtmlForPrint(title)}</title>
<style>$PRINT_CSS</style>
</head>
<body>
$bodySections
<div class="footer">MatKonkurs – Niezależne narzędzie treningowe do konkursów matematycznych</div>
</body>
</html>
""".trimIndent()

private fun printViaWebView(context: Context, printJobTitle: String, html: String) {
    val printManager = context.getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return
    val webView = WebView(context)
    webView.webViewClient = object : WebViewClient() {
        override fun onPageFinished(view: WebView?, url: String?) {
            val printAdapter = webView.createPrintDocumentAdapter(printJobTitle)
            printManager.print("MatKonkurs Arkusz", printAdapter, PrintAttributes.Builder().build())
        }
    }
    webView.loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
}

fun launchAndroidPrint(
    context: Context,
    test: GeneratedTest,
    studentName: String,
    requestedMode: PrintMode,
    dateStr: String,
    allowSolutions: Boolean
) {
    val mode = securePrintMode(requestedMode, allowSolutions)
    val safeStudentName = escapeHtmlForPrint(studentName.ifBlank { "......................." })
    val safeDate = escapeHtmlForPrint(dateStr)
    val headerRight = "<div><strong>Uczeń:</strong> $safeStudentName</div><div><strong>Data:</strong> $safeDate</div>"
    val html = printDocumentHtml(test.title, testSectionHtml(test, mode, headerRight))
    printViaWebView(context, "MatKonkurs-${test.contestId}", html)
}

/**
 * Bulk print: several freshly generated, never-attempted papers in one PDF/print job, each
 * on its own page. There is no active attempt to protect here (see AGENTS.md answer-key
 * isolation: that rule guards a student's in-progress test, not an unused master copy), so
 * the answer-key variant needs no completed-attempt check — the caller decides the mode.
 */
fun launchAndroidPrintBatch(context: Context, tests: List<GeneratedTest>, mode: PrintMode) {
    if (tests.isEmpty()) return
    val sections = tests.mapIndexed { i, test ->
        val headerRight = "<div><strong>Arkusz:</strong> ${i + 1}/${tests.size}</div><div>Imi\u0119 i nazwisko: ......................</div>"
        testSectionHtml(test, mode, headerRight)
    }.joinToString("\n")
    val html = printDocumentHtml("MatKonkurs – ${tests.size} arkuszy", sections)
    printViaWebView(context, "MatKonkurs-bulk-${tests.first().contestId}", html)
}
