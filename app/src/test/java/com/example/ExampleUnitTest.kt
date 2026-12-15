package com.example

import androidx.compose.ui.text.font.FontWeight
import com.example.ui.theme.CrsTypography
import org.junit.Assert.*
import org.junit.Test

/**
 * Example local unit test, which will execute on the development machine (host).
 *
 * See [testing documentation](http://d.android.com/tools/testing).
 */
class ExampleUnitTest {
  @Test
  fun addition_isCorrect() {
    assertEquals(4, 2 + 2)
  }

  @Test
  fun headlineTypography_isAlwaysBold() {
    assertEquals(FontWeight.Bold, CrsTypography.displayLarge.fontWeight)
    assertEquals(FontWeight.Bold, CrsTypography.displayMedium.fontWeight)
    assertEquals(FontWeight.Bold, CrsTypography.displaySmall.fontWeight)
    assertEquals(FontWeight.Bold, CrsTypography.headlineLarge.fontWeight)
    assertEquals(FontWeight.Bold, CrsTypography.headlineMedium.fontWeight)
    assertEquals(FontWeight.Bold, CrsTypography.headlineSmall.fontWeight)
    assertEquals(FontWeight.Bold, CrsTypography.titleLarge.fontWeight)
    assertEquals(FontWeight.Bold, CrsTypography.titleMedium.fontWeight)
  }
}
