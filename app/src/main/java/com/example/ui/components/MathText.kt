package com.example.ui.components

import androidx.compose.material3.MaterialTheme
import com.example.data.model.MathNotation
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.BaselineShift
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.sp

/**
 * Formats mathematical text in prompts with superscripts, degrees, and clear math typography.
 */
@Composable
fun MathText(
    text: String,
    modifier: Modifier = Modifier,
    style: TextStyle = MaterialTheme.typography.bodyLarge,
    color: Color = MaterialTheme.colorScheme.onSurface,
    fontSize: TextUnit = TextUnit.Unspecified,
    lineHeight: TextUnit = TextUnit.Unspecified
) {
    val annotated = buildMathAnnotatedString(text)
    Text(
        text = annotated,
        modifier = modifier,
        style = style,
        color = color,
        fontSize = fontSize,
        lineHeight = lineHeight
    )
}

fun buildMathAnnotatedString(raw: String): AnnotatedString {
    val text = MathNotation.display(raw)
    return buildAnnotatedString {
        var i = 0
        while (i < text.length) {
            when {
                // Superscripts/subscripts in concise plain math, e.g. x^2 or a_{10}.
                (text[i] == '^' || text[i] == '_') && i + 1 < text.length &&
                    (text[i + 1] == '{' || text[i + 1].isDigit()) -> {
                    val superscript = text[i] == '^'
                    i++
                    val symbol = if (superscript) '^' else '_'
                    val digits = StringBuilder()
                    if (text[i] == '{') {
                        i++
                        while (i < text.length && text[i] != '}') {
                            digits.append(text[i])
                            i++
                        }
                        if (i < text.length && text[i] == '}') i++
                    } else {
                        while (i < text.length && (text[i].isDigit() || text[i] == '-' || text[i] == '+')) {
                            digits.append(text[i])
                            i++
                        }
                    }
                    if (digits.isEmpty()) append(symbol)
                    else {
                        val start = length
                        append(digits.toString())
                        addStyle(
                            SpanStyle(
                                baselineShift = if (superscript) BaselineShift.Superscript else BaselineShift.Subscript,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold
                            ),
                            start,
                            length
                        )
                    }
                }
                text[i] == '°' -> {
                    val start = length
                    append("°")
                    addStyle(SpanStyle(fontWeight = FontWeight.Bold), start, length)
                    i++
                }
                else -> {
                    append(text[i])
                    i++
                }
            }
        }
    }
}
