package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val CrsLightColorScheme = lightColorScheme(
    primary = CrsBlack,
    onPrimary = CrsWhite,
    primaryContainer = CrsSurfaceMuted,
    onPrimaryContainer = CrsBlack,
    secondary = CrsInkSecondary,
    onSecondary = CrsWhite,
    secondaryContainer = CrsSurfaceSubtle,
    onSecondaryContainer = CrsBlack,
    tertiary = CrsEmerald,
    onTertiary = CrsWhite,
    background = CrsWhite,
    onBackground = CrsBlack,
    surface = CrsWhite,
    onSurface = CrsBlack,
    surfaceVariant = CrsSurfaceSubtle,
    onSurfaceVariant = CrsInkSecondary,
    surfaceContainerLowest = CrsWhite,
    surfaceContainerLow = CrsSurfaceSubtle,
    surfaceContainer = CrsSurfaceMuted,
    outline = CrsBorder,
    outlineVariant = CrsBorder,
    error = CrsCrimson,
    onError = CrsWhite,
    errorContainer = CrsCrimsonBg,
    onErrorContainer = CrsCrimson
)

val CrsShapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(18.dp),
    extraLarge = RoundedCornerShape(24.dp)
)

@Composable
fun CrsTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = CrsLightColorScheme,
        typography = CrsTypography,
        shapes = CrsShapes,
        content = content
    )
}
