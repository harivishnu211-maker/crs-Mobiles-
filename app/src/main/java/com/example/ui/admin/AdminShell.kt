package com.example.ui.admin

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Logout
import androidx.compose.material.icons.filled.Assessment
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material.icons.outlined.Assessment
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.automirrored.outlined.ReceiptLong
import androidx.compose.material.icons.outlined.Tune
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.VerticalDivider
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.ui.AdminViewModel
import com.example.ui.theme.CrsBlack
import com.example.ui.theme.CrsBorder
import com.example.ui.theme.CrsInkSecondary
import com.example.ui.theme.CrsSurfaceSubtle
import com.example.ui.theme.CrsWhite
import kotlinx.coroutines.launch

private enum class AdminSection(
    val label: String,
    val selectedIcon: ImageVector,
    val unselectedIcon: ImageVector
) {
    REPORTS("Reports", Icons.Filled.Assessment, Icons.Outlined.Assessment),
    STOCK("Stock", Icons.Filled.Inventory2, Icons.Outlined.Inventory2),
    BILLING("Billing", Icons.AutoMirrored.Filled.ReceiptLong, Icons.AutoMirrored.Outlined.ReceiptLong),
    REPAIRS("Repairs", Icons.Filled.Build, Icons.Outlined.Build),
    MANAGE("Manage", Icons.Filled.Tune, Icons.Outlined.Tune)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminShell(
    viewModel: AdminViewModel,
    onViewStorefront: () -> Unit,
    onSignOut: () -> Unit
) {
    val products by viewModel.products.collectAsStateWithLifecycle()
    val shopConfig by viewModel.publicShopConfig.collectAsStateWithLifecycle()
    val adminSettings by viewModel.adminSettings.collectAsStateWithLifecycle()
    val serviceRequests by viewModel.serviceRequests.collectAsStateWithLifecycle()
    val whatsAppOrders by viewModel.whatsAppOrders.collectAsStateWithLifecycle()
    val customers by viewModel.customers.collectAsStateWithLifecycle()
    val suppliers by viewModel.suppliers.collectAsStateWithLifecycle()
    val invoices by viewModel.invoices.collectAsStateWithLifecycle()
    val repairs by viewModel.repairs.collectAsStateWithLifecycle()
    val purchases by viewModel.purchases.collectAsStateWithLifecycle()
    val expenses by viewModel.expenses.collectAsStateWithLifecycle()
    val authorizedEmails by viewModel.authorizedEmails.collectAsStateWithLifecycle()
    val statusMessage by viewModel.statusMessage.collectAsStateWithLifecycle()

    var activeSection by remember { mutableStateOf(AdminSection.REPORTS) }
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    val showMessage: (String) -> Unit = { msg ->
        scope.launch { snackbarHostState.showSnackbar(msg) }
    }

    LaunchedEffect(statusMessage) {
        val msg = statusMessage
        if (!msg.isNullOrBlank()) {
            snackbarHostState.showSnackbar(msg)
            viewModel.clearStatusMessage()
        }
    }

    BackHandler {
        if (activeSection != AdminSection.REPORTS) {
            activeSection = AdminSection.REPORTS
        } else {
            onViewStorefront()
        }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val useRail = maxWidth >= 680.dp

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
                        title = {
                            Column {
                                Text("CRS Admin", style = MaterialTheme.typography.titleMedium, maxLines = 1)
                                Text(
                                    text = viewModel.currentUserEmail.ifBlank { shopConfig.shopName },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = CrsInkSecondary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        },
                        actions = {
                            TextButton(
                                onClick = onViewStorefront,
                                modifier = Modifier.testTag("switch_to_storefront_button")
                            ) {
                                Icon(Icons.Default.Storefront, contentDescription = null, tint = CrsBlack)
                                Text(" Store", color = CrsBlack)
                            }
                            IconButton(
                                onClick = onSignOut,
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .testTag("lock_admin_button")
                            ) {
                                Icon(Icons.AutoMirrored.Filled.Logout, contentDescription = "Sign out Admin", tint = CrsBlack)
                            }
                        }
                    )
                    HorizontalDivider(color = CrsBorder)
                }
            },
            bottomBar = {
                if (!useRail) {
                    Column {
                        HorizontalDivider(color = CrsBorder)
                        NavigationBar(
                            containerColor = CrsWhite,
                            contentColor = CrsBlack,
                            tonalElevation = 0.dp
                        ) {
                            AdminSection.entries.forEach { section ->
                                val selected = activeSection == section
                                NavigationBarItem(
                                    selected = selected,
                                    onClick = { activeSection = section },
                                    icon = {
                                        Icon(
                                            imageVector = if (selected) section.selectedIcon else section.unselectedIcon,
                                            contentDescription = section.label
                                        )
                                    },
                                    label = {
                                        Text(
                                            text = section.label,
                                            style = MaterialTheme.typography.labelSmall,
                                            maxLines = 1
                                        )
                                    },
                                    colors = NavigationBarItemDefaults.colors(
                                        selectedIconColor = CrsBlack,
                                        selectedTextColor = CrsBlack,
                                        unselectedIconColor = CrsInkSecondary,
                                        unselectedTextColor = CrsInkSecondary,
                                        indicatorColor = CrsSurfaceSubtle
                                    )
                                )
                            }
                        }
                    }
                }
            }
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding)
            ) {
                if (useRail) {
                    NavigationRail(
                        containerColor = CrsWhite,
                        contentColor = CrsBlack,
                        modifier = Modifier.fillMaxHeight()
                    ) {
                        AdminSection.entries.forEach { section ->
                            val selected = activeSection == section
                            NavigationRailItem(
                                selected = selected,
                                onClick = { activeSection = section },
                                icon = {
                                    Icon(
                                        imageVector = if (selected) section.selectedIcon else section.unselectedIcon,
                                        contentDescription = section.label
                                    )
                                },
                                label = { Text(section.label) },
                                colors = NavigationRailItemDefaults.colors(
                                    selectedIconColor = CrsBlack,
                                    selectedTextColor = CrsBlack,
                                    unselectedIconColor = CrsInkSecondary,
                                    unselectedTextColor = CrsInkSecondary,
                                    indicatorColor = CrsSurfaceSubtle
                                )
                            )
                        }
                    }
                    VerticalDivider(color = CrsBorder)
                }

                Box(modifier = Modifier.weight(1f).fillMaxSize()) {
                    when (activeSection) {
                        AdminSection.REPORTS -> AdminDashboardScreen(
                            products = products,
                            invoices = invoices,
                            repairs = repairs,
                            whatsAppOrders = whatsAppOrders,
                            serviceRequests = serviceRequests,
                            purchases = purchases,
                            expenses = expenses,
                            shopConfig = shopConfig,
                            adminSettings = adminSettings,
                            onNavigateToStock = { activeSection = AdminSection.STOCK },
                            onNavigateToBilling = { activeSection = AdminSection.BILLING },
                            onNavigateToRepairs = { activeSection = AdminSection.REPAIRS },
                            onNavigateToManage = { activeSection = AdminSection.MANAGE }
                        )
                        AdminSection.STOCK -> AdminProductsScreen(
                            products = products,
                            shopConfig = shopConfig,
                            adminSettings = adminSettings,
                            onSaveProduct = { p -> viewModel.saveProduct(p) },
                            onDeleteProduct = viewModel::deleteProduct,
                            onAdjustStock = viewModel::adjustStock,
                            onSeedStarter = { viewModel.seedStarterCatalog() }
                        )
                        AdminSection.BILLING -> AdminBillingScreen(
                            invoices = invoices,
                            products = products,
                            customers = customers,
                            shopConfig = shopConfig,
                            adminSettings = adminSettings,
                            onCreateInvoice = { cid, cName, cPhone, cGstin, gstOn, discount, amtRec, payDate, payNotes, warranty, notes, lines, onDone ->
                                viewModel.createInvoice(
                                    customerId = cid,
                                    customerName = cName,
                                    customerPhone = cPhone,
                                    customerGstin = cGstin,
                                    gstEnabled = gstOn,
                                    discount = discount,
                                    amountReceived = amtRec,
                                    paymentReceivedDate = payDate,
                                    paymentNotes = payNotes,
                                    warrantyDetails = warranty,
                                    notes = notes,
                                    lines = lines,
                                    onResult = { res ->
                                        res.onSuccess { onDone(it) }
                                    }
                                )
                            },
                            onUpdatePaymentRecord = viewModel::updateInvoicePaymentRecord,
                            onDeleteInvoice = viewModel::deleteInvoice,
                            onShowMessage = showMessage
                        )
                        AdminSection.REPAIRS -> AdminRepairsScreen(
                            repairs = repairs,
                            serviceRequests = serviceRequests,
                            shopConfig = shopConfig,
                            onSaveRepair = viewModel::saveRepair,
                            onDeleteRepair = viewModel::deleteRepair,
                            onConvertServiceRequest = { req -> viewModel.convertServiceRequestToRepair(req) },
                            onUpdateServiceRequestStatus = viewModel::updateServiceRequestStatus,
                            onDeleteServiceRequest = viewModel::deleteServiceRequest,
                            onShowMessage = showMessage
                        )
                        AdminSection.MANAGE -> AdminOperationsScreen(
                            whatsAppOrders = whatsAppOrders,
                            customers = customers,
                            suppliers = suppliers,
                            products = products,
                            invoices = invoices,
                            purchases = purchases,
                            expenses = expenses,
                            shopConfig = shopConfig,
                            adminSettings = adminSettings,
                            authorizedEmails = authorizedEmails,
                            currentAdminEmail = viewModel.currentUserEmail,
                            onSaveWhatsAppOrder = { ord -> viewModel.saveWhatsAppOrder(ord) },
                            onDeleteWhatsAppOrder = viewModel::deleteWhatsAppOrder,
                            onConvertWhatsAppOrderToSale = { order ->
                                viewModel.createInvoice(
                                    customerId = "",
                                    customerName = order.customerName,
                                    customerPhone = order.customerPhone,
                                    customerGstin = "",
                                    gstEnabled = adminSettings.gstByDefault,
                                    discount = 0.0,
                                    amountReceived = order.totalAmount,
                                    paymentReceivedDate = com.example.util.Formatters.date(System.currentTimeMillis()),
                                    paymentNotes = "Converted from WhatsApp order ${order.orderRef}",
                                    warrantyDetails = "1 Year Standard Warranty",
                                    notes = order.customerMessage,
                                    lines = listOf(
                                        com.example.data.remote.InvoiceLineDraft(
                                            productId = order.productId,
                                            productName = order.productName,
                                            brand = order.brand,
                                            model = order.model,
                                            quantity = order.quantity,
                                            unitPrice = order.unitPrice,
                                            gstRate = adminSettings.defaultGstRate
                                        )
                                    )
                                ) { res ->
                                    res.onSuccess { inv ->
                                        viewModel.saveWhatsAppOrder(order.copy(status = "Completed"))
                                        showMessage("Sale recorded as Invoice ${inv.invoiceNumber}.")
                                        activeSection = AdminSection.BILLING
                                    }
                                }
                            },
                            onSaveCustomer = viewModel::saveCustomer,
                            onDeleteCustomer = viewModel::deleteCustomer,
                            onSaveSupplier = viewModel::saveSupplier,
                            onDeleteSupplier = viewModel::deleteSupplier,
                            onRecordPurchase = viewModel::recordPurchase,
                            onUpdatePurchase = viewModel::updatePurchase,
                            onDeletePurchase = viewModel::deletePurchase,
                            onSaveExpense = viewModel::saveExpense,
                            onDeleteExpense = viewModel::deleteExpense,
                            onSaveShopAndAdminSettings = viewModel::saveShopAndAdminSettings,
                            onAddAuthorizedEmail = viewModel::addAuthorizedEmail,
                            onRemoveAuthorizedEmail = viewModel::removeAuthorizedEmail,
                            onShowMessage = showMessage
                        )
                    }
                }
            }
        }
    }
}
