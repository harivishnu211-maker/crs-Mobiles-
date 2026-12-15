package com.example.ui.admin

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material.icons.outlined.LocalShipping
import androidx.compose.material.icons.outlined.MoneyOff
import androidx.compose.material.icons.outlined.People
import androidx.compose.material.icons.outlined.ShoppingCart
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.BuildConfig
import com.example.data.model.AdminPrivateSettings
import com.example.data.model.AuthorizedEmailItem
import com.example.data.model.CustomerItem
import com.example.data.model.ExpenseItem
import com.example.data.model.InvoiceItem
import com.example.data.model.ProductItem
import com.example.data.model.PublicShopConfig
import com.example.data.model.PurchaseItem
import com.example.data.model.SupplierItem
import com.example.data.model.WhatsAppOrderItem
import com.example.ui.components.CrsCard
import com.example.ui.components.CrsPrimaryButton
import com.example.ui.components.CrsSecondaryButton
import com.example.ui.components.CrsTextField
import com.example.ui.components.EmptyStateView
import com.example.ui.components.PillTone
import com.example.ui.components.SectionHeader
import com.example.ui.components.StatusPill
import com.example.ui.theme.CrsBlack
import com.example.ui.theme.CrsBorder
import com.example.ui.theme.CrsCrimson
import com.example.ui.theme.CrsInkSecondary
import com.example.ui.theme.CrsMonoFamily
import com.example.ui.theme.CrsWhite
import com.example.util.ApkShareHelper
import com.example.util.Formatters
import kotlinx.coroutines.launch

private enum class OperationsTab(val label: String) {
    WA_ORDERS("WA Orders"),
    CUSTOMERS("Customers"),
    SUPPLIERS("Suppliers"),
    PURCHASES("Purchases"),
    EXPENSES("Expenses"),
    SETTINGS("Settings")
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminOperationsScreen(
    whatsAppOrders: List<WhatsAppOrderItem>,
    customers: List<CustomerItem>,
    suppliers: List<SupplierItem>,
    products: List<ProductItem>,
    invoices: List<InvoiceItem>,
    purchases: List<PurchaseItem>,
    expenses: List<ExpenseItem>,
    shopConfig: PublicShopConfig,
    adminSettings: AdminPrivateSettings,
    authorizedEmails: List<AuthorizedEmailItem>,
    currentAdminEmail: String,
    onSaveWhatsAppOrder: (WhatsAppOrderItem) -> Unit,
    onDeleteWhatsAppOrder: (String) -> Unit,
    onConvertWhatsAppOrderToSale: (WhatsAppOrderItem) -> Unit,
    onSaveCustomer: (CustomerItem) -> Unit,
    onDeleteCustomer: (String) -> Unit,
    onSaveSupplier: (SupplierItem) -> Unit,
    onDeleteSupplier: (String) -> Unit,
    onRecordPurchase: (String, String, String, String, String, Long, Double, String, String) -> Unit,
    onUpdatePurchase: (PurchaseItem) -> Unit,
    onDeletePurchase: (String) -> Unit,
    onSaveExpense: (ExpenseItem) -> Unit,
    onDeleteExpense: (String) -> Unit,
    onSaveShopAndAdminSettings: (PublicShopConfig, AdminPrivateSettings) -> Unit,
    onAddAuthorizedEmail: (String) -> Unit,
    onRemoveAuthorizedEmail: (String) -> Unit,
    onShowMessage: (String) -> Unit
) {
    var activeTab by remember { mutableStateOf(OperationsTab.WA_ORDERS) }
    var showWaOrderSheet by remember { mutableStateOf(false) }
    var showCustomerSheet by remember { mutableStateOf(false) }
    var inspectedCustomer by remember { mutableStateOf<CustomerItem?>(null) }
    var showSupplierSheet by remember { mutableStateOf(false) }
    var showPurchaseSheet by remember { mutableStateOf(false) }
    var editingPurchase by remember { mutableStateOf<PurchaseItem?>(null) }
    var showExpenseSheet by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize()) {
        LazyRow(
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            items(OperationsTab.entries) { tab ->
                FilterChip(
                    selected = activeTab == tab,
                    onClick = { activeTab = tab },
                    label = { Text(tab.label) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = CrsBlack,
                        selectedLabelColor = CrsWhite
                    )
                )
            }
        }
        HorizontalDivider(color = CrsBorder)

        when (activeTab) {
            OperationsTab.WA_ORDERS -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        SectionHeader(
                            title = "WhatsApp Orders & Enquiries",
                            subtitle = "Manually log received WhatsApp orders & convert confirmed sales to invoices",
                            trailing = {
                                CrsPrimaryButton(
                                    text = "Log Order",
                                    icon = Icons.Default.Add,
                                    onClick = { showWaOrderSheet = true }
                                )
                            }
                        )
                    }
                    if (whatsAppOrders.isEmpty()) {
                        item {
                            EmptyStateView(
                                icon = Icons.AutoMirrored.Filled.Chat,
                                title = "No WhatsApp orders logged yet",
                                subtitle = "Customer WhatsApp enquiries are sent directly to your business WhatsApp. Register confirmed orders here to track status and convert them to digital invoices.",
                                actionLabel = "Register WhatsApp Order",
                                onAction = { showWaOrderSheet = true }
                            )
                        }
                    } else {
                        items(whatsAppOrders, key = { it.id }) { order ->
                            val tone = when (order.status) {
                                "Completed" -> PillTone.SUCCESS
                                "Confirmed" -> PillTone.INFO
                                "Cancelled" -> PillTone.DANGER
                                else -> PillTone.WARNING
                            }
                            CrsCard {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                                Text(
                                                    text = order.orderRef.ifBlank { "WA-ORDER" },
                                                    style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily)
                                                )
                                                StatusPill(order.status, tone)
                                            }
                                            Text(order.productName, style = MaterialTheme.typography.titleSmall, color = CrsBlack)
                                            Text(
                                                text = "${order.customerName} (${order.customerPhone}) • Qty: ${order.quantity}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = CrsInkSecondary
                                            )
                                        }
                                        Column(horizontalAlignment = Alignment.End) {
                                            Text(
                                                text = Formatters.currency(order.totalAmount, shopConfig.currencySymbol),
                                                style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily)
                                            )
                                            IconButton(onClick = { onDeleteWhatsAppOrder(order.id) }) {
                                                Icon(Icons.Default.DeleteOutline, contentDescription = "Delete order", tint = CrsCrimson)
                                            }
                                        }
                                    }
                                    if (order.customerMessage.isNotBlank()) {
                                        Text(
                                            text = "Note: ${order.customerMessage}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = CrsInkSecondary
                                        )
                                    }
                                    HorizontalDivider(color = CrsBorder)
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        if (order.status == "Enquiry") {
                                            CrsSecondaryButton(
                                                text = "Confirm",
                                                onClick = { onSaveWhatsAppOrder(order.copy(status = "Confirmed")) },
                                                modifier = Modifier.weight(0.8f)
                                            )
                                        }
                                        if (order.status != "Completed") {
                                            CrsPrimaryButton(
                                                text = "Convert to Sale / Invoice",
                                                icon = Icons.AutoMirrored.Filled.ReceiptLong,
                                                onClick = { onConvertWhatsAppOrderToSale(order) },
                                                modifier = Modifier.weight(1.2f)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            OperationsTab.CUSTOMERS -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        SectionHeader(
                            title = "Customers & History",
                            subtitle = "${customers.size} saved profiles (tap for invoice history)",
                            trailing = {
                                CrsPrimaryButton(
                                    text = "Add",
                                    icon = Icons.Default.Add,
                                    onClick = { showCustomerSheet = true }
                                )
                            }
                        )
                    }
                    if (customers.isEmpty()) {
                        item {
                            EmptyStateView(
                                icon = Icons.Outlined.People,
                                title = "No customers yet",
                                subtitle = "Save repeat buyers, phone numbers, and GSTINs to review past invoices.",
                                actionLabel = "Add Customer",
                                onAction = { showCustomerSheet = true }
                            )
                        }
                    } else {
                        items(customers, key = { it.id }) { cust ->
                            val custInvoices = invoices.filter {
                                it.customerId == cust.id || (cust.phone.isNotBlank() && it.customerPhone == cust.phone)
                            }
                            CrsCard(onClick = { inspectedCustomer = cust }) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(cust.name, style = MaterialTheme.typography.titleSmall, color = CrsBlack)
                                        Text(cust.phone, style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                                        if (cust.gstin.isNotBlank()) {
                                            Text("GSTIN: ${cust.gstin}", style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
                                        }
                                        Text(
                                            text = "${custInvoices.size} invoices • Spent: ${Formatters.currency(cust.totalSpent, shopConfig.currencySymbol)}",
                                            style = MaterialTheme.typography.labelSmall.copy(fontFamily = CrsMonoFamily),
                                            color = CrsBlack
                                        )
                                    }
                                    IconButton(onClick = { onDeleteCustomer(cust.id) }) {
                                        Icon(Icons.Default.DeleteOutline, contentDescription = "Delete customer", tint = CrsCrimson)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            OperationsTab.SUPPLIERS -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        SectionHeader(
                            title = "Suppliers",
                            subtitle = "${suppliers.size} vendors & distributors",
                            trailing = {
                                CrsPrimaryButton(
                                    text = "Add",
                                    icon = Icons.Default.Add,
                                    onClick = { showSupplierSheet = true }
                                )
                            }
                        )
                    }
                    if (suppliers.isEmpty()) {
                        item {
                            EmptyStateView(
                                icon = Icons.Outlined.LocalShipping,
                                title = "No suppliers added",
                                subtitle = "Store mobile distributors and spare parts vendors for stock purchases.",
                                actionLabel = "Add Supplier",
                                onAction = { showSupplierSheet = true }
                            )
                        }
                    } else {
                        items(suppliers, key = { it.id }) { sup ->
                            CrsCard {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(sup.name, style = MaterialTheme.typography.titleSmall, color = CrsBlack)
                                        Text(
                                            text = listOfNotNull(
                                                sup.contactPerson.takeIf { it.isNotBlank() },
                                                sup.phone
                                            ).joinToString(" • "),
                                            style = MaterialTheme.typography.bodySmall,
                                            color = CrsInkSecondary
                                        )
                                        if (sup.gstin.isNotBlank()) {
                                            Text("GSTIN: ${sup.gstin}", style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
                                        }
                                    }
                                    IconButton(onClick = { onDeleteSupplier(sup.id) }) {
                                        Icon(Icons.Default.DeleteOutline, contentDescription = "Delete supplier", tint = CrsCrimson)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            OperationsTab.PURCHASES -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        SectionHeader(
                            title = "Purchases & Stock-In",
                            subtitle = "Total: ${Formatters.currency(purchases.sumOf { it.totalCost }, shopConfig.currencySymbol)}",
                            trailing = {
                                CrsPrimaryButton(
                                    text = "Stock In",
                                    icon = Icons.Default.Add,
                                    onClick = {
                                        editingPurchase = null
                                        showPurchaseSheet = true
                                    }
                                )
                            }
                        )
                    }
                    if (purchases.isEmpty()) {
                        item {
                            EmptyStateView(
                                icon = Icons.Outlined.ShoppingCart,
                                title = "No purchases logged",
                                subtitle = "Record stock purchases from suppliers to automatically update product inventory and cost price.",
                                actionLabel = "Record Purchase",
                                onAction = {
                                    editingPurchase = null
                                    showPurchaseSheet = true
                                }
                            )
                        }
                    } else {
                        items(purchases, key = { it.id }) { p ->
                            CrsCard {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(p.productName, style = MaterialTheme.typography.titleSmall, color = CrsBlack)
                                        Text(
                                            text = "${p.supplierName} • Qty: ${p.quantity} × ${Formatters.currency(p.unitCost, shopConfig.currencySymbol)}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = CrsInkSecondary
                                        )
                                        Text(
                                            text = listOfNotNull(
                                                Formatters.date(p.createdAt),
                                                p.referenceNo.takeIf { it.isNotBlank() }?.let { "Bill: $it" }
                                            ).joinToString(" • "),
                                            style = MaterialTheme.typography.labelSmall,
                                            color = CrsInkSecondary
                                        )
                                        if (p.notes.isNotBlank()) {
                                            Text(
                                                text = p.notes,
                                                style = MaterialTheme.typography.labelSmall,
                                                color = CrsInkSecondary
                                            )
                                        }
                                    }
                                    Column(horizontalAlignment = Alignment.End) {
                                        Text(
                                            text = Formatters.currency(p.totalCost, shopConfig.currencySymbol),
                                            style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily)
                                        )
                                        StatusPill(
                                            label = p.paymentStatus,
                                            tone = if (p.paymentStatus == "Paid") PillTone.SUCCESS else PillTone.WARNING
                                        )
                                    }
                                    IconButton(
                                        onClick = {
                                            editingPurchase = p
                                            showPurchaseSheet = true
                                        },
                                        modifier = Modifier.testTag("edit_purchase_${p.id}")
                                    ) {
                                        Icon(Icons.Default.Edit, contentDescription = "Edit purchase", tint = CrsBlack)
                                    }
                                    IconButton(onClick = { onDeletePurchase(p.id) }) {
                                        Icon(Icons.Default.DeleteOutline, contentDescription = "Delete purchase", tint = CrsCrimson)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            OperationsTab.EXPENSES -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        SectionHeader(
                            title = "Shop Expenses",
                            subtitle = "Total: ${Formatters.currency(expenses.sumOf { it.amount }, shopConfig.currencySymbol)}",
                            trailing = {
                                CrsPrimaryButton(
                                    text = "Add",
                                    icon = Icons.Default.Add,
                                    onClick = { showExpenseSheet = true }
                                )
                            }
                        )
                    }
                    if (expenses.isEmpty()) {
                        item {
                            EmptyStateView(
                                icon = Icons.Outlined.MoneyOff,
                                title = "No expenses recorded",
                                subtitle = "Track shop rent, electricity, salaries, tools, and transport costs.",
                                actionLabel = "Add Expense",
                                onAction = { showExpenseSheet = true }
                            )
                        }
                    } else {
                        items(expenses, key = { it.id }) { exp ->
                            CrsCard {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(14.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(exp.title, style = MaterialTheme.typography.titleSmall, color = CrsBlack)
                                        Text(
                                            text = "${exp.category} • ${exp.paymentMethod} • ${Formatters.date(exp.incurredAt)}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = CrsInkSecondary
                                        )
                                    }
                                    Text(
                                        text = Formatters.currency(exp.amount, shopConfig.currencySymbol),
                                        style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily),
                                        color = CrsCrimson
                                    )
                                    IconButton(onClick = { onDeleteExpense(exp.id) }) {
                                        Icon(Icons.Default.DeleteOutline, contentDescription = "Delete expense", tint = CrsCrimson)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            OperationsTab.SETTINGS -> {
                ShopSettingsPanel(
                    shopConfig = shopConfig,
                    adminSettings = adminSettings,
                    authorizedEmails = authorizedEmails,
                    currentAdminEmail = currentAdminEmail,
                    onSaveSettings = onSaveShopAndAdminSettings,
                    onAddAuthorizedEmail = onAddAuthorizedEmail,
                    onRemoveAuthorizedEmail = onRemoveAuthorizedEmail,
                    onShowMessage = onShowMessage
                )
            }
        }
    }

    if (showWaOrderSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(onDismissRequest = { showWaOrderSheet = false }, sheetState = sheetState, containerColor = CrsWhite) {
            var customerName by remember { mutableStateOf("") }
            var customerPhone by remember { mutableStateOf("") }
            var selectedProduct by remember { mutableStateOf<ProductItem?>(null) }
            var productName by remember { mutableStateOf("") }
            var brand by remember { mutableStateOf("") }
            var model by remember { mutableStateOf("") }
            var qtyStr by remember { mutableStateOf("1") }
            var priceStr by remember { mutableStateOf("") }
            var customerMessage by remember { mutableStateOf("") }
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Register WhatsApp Order", style = MaterialTheme.typography.headlineSmall)
                if (products.isNotEmpty()) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(products, key = { it.id }) { prod ->
                            FilterChip(
                                selected = selectedProduct?.id == prod.id,
                                onClick = {
                                    selectedProduct = prod
                                    productName = prod.name
                                    brand = prod.brand
                                    model = prod.model
                                    priceStr = prod.sellPrice.toString()
                                },
                                label = { Text(prod.name) }
                            )
                        }
                    }
                }
                CrsTextField(value = customerName, onValueChange = { customerName = it }, label = "Customer Name *")
                CrsTextField(value = customerPhone, onValueChange = { customerPhone = it }, label = "Customer Phone *", keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone))
                CrsTextField(value = productName, onValueChange = { productName = it }, label = "Product Name *")
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsTextField(value = brand, onValueChange = { brand = it }, label = "Brand", modifier = Modifier.weight(1f))
                    CrsTextField(value = model, onValueChange = { model = it }, label = "Model", modifier = Modifier.weight(1f))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsTextField(value = qtyStr, onValueChange = { qtyStr = it }, label = "Qty *", keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
                    CrsTextField(value = priceStr, onValueChange = { priceStr = it }, label = "Unit Price *", keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
                }
                CrsTextField(value = customerMessage, onValueChange = { customerMessage = it }, label = "Customer Message / Notes", singleLine = false)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsSecondaryButton("Cancel", { showWaOrderSheet = false }, Modifier.weight(1f))
                    CrsPrimaryButton(
                        text = "Save Order",
                        onClick = {
                            val qty = (qtyStr.toLongOrNull() ?: 1L).coerceAtLeast(1L)
                            val price = priceStr.toDoubleOrNull() ?: 0.0
                            if (customerName.isNotBlank() && productName.isNotBlank()) {
                                onSaveWhatsAppOrder(
                                    WhatsAppOrderItem(
                                        customerName = customerName.trim(),
                                        customerPhone = customerPhone.trim(),
                                        productId = selectedProduct?.id ?: "",
                                        productName = productName.trim(),
                                        brand = brand.trim(),
                                        model = model.trim(),
                                        quantity = qty,
                                        unitPrice = price,
                                        totalAmount = qty * price,
                                        customerMessage = customerMessage.trim(),
                                        status = "Confirmed"
                                    )
                                )
                                showWaOrderSheet = false
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }

    inspectedCustomer?.let { cust ->
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        val custInvoices = invoices.filter {
            it.customerId == cust.id || (cust.phone.isNotBlank() && it.customerPhone == cust.phone)
        }
        ModalBottomSheet(onDismissRequest = { inspectedCustomer = null }, sheetState = sheetState, containerColor = CrsWhite) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("${cust.name} • History", style = MaterialTheme.typography.headlineSmall)
                Text("${cust.phone}${if (cust.address.isNotBlank()) " • ${cust.address}" else ""}", style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                HorizontalDivider(color = CrsBorder)
                if (custInvoices.isEmpty()) {
                    Text("No invoices recorded for this customer yet.", style = MaterialTheme.typography.bodyMedium, color = CrsInkSecondary)
                } else {
                    custInvoices.forEach { inv ->
                        CrsCard {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column {
                                    Text(inv.invoiceNumber, style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily))
                                    Text(Formatters.date(inv.createdAt), style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                                }
                                Column(horizontalAlignment = Alignment.End) {
                                    Text(Formatters.currencyExact(inv.grandTotal, shopConfig.currencySymbol), style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily))
                                    StatusPill(inv.paymentStatus, if (inv.paymentStatus == "Paid") PillTone.SUCCESS else PillTone.WARNING)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCustomerSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(onDismissRequest = { showCustomerSheet = false }, sheetState = sheetState, containerColor = CrsWhite) {
            var name by remember { mutableStateOf("") }
            var phone by remember { mutableStateOf("") }
            var gstin by remember { mutableStateOf("") }
            var address by remember { mutableStateOf("") }
            Column(
                modifier = Modifier
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Add Customer", style = MaterialTheme.typography.headlineSmall)
                CrsTextField(value = name, onValueChange = { name = it }, label = "Full Name *")
                CrsTextField(value = phone, onValueChange = { phone = it }, label = "Phone *", keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone))
                CrsTextField(value = gstin, onValueChange = { gstin = it }, label = "GSTIN (Optional)")
                CrsTextField(value = address, onValueChange = { address = it }, label = "Address (Optional)")
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsSecondaryButton("Cancel", { showCustomerSheet = false }, Modifier.weight(1f))
                    CrsPrimaryButton(
                        text = "Save",
                        onClick = {
                            if (name.isNotBlank() && phone.isNotBlank()) {
                                onSaveCustomer(CustomerItem(name = name.trim(), phone = phone.trim(), gstin = gstin.trim(), address = address.trim()))
                                showCustomerSheet = false
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }

    if (showSupplierSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(onDismissRequest = { showSupplierSheet = false }, sheetState = sheetState, containerColor = CrsWhite) {
            var name by remember { mutableStateOf("") }
            var contact by remember { mutableStateOf("") }
            var phone by remember { mutableStateOf("") }
            var gstin by remember { mutableStateOf("") }
            Column(
                modifier = Modifier
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Add Supplier", style = MaterialTheme.typography.headlineSmall)
                CrsTextField(value = name, onValueChange = { name = it }, label = "Company / Distributor Name *")
                CrsTextField(value = contact, onValueChange = { contact = it }, label = "Contact Person")
                CrsTextField(value = phone, onValueChange = { phone = it }, label = "Phone *", keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone))
                CrsTextField(value = gstin, onValueChange = { gstin = it }, label = "GSTIN (Optional)")
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsSecondaryButton("Cancel", { showSupplierSheet = false }, Modifier.weight(1f))
                    CrsPrimaryButton(
                        text = "Save",
                        onClick = {
                            if (name.isNotBlank() && phone.isNotBlank()) {
                                onSaveSupplier(SupplierItem(name = name.trim(), contactPerson = contact.trim(), phone = phone.trim(), gstin = gstin.trim()))
                                showSupplierSheet = false
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }

    if (showPurchaseSheet) {
        val initialPurchase = editingPurchase
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = {
                showPurchaseSheet = false
                editingPurchase = null
            },
            sheetState = sheetState,
            containerColor = CrsWhite
        ) {
            var selectedSupplier by remember(initialPurchase) {
                mutableStateOf(suppliers.find { it.id == initialPurchase?.supplierId })
            }
            var supplierName by remember(initialPurchase) { mutableStateOf(initialPurchase?.supplierName ?: "") }
            var selectedProduct by remember(initialPurchase) {
                mutableStateOf(products.find { it.id == initialPurchase?.productId })
            }
            var productName by remember(initialPurchase) { mutableStateOf(initialPurchase?.productName ?: "") }
            var qtyStr by remember(initialPurchase) { mutableStateOf((initialPurchase?.quantity ?: 1L).toString()) }
            var costStr by remember(initialPurchase) {
                mutableStateOf(initialPurchase?.unitCost?.toString() ?: "")
            }
            var refNo by remember(initialPurchase) { mutableStateOf(initialPurchase?.referenceNo ?: "") }
            var status by remember(initialPurchase) { mutableStateOf(initialPurchase?.paymentStatus ?: "Paid") }
            var notes by remember(initialPurchase) { mutableStateOf(initialPurchase?.notes ?: "") }
            Column(
                modifier = Modifier
                    .verticalScroll(rememberScrollState())
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text(
                    text = if (initialPurchase == null) "Record Stock Purchase" else "Update Purchase Details",
                    style = MaterialTheme.typography.headlineSmall
                )
                if (suppliers.isNotEmpty()) {
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(suppliers, key = { it.id }) { s ->
                            FilterChip(
                                selected = selectedSupplier?.id == s.id,
                                onClick = {
                                    selectedSupplier = s
                                    supplierName = s.name
                                },
                                label = { Text(s.name) }
                            )
                        }
                    }
                }
                CrsTextField(value = supplierName, onValueChange = { supplierName = it }, label = "Supplier Name *")
                if (products.isNotEmpty()) {
                    Text("Link Inventory Product (Auto-syncs stock)", style = MaterialTheme.typography.labelMedium, color = CrsInkSecondary)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(products, key = { it.id }) { p ->
                            FilterChip(
                                selected = selectedProduct?.id == p.id,
                                onClick = {
                                    selectedProduct = p
                                    productName = p.name
                                    if (costStr.isBlank()) costStr = p.costPrice.toString()
                                },
                                label = { Text(p.name) }
                            )
                        }
                    }
                }
                CrsTextField(value = productName, onValueChange = { productName = it }, label = "Product / Item Name *")
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsTextField(value = qtyStr, onValueChange = { qtyStr = it }, label = "Qty *", keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
                    CrsTextField(value = costStr, onValueChange = { costStr = it }, label = "Unit Cost *", keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
                }
                CrsTextField(value = refNo, onValueChange = { refNo = it }, label = "Bill / Reference No.")
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("Paid", "Pending").forEach { st ->
                        FilterChip(selected = status == st, onClick = { status = st }, label = { Text(st) })
                    }
                }
                CrsTextField(value = notes, onValueChange = { notes = it }, label = "Purchase Notes (Optional)", singleLine = false)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsSecondaryButton(
                        text = "Cancel",
                        onClick = {
                            showPurchaseSheet = false
                            editingPurchase = null
                        },
                        modifier = Modifier.weight(1f)
                    )
                    CrsPrimaryButton(
                        text = if (initialPurchase == null) "Record Stock-In" else "Update Purchase",
                        onClick = {
                            val qty = qtyStr.toLongOrNull() ?: 0L
                            val cost = costStr.toDoubleOrNull() ?: 0.0
                            if (supplierName.isNotBlank() && productName.isNotBlank() && qty > 0L) {
                                val resolvedSupplierId = selectedSupplier?.id ?: initialPurchase?.supplierId ?: ""
                                val resolvedProductId = selectedProduct?.id ?: initialPurchase?.productId ?: ""
                                if (initialPurchase == null) {
                                    onRecordPurchase(resolvedSupplierId, supplierName.trim(), refNo.trim(), resolvedProductId, productName.trim(), qty, cost, status, notes.trim())
                                } else {
                                    onUpdatePurchase(
                                        initialPurchase.copy(
                                            supplierId = resolvedSupplierId,
                                            supplierName = supplierName.trim(),
                                            referenceNo = refNo.trim(),
                                            productId = resolvedProductId,
                                            productName = productName.trim(),
                                            quantity = qty,
                                            unitCost = cost,
                                            totalCost = qty * cost,
                                            paymentStatus = status,
                                            notes = notes.trim()
                                        )
                                    )
                                }
                                showPurchaseSheet = false
                                editingPurchase = null
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }

    if (showExpenseSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(onDismissRequest = { showExpenseSheet = false }, sheetState = sheetState, containerColor = CrsWhite) {
            var title by remember { mutableStateOf("") }
            var category by remember { mutableStateOf("Rent & Utilities") }
            var amountStr by remember { mutableStateOf("") }
            var method by remember { mutableStateOf("Cash") }
            Column(
                modifier = Modifier
                    .navigationBarsPadding()
                    .padding(horizontal = 20.dp)
                    .padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("Add Expense", style = MaterialTheme.typography.headlineSmall)
                CrsTextField(value = title, onValueChange = { title = it }, label = "Expense Title *")
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("Rent & Utilities", "Staff Salary", "Repair Tools", "Marketing", "Misc")) { cat ->
                        FilterChip(selected = category == cat, onClick = { category = cat }, label = { Text(cat) })
                    }
                }
                CrsTextField(value = amountStr, onValueChange = { amountStr = it }, label = "Amount *", keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("Cash", "Bank", "Card").forEach { m ->
                        FilterChip(selected = method == m, onClick = { method = m }, label = { Text(m) })
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsSecondaryButton("Cancel", { showExpenseSheet = false }, Modifier.weight(1f))
                    CrsPrimaryButton(
                        text = "Save Expense",
                        onClick = {
                            val amt = amountStr.toDoubleOrNull() ?: 0.0
                            if (title.isNotBlank() && amt > 0) {
                                onSaveExpense(ExpenseItem(title = title.trim(), category = category, amount = amt, paymentMethod = method))
                                showExpenseSheet = false
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }
}

@Composable
private fun ShopSettingsPanel(
    shopConfig: PublicShopConfig,
    adminSettings: AdminPrivateSettings,
    authorizedEmails: List<AuthorizedEmailItem>,
    currentAdminEmail: String,
    onSaveSettings: (PublicShopConfig, AdminPrivateSettings) -> Unit,
    onAddAuthorizedEmail: (String) -> Unit,
    onRemoveAuthorizedEmail: (String) -> Unit,
    onShowMessage: (String) -> Unit
) {
    var shopName by remember(shopConfig) { mutableStateOf(shopConfig.shopName) }
    var tagline by remember(shopConfig) { mutableStateOf(shopConfig.tagline) }
    var whatsapp by remember(shopConfig) { mutableStateOf(shopConfig.whatsappNumber) }
    var phone by remember(shopConfig) { mutableStateOf(shopConfig.phone) }
    var email by remember(adminSettings) { mutableStateOf(adminSettings.email) }
    var address by remember(shopConfig) { mutableStateOf(shopConfig.address) }
    var gstin by remember(adminSettings) { mutableStateOf(adminSettings.gstin) }
    var defaultGst by remember(adminSettings) { mutableStateOf(adminSettings.defaultGstRate.toString()) }
    var gstByDefault by remember(adminSettings) { mutableStateOf(adminSettings.gstByDefault) }
    var currency by remember(shopConfig) { mutableStateOf(shopConfig.currencySymbol) }
    var footer by remember(shopConfig) { mutableStateOf(shopConfig.invoiceFooter) }

    var newAdminEmail by remember { mutableStateOf("") }
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var isSharingApk by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        SectionHeader(
            title = "Shop Settings",
            subtitle = "CRS Shopping Centre identity, WhatsApp number & invoice defaults"
        )

        CrsCard {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                CrsTextField(value = shopName, onValueChange = { shopName = it }, label = "Shop Name")
                CrsTextField(value = tagline, onValueChange = { tagline = it }, label = "Storefront Tagline")
                CrsTextField(
                    value = whatsapp,
                    onValueChange = { whatsapp = it },
                    label = "WhatsApp Business Number (with country code)",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
                )
                CrsTextField(value = phone, onValueChange = { phone = it }, label = "Display Phone")
                CrsTextField(value = email, onValueChange = { email = it }, label = "Private Business Contact Email")
                CrsTextField(value = address, onValueChange = { address = it }, label = "Shop Address", singleLine = false)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsTextField(value = gstin, onValueChange = { gstin = it }, label = "Shop GSTIN (Optional)", modifier = Modifier.weight(1.4f))
                    CrsTextField(value = currency, onValueChange = { currency = it }, label = "Currency", modifier = Modifier.weight(0.6f))
                }
                CrsTextField(
                    value = defaultGst,
                    onValueChange = { defaultGst = it },
                    label = "Default GST Rate (%)",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Enable GST on new bills by default", style = MaterialTheme.typography.bodyMedium)
                    Switch(
                        checked = gstByDefault,
                        onCheckedChange = { gstByDefault = it },
                        colors = SwitchDefaults.colors(checkedTrackColor = CrsBlack, checkedThumbColor = CrsWhite)
                    )
                }
                CrsTextField(value = footer, onValueChange = { footer = it }, label = "Invoice Footer Note", singleLine = false)
                CrsPrimaryButton(
                    text = "Save Shop Settings",
                    onClick = {
                        onSaveSettings(
                            PublicShopConfig(
                                shopName = shopName.ifBlank { "CRS Shopping Centre" },
                                tagline = tagline,
                                whatsappNumber = whatsapp.ifBlank { "919943293140" },
                                phone = phone,
                                address = address,
                                currencySymbol = currency.ifBlank { "₹" },
                                invoiceFooter = footer
                            ),
                            AdminPrivateSettings(
                                email = email,
                                gstin = gstin,
                                defaultGstRate = defaultGst.toDoubleOrNull() ?: 18.0,
                                gstByDefault = gstByDefault
                            )
                        )
                    },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        CrsCard {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Authorized Admin Emails", style = MaterialTheme.typography.titleMedium, color = CrsBlack)
                Text(
                    text = "Signed in as: $currentAdminEmail. Add owner/staff Google emails below to allow admin dashboard access.",
                    style = MaterialTheme.typography.bodySmall,
                    color = CrsInkSecondary
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    CrsTextField(
                        value = newAdminEmail,
                        onValueChange = { newAdminEmail = it },
                        label = "Authorize Admin Email",
                        placeholder = "owner@example.com",
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        modifier = Modifier.weight(1f)
                    )
                    CrsPrimaryButton(
                        text = "Add",
                        onClick = {
                            if (newAdminEmail.contains("@")) {
                                onAddAuthorizedEmail(newAdminEmail)
                                newAdminEmail = ""
                            } else {
                                onShowMessage("Enter a valid email address.")
                            }
                        }
                    )
                }
                authorizedEmails.forEach { item ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(item.email, style = MaterialTheme.typography.bodyMedium)
                        IconButton(onClick = { onRemoveAuthorizedEmail(item.email) }) {
                            Icon(Icons.Default.DeleteOutline, contentDescription = "Remove authorized email", tint = CrsCrimson)
                        }
                    }
                }
                Spacer(Modifier.height(4.dp))
            }
        }

        CrsCard {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "Direct APK & Firebase Sync",
                        style = MaterialTheme.typography.titleMedium,
                        color = CrsBlack
                    )
                    StatusPill(label = "Direct APK", tone = PillTone.SUCCESS)
                }
                Text(
                    text = "This app uses Firebase Cloud Firestore & Auth for live online product management, inventory, orders, invoices, and service tracking, and installs directly as an Android APK with no Play Store fee.",
                    style = MaterialTheme.typography.bodySmall,
                    color = CrsInkSecondary
                )
                Text(
                    text = "Package: ${BuildConfig.APPLICATION_ID} • Version ${BuildConfig.VERSION_NAME}",
                    style = MaterialTheme.typography.labelSmall.copy(fontFamily = CrsMonoFamily),
                    color = CrsInkSecondary
                )
                CrsSecondaryButton(
                    text = if (isSharingApk) "Preparing APK..." else "Share App APK",
                    icon = Icons.Default.Share,
                    enabled = !isSharingApk,
                    onClick = {
                        isSharingApk = true
                        scope.launch {
                            val prepared = ApkShareHelper.prepareShareableApk(context)
                            isSharingApk = false
                            prepared.onSuccess { apkFile ->
                                ApkShareHelper.launchApkShareSheet(
                                    context = context,
                                    apkFile = apkFile,
                                    shopName = shopConfig.shopName
                                ).onFailure { err ->
                                    onShowMessage(err.localizedMessage ?: "Unable to open APK share chooser.")
                                }
                            }.onFailure { err ->
                                onShowMessage(err.localizedMessage ?: "Unable to prepare APK file.")
                            }
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("share_apk_button")
                )
            }
        }
    }
}
