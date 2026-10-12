package com.example.data.model

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class MathNotationTest {
    @Test fun omjMathFromDeviceReportIsReadable() {
        assertEquals(
            "Ze zbioru {1, 2, 3, …, 20} wybrano liczby.",
            MathNotation.display("""Ze zbioru $\{1, 2, 3, \ldots, 20\}$ wybrano liczby.""")
        )
        assertEquals(
            "a ≤ b ≤ c ≤ d ≤ e",
            MathNotation.display("""a \le b \le c \le d \le e""")
        )
        assertEquals("3 × 4 × 5", MathNotation.display("""3 \times 4 \times 5"""))
        assertEquals("36°", MathNotation.display("""36\circ"""))
        assertEquals("W trójkącie ABC", MathNotation.display("""W trójkącie $ABC$"""))
        assertEquals("1/2? (1)/(2)", "1/2? " + MathNotation.display("""\frac{1}{2}"""))
        assertEquals("√(9)", MathNotation.display("""\sqrt{9}"""))
    }

    @Test fun unsupportedTeXIsRejectedButSupportedSyntaxPasses() {
        assertTrue(MathNotation.isSupported("""3 \times 5 i x^2"""))
        assertFalse(MathNotation.isSupported("""\begin{matrix}1 & 2\end{matrix}"""))
        assertFalse(MathNotation.isSupported("""\overset{?}{=}"""))
    }
}
