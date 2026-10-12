package com.example

import com.example.data.generator.AlfikCore
import com.example.data.generator.KangurCore
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Instrumented test, which will execute on an Android device.
 *
 * See [testing documentation](http://d.android.com/tools/testing).
 */
@RunWith(AndroidJUnit4::class)
class ExampleInstrumentedTest {
  @Test
  fun useAppContext() {
    // Context of the app under test.
    val appContext = InstrumentationRegistry.getInstrumentation().targetContext
    assertEquals(BuildConfig.APPLICATION_ID, appContext.packageName)
  }
  @Test
  fun bothGeneratorsRenderPlaceholdersOnAndroidIcu() {
    assertEquals("Wynik to 7.", KangurCore.render("Wynik to {ans}.", mapOf("ans" to 7L)))
    assertEquals("Mam 2 koty.", AlfikCore.render("Mam {a|kot|koty|kotów}.", mapOf("a" to 2L)))
  }
}
