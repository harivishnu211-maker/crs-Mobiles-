package com.example.ui.admin

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import com.example.ui.components.CrsCard
import com.example.ui.components.CrsLogoBadge
import com.example.ui.components.CrsPrimaryButton
import com.example.ui.components.CrsSecondaryButton
import com.example.ui.theme.CrsBlack
import com.example.ui.theme.CrsBorder
import com.example.ui.theme.CrsCrimson
import com.example.ui.theme.CrsInkSecondary
import com.example.ui.theme.CrsSurfaceSubtle
import com.example.ui.theme.CrsWhite

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminAuthScreen(
    shopName: String,
    isCheckingAuth: Boolean,
    isSigningIn: Boolean,
    unauthorizedEmail: String?,
    authError: String?,
    onGoogleSignInClick: () -> Unit,
    onSignOut: () -> Unit,
    onBackToStore: () -> Unit
) {
    Scaffold(
        containerColor = CrsWhite,
        contentWindowInsets = WindowInsets.safeDrawing,
        topBar = {
            Column(modifier = Modifier.background(CrsWhite)) {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = CrsWhite,
                        titleContentColor = CrsBlack
                    ),
                    navigationIcon = {
                        IconButton(
                            onClick = onBackToStore,
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = "Back to storefront"
                            )
                        }
                    },
                    title = {
                        Text(
                            text = "Private Admin Portal",
                            style = MaterialTheme.typography.titleMedium
                        )
                    }
                )
                HorizontalDivider(color = CrsBorder)
            }
        }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            contentAlignment = Alignment.Center
        ) {
            CrsCard(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 460.dp)
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    CrsLogoBadge(modifier = Modifier.size(56.dp))

                    Text(
                        text = "$shopName Admin",
                        style = MaterialTheme.typography.headlineMedium,
                        color = CrsBlack
                    )
                    Text(
                        text = "Only authorized shop owner accounts can access inventory, WhatsApp orders, digital invoices, repair history, and business reports.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = CrsInkSecondary
                    )

                    if (isCheckingAuth) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 12.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            CircularProgressIndicator(color = CrsBlack, modifier = Modifier.size(28.dp))
                            Text(
                                text = "Verifying authorized admin session...",
                                style = MaterialTheme.typography.bodySmall,
                                color = CrsInkSecondary
                            )
                        }
                    } else if (!unauthorizedEmail.isNullOrBlank()) {
                        CrsCard(containerColor = CrsSurfaceSubtle) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Text(
                                    text = "Access Denied",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = CrsCrimson
                                )
                                Text(
                                    text = "$unauthorizedEmail is not listed as an authorized admin for $shopName. Sign out and choose an authorized owner email.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = CrsBlack
                                )
                            }
                        }
                        CrsPrimaryButton(
                            text = "Sign Out & Switch Account",
                            icon = Icons.AutoMirrored.Filled.Logout,
                            onClick = onSignOut,
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("admin_switch_account_button")
                        )
                    } else {
                        if (!authError.isNullOrBlank()) {
                            Text(
                                text = authError,
                                style = MaterialTheme.typography.bodySmall,
                                color = CrsCrimson
                            )
                        }
                        CrsPrimaryButton(
                            text = if (isSigningIn) "Signing in..." else "Sign in with Google",
                            icon = Icons.Default.Lock,
                            enabled = !isSigningIn,
                            onClick = onGoogleSignInClick,
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("admin_google_signin_button")
                        )
                    }

                    Spacer(Modifier.height(2.dp))

                    CrsSecondaryButton(
                        text = "Return to Customer Storefront",
                        onClick = onBackToStore,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }
    }
}
