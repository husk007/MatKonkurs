package com.example.ui.components

import androidx.compose.material3.MaterialTheme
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
    return buildAnnotatedString {
        var i = 0
        while (i < raw.length) {
            when {
                // Handle exponents like x^2 or cm^2
                raw[i] == '^' && i + 1 < raw.length -> {
                    i++
                    var exponentStr = ""
                    if (raw[i] == '{') {
                        i++
                        while (i < raw.length && raw[i] != '}') {
                            exponentStr += raw[i]
                            i++
                        }
                        if (i < raw.length && raw[i] == '}') i++
                    } else {
                        while (i < raw.length && (raw[i].isDigit() || raw[i] == '-' || raw[i] == '+')) {
                            exponentStr += raw[i]
                            i++
                        }
                    }
                    val start = length
                    append(exponentStr)
                    addStyle(
                        SpanStyle(
                            baselineShift = BaselineShift.Superscript,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        ),
                        start,
                        length
                    )
                }
                // Handle degree symbol
                raw[i] == '°' -> {
                    val start = length
                    append("°")
                    addStyle(
                        SpanStyle(fontWeight = FontWeight.Bold),
                        start,
                        length
                    )
                    i++
                }
                else -> {
                    append(raw[i])
                    i++
                }
            }
        }
    }
}
