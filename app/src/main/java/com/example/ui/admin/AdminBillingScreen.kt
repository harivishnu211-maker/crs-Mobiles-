package com.example.ui.admin

import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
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
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.automirrored.outlined.ReceiptLong
import androidx.compose.material3.AlertDialog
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
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.model.AdminPrivateSettings
import com.example.data.model.CustomerItem
import com.example.data.model.InvoiceItem
import com.example.data.model.ProductItem
import com.example.data.model.PublicShopConfig
import com.example.data.remote.InvoiceLineDraft
import com.example.ui.components.CrsCard
import com.example.ui.components.CrsLogoBadge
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
import com.example.ui.theme.CrsEmerald
import com.example.ui.theme.CrsInkSecondary
import com.example.ui.theme.CrsMonoFamily
import com.example.ui.theme.CrsSurfaceSubtle
import com.example.ui.theme.CrsWhite
import com.example.util.Formatters
import com.example.util.PdfInvoiceGenerator
import com.example.util.WhatsAppHelper

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminBillingScreen(
    invoices: List<InvoiceItem>,
    products: List<ProductItem>,
    customers: List<CustomerItem>,
    shopConfig: PublicShopConfig,
    adminSettings: AdminPrivateSettings,
    onCreateInvoice: (
        customerId: String,
        customerName: String,
        customerPhone: String,
        customerGstin: String,
        gstEnabled: Boolean,
        discount: Double,
        amountReceived: Double,
        paymentReceivedDate: String,
        paymentNotes: String,
        warrantyDetails: String,
        notes: String,
        lines: List<InvoiceLineDraft>,
        onCreated: (InvoiceItem) -> Unit
    ) -> Unit,
    onUpdatePaymentRecord: (
        invoiceId: String,
        grandTotal: Double,
        amountReceived: Double,
        paymentReceivedDate: String,
        paymentNotes: String
    ) -> Unit,
    onDeleteInvoice: (String) -> Unit,
    onShowMessage: (String) -> Unit
) {
    val context = LocalContext.current
    var showCreateSheet by remember { mutableStateOf(false) }
    var previewInvoice by remember { mutableStateOf<InvoiceItem?>(null) }
    var editingPaymentInvoice by remember { mutableStateOf<InvoiceItem?>(null) }
    var invoiceToDelete by remember { mutableStateOf<InvoiceItem?>(null) }
    var filterMode by remember { mutableStateOf("All") }

    val filtered = remember(invoices, filterMode) {
        when (filterMode) {
            "Paid" -> invoices.filter { it.paymentStatus == "Paid" }
            "Balance Due" -> invoices.filter { it.outstandingBalance > 0.01 || it.paymentStatus != "Paid" }
            "GST" -> invoices.filter { it.gstEnabled }
            else -> invoices
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            SectionHeader(
                title = "Sales & Digital Invoices",
                subtitle = "PDF preview, download & WhatsApp sharing (No print workflow)",
                trailing = {
                    CrsPrimaryButton(
                        text = "New Sale",
                        icon = Icons.Default.Add,
                        onClick = { showCreateSheet = true },
                        modifier = Modifier.testTag("new_invoice_button")
                    )
                }
            )
        }

        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(listOf("All", "Paid", "Balance Due", "GST")) { mode ->
                    FilterChip(
                        selected = filterMode == mode,
                        onClick = { filterMode = mode },
                        label = { Text(mode) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = CrsBlack,
                            selectedLabelColor = CrsWhite
                        )
                    )
                }
            }
        }

        if (filtered.isEmpty()) {
            item {
                EmptyStateView(
                    icon = Icons.AutoMirrored.Outlined.ReceiptLong,
                    title = "No digital invoices yet",
                    subtitle = "Register a confirmed sale to generate a unique PDF invoice, track manual payments received, and share directly on WhatsApp.",
                    actionLabel = "Register First Sale",
                    onAction = { showCreateSheet = true }
                )
            }
        } else {
            items(filtered, key = { it.id }) { inv ->
                val tone = when (inv.paymentStatus) {
                    "Paid" -> PillTone.SUCCESS
                    "Partial" -> PillTone.WARNING
                    else -> PillTone.DANGER
                }
                CrsCard {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    Text(
                                        text = inv.invoiceNumber,
                                        style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily),
                                        color = CrsBlack
                                    )
                                    StatusPill(
                                        label = if (inv.gstEnabled) "GST" else "Digital",
                                        tone = if (inv.gstEnabled) PillTone.DARK else PillTone.NEUTRAL
                                    )
                                }
                                Text(
                                    text = "${inv.customerName}${if (inv.customerPhone.isNotBlank()) " (${inv.customerPhone})" else ""} • ${Formatters.dateTime(inv.createdAt)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = CrsInkSecondary
                                )
                            }
                            Column(horizontalAlignment = Alignment.End) {
                                Text(
                                    text = Formatters.currencyExact(inv.grandTotal, shopConfig.currencySymbol),
                                    style = MaterialTheme.typography.titleMedium.copy(fontFamily = CrsMonoFamily),
                                    color = CrsBlack
                                )
                                StatusPill(label = inv.paymentStatus, tone = tone)
                            }
                        }

                        Text(
                            text = inv.items.joinToString(", ") { item ->
                                val bm = listOf(item.brand, item.model).filter { it.isNotBlank() }.joinToString(" ")
                                if (bm.isNotBlank()) "${item.productName} ($bm) ×${item.quantity}" else "${item.productName} ×${item.quantity}"
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = CrsInkSecondary
                        )

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(MaterialTheme.shapes.small)
                                .background(CrsSurfaceSubtle)
                                .padding(10.dp),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "Received: ${Formatters.currencyExact(inv.amountReceived, shopConfig.currencySymbol)}",
                                style = MaterialTheme.typography.labelMedium.copy(fontFamily = CrsMonoFamily),
                                color = CrsEmerald
                            )
                            Text(
                                text = "Due: ${Formatters.currencyExact(inv.outstandingBalance, shopConfig.currencySymbol)}",
                                style = MaterialTheme.typography.labelMedium.copy(fontFamily = CrsMonoFamily),
                                color = if (inv.outstandingBalance > 0.01) CrsCrimson else CrsInkSecondary
                            )
                        }

                        if (inv.warrantyDetails.isNotBlank()) {
                            Text(
                                text = "Warranty: ${inv.warrantyDetails}",
                                style = MaterialTheme.typography.labelSmall,
                                color = CrsInkSecondary
                            )
                        }

                        HorizontalDivider(color = CrsBorder)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            CrsSecondaryButton(
                                text = "Preview",
                                icon = Icons.Default.Visibility,
                                onClick = { previewInvoice = inv },
                                modifier = Modifier.weight(1f)
                            )
                            CrsSecondaryButton(
                                text = "Save PDF",
                                icon = Icons.Default.Download,
                                onClick = {
                                    val path = PdfInvoiceGenerator.downloadInvoicePdf(context, shopConfig, adminSettings, inv)
                                    onShowMessage(
                                        if (path != null) "Saved to $path" else "Failed to download PDF."
                                    )
                                },
                                modifier = Modifier.weight(1f)
                            )
                            CrsPrimaryButton(
                                text = "WhatsApp PDF",
                                icon = Icons.Default.Share,
                                onClick = {
                                    val uri = PdfInvoiceGenerator.generateInvoicePdf(context, shopConfig, adminSettings, inv)
                                    if (uri != null) {
                                        val shared = WhatsAppHelper.sharePdfToWhatsApp(context, uri, inv, shopConfig)
                                        if (!shared) onShowMessage("WhatsApp not found; invoice summary copied.")
                                    } else {
                                        onShowMessage("Failed to generate PDF.")
                                    }
                                },
                                modifier = Modifier.weight(1.15f)
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            TextButton(onClick = { editingPaymentInvoice = inv }) {
                                Icon(Icons.Default.Edit, contentDescription = null, modifier = Modifier.size(16.dp), tint = CrsBlack)
                                Spacer(Modifier.width(6.dp))
                                Text("Update Payment Record", color = CrsBlack)
                            }
                            Row {
                                IconButton(
                                    onClick = {
                                        val msg = WhatsAppHelper.buildInvoiceMessage(shopConfig, inv)
                                        val target = inv.customerPhone.ifBlank { shopConfig.whatsappNumber }
                                        val opened = WhatsAppHelper.openWhatsAppChat(context, target, msg)
                                        if (!opened) onShowMessage("Invoice text copied to clipboard.")
                                    }
                                ) {
                                    Icon(Icons.AutoMirrored.Filled.Chat, contentDescription = "Send text on WhatsApp", tint = CrsBlack)
                                }
                                IconButton(onClick = { invoiceToDelete = inv }) {
                                    Icon(Icons.Default.DeleteOutline, contentDescription = "Delete invoice", tint = CrsCrimson)
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreateSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = { showCreateSheet = false },
            sheetState = sheetState,
            containerColor = CrsWhite
        ) {
            NewInvoiceSheet(
                products = products,
                customers = customers,
                shopConfig = shopConfig,
                adminSettings = adminSettings,
                onDismiss = { showCreateSheet = false },
                onSave = { cid, cName, cPhone, cGstin, gstOn, discount, amtRec, payDate, payNotes, warranty, notes, lines ->
                    onCreateInvoice(cid, cName, cPhone, cGstin, gstOn, discount, amtRec, payDate, payNotes, warranty, notes, lines) { created ->
                        showCreateSheet = false
                        previewInvoice = created
                        onShowMessage("Invoice ${created.invoiceNumber} saved permanently.")
                    }
                }
            )
        }
    }

    previewInvoice?.let { inv ->
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = { previewInvoice = null },
            sheetState = sheetState,
            containerColor = CrsWhite
        ) {
            InvoicePreviewSheet(
                invoice = inv,
                shopConfig = shopConfig,
                adminSettings = adminSettings,
                onOpenPdf = {
                    val uri = PdfInvoiceGenerator.generateInvoicePdf(context, shopConfig, adminSettings, inv)
                    if (uri == null || !PdfInvoiceGenerator.openPdfUri(context, uri)) {
                        onShowMessage("No PDF viewer available; use Save PDF or Share PDF on WhatsApp.")
                    }
                },
                onDownloadPdf = {
                    val path = PdfInvoiceGenerator.downloadInvoicePdf(context, shopConfig, adminSettings, inv)
                    onShowMessage(if (path != null) "Downloaded to $path" else "Download failed.")
                },
                onShareWhatsAppPdf = {
                    val uri = PdfInvoiceGenerator.generateInvoicePdf(context, shopConfig, adminSettings, inv)
                    if (uri != null) {
                        val shared = WhatsAppHelper.sharePdfToWhatsApp(context, uri, inv, shopConfig)
                        if (!shared) onShowMessage("WhatsApp not found; summary copied.")
                    }
                },
                onClose = { previewInvoice = null }
            )
        }
    }

    editingPaymentInvoice?.let { inv ->
        PaymentRecordDialog(
            invoice = inv,
            currencySymbol = shopConfig.currencySymbol,
            onDismiss = { editingPaymentInvoice = null },
            onSave = { amtRec, payDate, payNotes ->
                onUpdatePaymentRecord(inv.id, inv.grandTotal, amtRec, payDate, payNotes)
                editingPaymentInvoice = null
            }
        )
    }

    invoiceToDelete?.let { inv ->
        AlertDialog(
            onDismissRequest = { invoiceToDelete = null },
            containerColor = CrsWhite,
            title = { Text("Delete Invoice ${inv.invoiceNumber}?") },
            text = { Text("This permanently deletes this invoice from cloud records.") },
            confirmButton = {
                TextButton(
                    onClick = {
                        onDeleteInvoice(inv.id)
                        invoiceToDelete = null
                    }
                ) {
                    Text("Delete", color = CrsCrimson)
                }
            },
            dismissButton = {
                TextButton(onClick = { invoiceToDelete = null }) {
                    Text("Cancel", color = CrsBlack)
                }
            }
        )
    }
}

@Composable
private fun InvoicePreviewSheet(
    invoice: InvoiceItem,
    shopConfig: PublicShopConfig,
    adminSettings: AdminPrivateSettings,
    onOpenPdf: () -> Unit,
    onDownloadPdf: () -> Unit,
    onShareWhatsAppPdf: () -> Unit,
    onClose: () -> Unit
) {
    val sym = shopConfig.currencySymbol
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .navigationBarsPadding()
            .padding(horizontal = 20.dp)
            .padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                CrsLogoBadge(modifier = Modifier.size(44.dp))
                Column {
                    Text(shopConfig.shopName, style = MaterialTheme.typography.titleMedium, color = CrsBlack)
                    Text(shopConfig.address, style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                    Text("WhatsApp: +${WhatsAppHelper.sanitizePhone(shopConfig.whatsappNumber)}", style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
                }
            }
            StatusPill(
                label = if (invoice.gstEnabled) "TAX INVOICE" else "DIGITAL INVOICE",
                tone = PillTone.DARK
            )
        }

        HorizontalDivider(color = CrsBlack, thickness = 1.5.dp)

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Column {
                Text("BILLED TO", style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
                Text(invoice.customerName, style = MaterialTheme.typography.titleSmall, color = CrsBlack)
                if (invoice.customerPhone.isNotBlank()) {
                    Text(invoice.customerPhone, style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                }
                if (invoice.gstEnabled && invoice.customerGstin.isNotBlank()) {
                    Text("GSTIN: ${invoice.customerGstin}", style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
                }
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(invoice.invoiceNumber, style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily), color = CrsBlack)
                Text(Formatters.date(invoice.createdAt), style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                if (invoice.gstEnabled && adminSettings.gstin.isNotBlank()) {
                    Text("Shop GSTIN: ${adminSettings.gstin}", style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
                }
            }
        }

        CrsCard(containerColor = CrsSurfaceSubtle) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                invoice.items.forEach { line ->
                    val bm = listOf(line.brand, line.model).filter { it.isNotBlank() }.joinToString(" ")
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(line.productName, style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold))
                            if (bm.isNotBlank()) {
                                Text(bm, style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
                            }
                            Text(
                                text = "Qty: ${line.quantity} × ${Formatters.currencyExact(line.unitPrice, sym)}",
                                style = MaterialTheme.typography.bodySmall,
                                color = CrsInkSecondary
                            )
                        }
                        Text(
                            text = Formatters.currencyExact(line.lineTotal, sym),
                            style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily)
                        )
                    }
                    HorizontalDivider(color = CrsBorder)
                }

                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Subtotal", style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                    Text(Formatters.currencyExact(invoice.subtotal, sym), style = MaterialTheme.typography.bodySmall.copy(fontFamily = CrsMonoFamily))
                }
                if (invoice.gstEnabled && invoice.gstAmount > 0) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("GST", style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                        Text(Formatters.currencyExact(invoice.gstAmount, sym), style = MaterialTheme.typography.bodySmall.copy(fontFamily = CrsMonoFamily))
                    }
                }
                if (invoice.discount > 0) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Discount", style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                        Text("-${Formatters.currencyExact(invoice.discount, sym)}", style = MaterialTheme.typography.bodySmall.copy(fontFamily = CrsMonoFamily))
                    }
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Total Amount", style = MaterialTheme.typography.titleMedium, color = CrsBlack)
                    Text(Formatters.currencyExact(invoice.grandTotal, sym), style = MaterialTheme.typography.titleMedium.copy(fontFamily = CrsMonoFamily))
                }
                HorizontalDivider(color = CrsBorder)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Amount Received", style = MaterialTheme.typography.bodySmall, color = CrsEmerald)
                    Text(Formatters.currencyExact(invoice.amountReceived, sym), style = MaterialTheme.typography.bodySmall.copy(fontFamily = CrsMonoFamily), color = CrsEmerald)
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Outstanding Balance", style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                    Text(Formatters.currencyExact(invoice.outstandingBalance, sym), style = MaterialTheme.typography.bodySmall.copy(fontFamily = CrsMonoFamily))
                }
                if (invoice.warrantyDetails.isNotBlank()) {
                    Text("Warranty: ${invoice.warrantyDetails}", style = MaterialTheme.typography.labelMedium, color = CrsBlack)
                }
                if (invoice.paymentReceivedDate.isNotBlank()) {
                    Text("Payment Date: ${invoice.paymentReceivedDate}", style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
                }
                if (invoice.paymentNotes.isNotBlank()) {
                    Text("Payment Note: ${invoice.paymentNotes}", style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
                }
            }
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            CrsSecondaryButton(
                text = "Open PDF",
                icon = Icons.Default.PictureAsPdf,
                onClick = onOpenPdf,
                modifier = Modifier.weight(1f)
            )
            CrsSecondaryButton(
                text = "Download",
                icon = Icons.Default.Download,
                onClick = onDownloadPdf,
                modifier = Modifier.weight(1f)
            )
        }
        CrsPrimaryButton(
            text = "Share PDF via WhatsApp",
            icon = Icons.Default.Share,
            onClick = onShareWhatsAppPdf,
            modifier = Modifier
                .fillMaxWidth()
                .testTag("preview_share_pdf_whatsapp")
        )
        TextButton(onClick = onClose, modifier = Modifier.align(Alignment.CenterHorizontally)) {
            Text("Close Preview", color = CrsInkSecondary)
        }
    }
}

@Composable
private fun PaymentRecordDialog(
    invoice: InvoiceItem,
    currencySymbol: String,
    onDismiss: () -> Unit,
    onSave: (Double, String, String) -> Unit
) {
    var receivedStr by remember { mutableStateOf(invoice.amountReceived.toString()) }
    var dateStr by remember {
        mutableStateOf(invoice.paymentReceivedDate.ifBlank { Formatters.date(System.currentTimeMillis()) })
    }
    var notesStr by remember { mutableStateOf(invoice.paymentNotes) }

    val received = (receivedStr.toDoubleOrNull() ?: 0.0).coerceIn(0.0, invoice.grandTotal)
    val balance = (invoice.grandTotal - received).coerceAtLeast(0.0)

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = CrsWhite,
        title = { Text("Payment Record • ${invoice.invoiceNumber}") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Manual business ledger record (Total: ${Formatters.currencyExact(invoice.grandTotal, currencySymbol)})",
                    style = MaterialTheme.typography.bodySmall,
                    color = CrsInkSecondary
                )
                CrsTextField(
                    value = receivedStr,
                    onValueChange = { receivedStr = it },
                    label = "Amount Received ($currencySymbol)",
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal)
                )
                Text(
                    text = "Outstanding Balance: ${Formatters.currencyExact(balance, currencySymbol)}",
                    style = MaterialTheme.typography.labelMedium.copy(fontFamily = CrsMonoFamily),
                    color = if (balance > 0.01) CrsCrimson else CrsEmerald
                )
                CrsTextField(
                    value = dateStr,
                    onValueChange = { dateStr = it },
                    label = "Payment Received Date"
                )
                CrsTextField(
                    value = notesStr,
                    onValueChange = { notesStr = it },
                    label = "Payment Notes (Optional)",
                    singleLine = false
                )
            }
        },
        confirmButton = {
            TextButton(onClick = { onSave(received, dateStr, notesStr) }) {
                Text("Save Record", color = CrsBlack)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel", color = CrsInkSecondary)
            }
        }
    )
}

@Composable
private fun NewInvoiceSheet(
    products: List<ProductItem>,
    customers: List<CustomerItem>,
    shopConfig: PublicShopConfig,
    adminSettings: AdminPrivateSettings,
    onDismiss: () -> Unit,
    onSave: (
        customerId: String,
        customerName: String,
        customerPhone: String,
        customerGstin: String,
        gstEnabled: Boolean,
        discount: Double,
        amountReceived: Double,
        paymentReceivedDate: String,
        paymentNotes: String,
        warrantyDetails: String,
        notes: String,
        lines: List<InvoiceLineDraft>
    ) -> Unit
) {
    var selectedCustomer by remember { mutableStateOf<CustomerItem?>(null) }
    var customerName by remember { mutableStateOf("") }
    var customerPhone by remember { mutableStateOf("") }
    var customerGstin by remember { mutableStateOf("") }
    var gstEnabled by remember { mutableStateOf(adminSettings.gstByDefault) }
    var discountStr by remember { mutableStateOf("0") }
    var amountReceivedStr by remember { mutableStateOf("") }
    var paymentDateStr by remember { mutableStateOf(Formatters.date(System.currentTimeMillis())) }
    var paymentNotes by remember { mutableStateOf("") }
    var warrantyDetails by remember { mutableStateOf("1 Year Brand Warranty") }
    var notes by remember { mutableStateOf("") }

    var customItemName by remember { mutableStateOf("") }
    var customItemBrandModel by remember { mutableStateOf("") }
    var customItemPrice by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val lines = remember { mutableStateListOf<InvoiceLineDraft>() }

    val subtotal = lines.sumOf { it.unitPrice * it.quantity }
    val gstTotal = if (gstEnabled) lines.sumOf { (it.unitPrice * it.quantity) * it.gstRate / 100.0 } else 0.0
    val discount = discountStr.toDoubleOrNull() ?: 0.0
    val grandTotal = (subtotal + gstTotal - discount).coerceAtLeast(0.0)
    val amountReceived = (amountReceivedStr.toDoubleOrNull() ?: grandTotal).coerceIn(0.0, grandTotal)
    val balanceDue = (grandTotal - amountReceived).coerceAtLeast(0.0)

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .navigationBarsPadding()
            .padding(horizontal = 20.dp)
            .padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Register Sale & Invoice", style = MaterialTheme.typography.headlineSmall, color = CrsBlack)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("GST", style = MaterialTheme.typography.labelMedium)
                Switch(
                    checked = gstEnabled,
                    onCheckedChange = { gstEnabled = it },
                    colors = SwitchDefaults.colors(checkedTrackColor = CrsBlack, checkedThumbColor = CrsWhite),
                    modifier = Modifier.testTag("toggle_gst_switch")
                )
            }
        }

        if (customers.isNotEmpty()) {
            Text("Quick Pick Customer", style = MaterialTheme.typography.labelMedium, color = CrsInkSecondary)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(customers, key = { it.id }) { cust ->
                    FilterChip(
                        selected = selectedCustomer?.id == cust.id,
                        onClick = {
                            if (selectedCustomer?.id == cust.id) {
                                selectedCustomer = null
                            } else {
                                selectedCustomer = cust
                                customerName = cust.name
                                customerPhone = cust.phone
                                customerGstin = cust.gstin
                            }
                        },
                        label = { Text(cust.name) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = CrsBlack,
                            selectedLabelColor = CrsWhite
                        )
                    )
                }
            }
        }

        CrsTextField(value = customerName, onValueChange = { customerName = it }, label = "Customer Name *")
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(
                value = customerPhone,
                onValueChange = { customerPhone = it },
                label = "Customer Phone",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
                modifier = Modifier.weight(1f)
            )
            if (gstEnabled) {
                CrsTextField(
                    value = customerGstin,
                    onValueChange = { customerGstin = it },
                    label = "Customer GSTIN",
                    modifier = Modifier.weight(1f)
                )
            }
        }

        HorizontalDivider(color = CrsBorder)
        Text("Add From Inventory", style = MaterialTheme.typography.labelMedium, color = CrsInkSecondary)
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(products.filter { it.stockQty > 0L }, key = { it.id }) { product ->
                FilterChip(
                    selected = lines.any { it.productId == product.id },
                    onClick = {
                        val idx = lines.indexOfFirst { it.productId == product.id }
                        if (idx >= 0) {
                            val existing = lines[idx]
                            if (existing.quantity < product.stockQty) {
                                lines[idx] = existing.copy(quantity = existing.quantity + 1L)
                            }
                        } else {
                            if (product.warrantyInfo.isNotBlank() && warrantyDetails == "1 Year Brand Warranty") {
                                warrantyDetails = product.warrantyInfo
                            }
                            lines.add(
                                InvoiceLineDraft(
                                    productId = product.id,
                                    productName = product.name,
                                    brand = product.brand,
                                    model = product.model,
                                    hsnSac = "8517",
                                    quantity = 1L,
                                    unitPrice = product.sellPrice,
                                    gstRate = product.gstRate
                                )
                            )
                        }
                    },
                    label = { Text("${product.name} (${product.stockQty})") }
                )
            }
        }

        // Custom / Manual Line Item
        CrsTextField(
            value = customItemName,
            onValueChange = { customItemName = it },
            label = "Custom Item / Service Name"
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            CrsTextField(
                value = customItemBrandModel,
                onValueChange = { customItemBrandModel = it },
                label = "Brand & Model",
                modifier = Modifier.weight(1.2f)
            )
            CrsTextField(
                value = customItemPrice,
                onValueChange = { customItemPrice = it },
                label = "Price",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(0.9f)
            )
            IconButton(
                onClick = {
                    val price = customItemPrice.toDoubleOrNull()
                    if (customItemName.isNotBlank() && price != null && price > 0) {
                        lines.add(
                            InvoiceLineDraft(
                                productId = "",
                                productName = customItemName.trim(),
                                brand = customItemBrandModel.trim(),
                                hsnSac = "8517",
                                quantity = 1L,
                                unitPrice = price,
                                gstRate = adminSettings.defaultGstRate
                            )
                        )
                        customItemName = ""
                        customItemBrandModel = ""
                        customItemPrice = ""
                    }
                },
                modifier = Modifier
                    .size(48.dp)
                    .clip(MaterialTheme.shapes.small)
                    .background(CrsBlack)
            ) {
                Icon(Icons.Default.Add, contentDescription = "Add custom item", tint = CrsWhite)
            }
        }

        if (lines.isNotEmpty()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(MaterialTheme.shapes.small)
                    .border(1.dp, CrsBorder, MaterialTheme.shapes.small)
                    .background(CrsSurfaceSubtle)
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                lines.forEachIndexed { index, line ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(line.productName, style = MaterialTheme.typography.titleSmall)
                            Text(
                                text = "Qty: ${line.quantity} × ${Formatters.currencyExact(line.unitPrice, shopConfig.currencySymbol)}" +
                                    if (gstEnabled) " + ${line.gstRate.toInt()}% GST" else "",
                                style = MaterialTheme.typography.bodySmall,
                                color = CrsInkSecondary
                            )
                        }
                        IconButton(onClick = { lines.removeAt(index) }) {
                            Icon(Icons.Default.DeleteOutline, contentDescription = "Remove line", tint = CrsCrimson)
                        }
                    }
                }
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(
                value = discountStr,
                onValueChange = { discountStr = it },
                label = "Discount (${shopConfig.currencySymbol})",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(1f)
            )
            CrsTextField(
                value = warrantyDetails,
                onValueChange = { warrantyDetails = it },
                label = "Warranty Details",
                modifier = Modifier.weight(1.3f)
            )
        }

        HorizontalDivider(color = CrsBorder)
        Text("Manual Business Payment Record", style = MaterialTheme.typography.titleSmall, color = CrsBlack)

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(
                value = amountReceivedStr,
                onValueChange = { amountReceivedStr = it },
                label = "Amount Received",
                placeholder = Formatters.currencyExact(grandTotal, ""),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(1f)
            )
            CrsTextField(
                value = paymentDateStr,
                onValueChange = { paymentDateStr = it },
                label = "Received Date",
                modifier = Modifier.weight(1f)
            )
        }
        CrsTextField(
            value = paymentNotes,
            onValueChange = { paymentNotes = it },
            label = "Payment Notes (Optional)",
            placeholder = "e.g. Cash settled at counter, part advance"
        )
        CrsTextField(
            value = notes,
            onValueChange = { notes = it },
            label = "Invoice Note (Optional)"
        )

        CrsCard(containerColor = CrsSurfaceSubtle) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Subtotal", style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                    Text(Formatters.currencyExact(subtotal, shopConfig.currencySymbol), style = MaterialTheme.typography.bodySmall.copy(fontFamily = CrsMonoFamily))
                }
                if (gstEnabled) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("CGST + SGST", style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                        Text(Formatters.currencyExact(gstTotal, shopConfig.currencySymbol), style = MaterialTheme.typography.bodySmall.copy(fontFamily = CrsMonoFamily))
                    }
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Sale Total", style = MaterialTheme.typography.titleMedium, color = CrsBlack)
                    Text(
                        text = Formatters.currencyExact(grandTotal, shopConfig.currencySymbol),
                        style = MaterialTheme.typography.titleMedium.copy(fontFamily = CrsMonoFamily),
                        color = CrsBlack
                    )
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Outstanding Balance", style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                    Text(
                        text = Formatters.currencyExact(balanceDue, shopConfig.currencySymbol),
                        style = MaterialTheme.typography.labelMedium.copy(fontFamily = CrsMonoFamily),
                        color = if (balanceDue > 0.01) CrsCrimson else CrsEmerald
                    )
                }
            }
        }

        if (!errorMsg.isNullOrBlank()) {
            Text(errorMsg!!, style = MaterialTheme.typography.bodySmall, color = CrsCrimson)
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsSecondaryButton(text = "Cancel", onClick = onDismiss, modifier = Modifier.weight(1f))
            CrsPrimaryButton(
                text = "Save Digital Invoice",
                onClick = {
                    if (lines.isEmpty()) {
                        errorMsg = "Add at least one product or service item."
                        return@CrsPrimaryButton
                    }
                    onSave(
                        selectedCustomer?.id ?: "",
                        customerName.ifBlank { "Walk-in Customer" },
                        customerPhone.trim(),
                        customerGstin.trim(),
                        gstEnabled,
                        discount,
                        amountReceived,
                        paymentDateStr.trim(),
                        paymentNotes.trim(),
                        warrantyDetails.trim(),
                        notes.trim(),
                        lines.toList()
                    )
                },
                modifier = Modifier
                    .weight(1f)
                    .testTag("submit_invoice_button")
            )
        }
    }
}
