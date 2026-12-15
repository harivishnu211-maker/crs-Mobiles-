package com.example.ui.shop

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.outlined.ShoppingBag
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.model.PublicShopConfig
import com.example.ui.components.CrsCard
import com.example.ui.components.CrsPrimaryButton
import com.example.ui.components.CrsSecondaryButton
import com.example.ui.components.CrsTextField
import com.example.ui.components.EmptyStateView
import com.example.ui.components.ProductThumbnail
import com.example.ui.theme.CrsBlack
import com.example.ui.theme.CrsBorder
import com.example.ui.theme.CrsInkSecondary
import com.example.ui.theme.CrsMonoFamily
import com.example.ui.theme.CrsSurfaceSubtle
import com.example.ui.theme.CrsWhite
import com.example.util.CartItem
import com.example.util.Formatters
import com.example.util.WhatsAppHelper
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CartScreen(
    cartItems: List<CartItem>,
    shopConfig: PublicShopConfig,
    onUpdateQty: (String, Long) -> Unit,
    onClearCart: () -> Unit,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    var customerName by remember { mutableStateOf("") }
    var customerPhone by remember { mutableStateOf("") }
    var enquiryMessage by remember { mutableStateOf("") }
    var nameError by remember { mutableStateOf(false) }
    var phoneError by remember { mutableStateOf(false) }

    val totalAmount = cartItems.sumOf { it.product.sellPrice * it.quantity }

    Scaffold(
        containerColor = CrsWhite,
        contentWindowInsets = WindowInsets.safeDrawing,
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            Column(modifier = Modifier.background(CrsWhite)) {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = CrsWhite,
                        titleContentColor = CrsBlack
                    ),
                    navigationIcon = {
                        IconButton(
                            onClick = onBack,
                            modifier = Modifier.minimumInteractiveComponentSize()
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = "Back to shop"
                            )
                        }
                    },
                    title = {
                        Text(
                            text = "WhatsApp Order Bag",
                            style = MaterialTheme.typography.titleMedium
                        )
                    },
                    actions = {
                        if (cartItems.isNotEmpty()) {
                            TextButton(onClick = onClearCart) {
                                Text("Clear", color = CrsInkSecondary)
                            }
                        }
                    }
                )
                HorizontalDivider(color = CrsBorder)
            }
        }
    ) { innerPadding ->
        if (cartItems.isEmpty()) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
                    .padding(20.dp),
                verticalArrangement = Arrangement.Center
            ) {
                EmptyStateView(
                    icon = Icons.Outlined.ShoppingBag,
                    title = "Your bag is empty",
                    subtitle = "Browse smartphones, audio gear, and chargers to send an order enquiry via WhatsApp.",
                    actionLabel = "Browse Storefront",
                    onAction = onBack
                )
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
                    .navigationBarsPadding(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(cartItems, key = { it.product.id }) { item ->
                    CrsCard {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            ProductThumbnail(
                                product = item.product,
                                modifier = Modifier.size(68.dp)
                            )
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = item.product.name,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = CrsBlack
                                )
                                val bm = listOf(item.product.brand, item.product.model).filter { it.isNotBlank() }.joinToString(" ")
                                if (bm.isNotBlank()) {
                                    Text(
                                        text = bm,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = CrsInkSecondary
                                    )
                                }
                                Text(
                                    text = "${Formatters.currency(item.product.sellPrice, shopConfig.currencySymbol)} each",
                                    style = MaterialTheme.typography.bodySmall.copy(fontFamily = CrsMonoFamily),
                                    color = CrsInkSecondary
                                )
                                Spacer(Modifier.height(8.dp))
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Row(
                                        modifier = Modifier
                                            .clip(MaterialTheme.shapes.extraSmall)
                                            .border(1.dp, CrsBorder, MaterialTheme.shapes.extraSmall)
                                            .background(CrsSurfaceSubtle),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        IconButton(
                                            onClick = { onUpdateQty(item.product.id, -1L) },
                                            modifier = Modifier.size(36.dp)
                                        ) {
                                            Icon(
                                                imageVector = if (item.quantity == 1L) Icons.Default.DeleteOutline else Icons.Default.Remove,
                                                contentDescription = "Decrease quantity",
                                                modifier = Modifier.size(16.dp),
                                                tint = CrsBlack
                                            )
                                        }
                                        Text(
                                            text = item.quantity.toString(),
                                            style = MaterialTheme.typography.labelLarge.copy(fontFamily = CrsMonoFamily),
                                            modifier = Modifier.padding(horizontal = 8.dp)
                                        )
                                        IconButton(
                                            onClick = { onUpdateQty(item.product.id, 1L) },
                                            enabled = item.quantity < item.product.stockQty,
                                            modifier = Modifier.size(36.dp)
                                        ) {
                                            Icon(
                                                imageVector = Icons.Default.Add,
                                                contentDescription = "Increase quantity",
                                                modifier = Modifier.size(16.dp),
                                                tint = if (item.quantity < item.product.stockQty) CrsBlack else CrsInkSecondary
                                            )
                                        }
                                    }
                                    Spacer(Modifier.weight(1f))
                                    Text(
                                        text = Formatters.currency(item.product.sellPrice * item.quantity, shopConfig.currencySymbol),
                                        style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily),
                                        color = CrsBlack
                                    )
                                }
                            }
                        }
                    }
                }

                item {
                    CrsCard {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Text(
                                text = "Customer Details",
                                style = MaterialTheme.typography.titleMedium,
                                color = CrsBlack
                            )
                            CrsTextField(
                                value = customerName,
                                onValueChange = {
                                    customerName = it
                                    if (it.isNotBlank()) nameError = false
                                },
                                label = "Full Name *",
                                placeholder = "Enter your name",
                                isError = nameError,
                                supportingText = if (nameError) "Please enter your name." else null
                            )
                            CrsTextField(
                                value = customerPhone,
                                onValueChange = {
                                    customerPhone = it
                                    if (it.filter { ch -> ch.isDigit() }.length >= 6) phoneError = false
                                },
                                label = "Phone / WhatsApp Number *",
                                placeholder = "+91 98765 43210",
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                                isError = phoneError,
                                supportingText = if (phoneError) "Please enter a valid phone number." else null
                            )
                            CrsTextField(
                                value = enquiryMessage,
                                onValueChange = { enquiryMessage = it },
                                label = "Additional Customer Message (Optional)",
                                placeholder = "Delivery area, pickup timing, or questions",
                                singleLine = false
                            )
                        }
                    }
                }

                item {
                    CrsCard(containerColor = CrsSurfaceSubtle) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text("Estimated Total", style = MaterialTheme.typography.titleMedium, color = CrsBlack)
                                Text(
                                    text = Formatters.currency(totalAmount, shopConfig.currencySymbol),
                                    style = MaterialTheme.typography.headlineSmall.copy(fontFamily = CrsMonoFamily),
                                    color = CrsBlack
                                )
                            }
                            Text(
                                text = "Tapping below opens WhatsApp (+${WhatsAppHelper.sanitizePhone(shopConfig.whatsappNumber)}) with your prefilled message to review and send. Your order is confirmed only after ${shopConfig.shopName} responds. No online payment is collected in this app.",
                                style = MaterialTheme.typography.bodySmall,
                                color = CrsInkSecondary
                            )
                            Spacer(Modifier.height(4.dp))
                            CrsPrimaryButton(
                                text = "Order on WhatsApp",
                                icon = Icons.AutoMirrored.Filled.Chat,
                                onClick = {
                                    val badName = customerName.isBlank()
                                    val badPhone = customerPhone.filter { it.isDigit() }.length < 6
                                    nameError = badName
                                    phoneError = badPhone
                                    if (badName || badPhone) return@CrsPrimaryButton

                                    val msg = WhatsAppHelper.buildCartOrderMessage(
                                        shop = shopConfig,
                                        items = cartItems,
                                        customerName = customerName,
                                        customerPhone = customerPhone,
                                        enquiryMessage = enquiryMessage
                                    )
                                    val launched = WhatsAppHelper.openWhatsAppChat(
                                        context = context,
                                        phoneRaw = shopConfig.whatsappNumber,
                                        message = msg
                                    )
                                    if (!launched) {
                                        scope.launch {
                                            snackbarHostState.showSnackbar("WhatsApp not available; order copied to clipboard.")
                                        }
                                    }
                                },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .testTag("whatsapp_checkout_button")
                            )
                            CrsSecondaryButton(
                                text = "Copy Order Enquiry",
                                icon = Icons.Default.ContentCopy,
                                onClick = {
                                    val msg = WhatsAppHelper.buildCartOrderMessage(
                                        shop = shopConfig,
                                        items = cartItems,
                                        customerName = customerName.ifBlank { "Customer" },
                                        customerPhone = customerPhone,
                                        enquiryMessage = enquiryMessage
                                    )
                                    WhatsAppHelper.copyToClipboard(context, "CRS Order", msg)
                                    scope.launch {
                                        snackbarHostState.showSnackbar("Order summary copied to clipboard.")
                                    }
                                },
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }
                }
            }
        }
    }
}
