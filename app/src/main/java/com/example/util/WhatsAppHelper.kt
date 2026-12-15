package com.example.util

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import com.example.data.model.InvoiceItem
import com.example.data.model.ProductItem
import com.example.data.model.PublicShopConfig
import com.example.data.model.RepairTicketItem

data class CartItem(
    val product: ProductItem,
    val quantity: Long
)

object WhatsAppHelper {
    const val DEFAULT_WHATSAPP_NUMBER = "919943293140"

    fun sanitizePhone(raw: String): String {
        val digits = raw.filter { it.isDigit() }
        if (digits.isEmpty()) return DEFAULT_WHATSAPP_NUMBER
        return if (digits.length == 10) "91$digits" else digits
    }

    fun buildSingleProductOrderMessage(
        shop: PublicShopConfig,
        product: ProductItem,
        quantity: Long,
        customerName: String,
        customerPhone: String,
        enquiryMessage: String
    ): String {
        val sym = shop.currencySymbol
        val brandModel = listOf(product.brand, product.model).filter { it.isNotBlank() }.joinToString(" ")
        val lineTotal = product.sellPrice * quantity
        val sb = StringBuilder()
        sb.append("*Order Enquiry — ${shop.shopName}*\n")
        sb.append("------------------------\n")
        sb.append("Customer Name: ${customerName.trim()}\n")
        sb.append("Phone Number: ${customerPhone.trim()}\n")
        sb.append("Product: ${product.name}\n")
        if (brandModel.isNotBlank()) {
            sb.append("Brand & Model: $brandModel\n")
        }
        sb.append("Quantity: $quantity\n")
        if (product.sellPrice > 0.0) {
            sb.append("Listed Price: ${Formatters.currency(product.sellPrice, sym)} each (Est. ${Formatters.currency(lineTotal, sym)})\n")
        } else {
            sb.append("Price: To be confirmed by shop\n")
        }
        if (enquiryMessage.isNotBlank()) {
            sb.append("Customer Message: ${enquiryMessage.trim()}\n")
        }
        sb.append("------------------------\n")
        sb.append("Note: Order is confirmed only after ${shop.shopName} responds.")
        return sb.toString()
    }

    fun buildCartOrderMessage(
        shop: PublicShopConfig,
        items: List<CartItem>,
        customerName: String,
        customerPhone: String,
        enquiryMessage: String
    ): String {
        val sym = shop.currencySymbol
        val sb = StringBuilder()
        sb.append("*Order Enquiry — ${shop.shopName}*\n")
        sb.append("------------------------\n")
        sb.append("Customer Name: ${customerName.trim()}\n")
        sb.append("Phone Number: ${customerPhone.trim()}\n\n")
        items.forEachIndexed { index, item ->
            val brandModel = listOf(item.product.brand, item.product.model).filter { it.isNotBlank() }.joinToString(" ")
            val lineTotal = item.product.sellPrice * item.quantity
            sb.append("${index + 1}. ${item.product.name}")
            if (brandModel.isNotBlank()) sb.append(" ($brandModel)")
            sb.append("\n   Qty: ${item.quantity} × ${Formatters.currency(item.product.sellPrice, sym)} = ${Formatters.currency(lineTotal, sym)}\n")
        }
        val total = items.sumOf { it.product.sellPrice * it.quantity }
        sb.append("------------------------\n")
        sb.append("*Estimated Total: ${Formatters.currency(total, sym)}*\n")
        if (enquiryMessage.isNotBlank()) {
            sb.append("Customer Message: ${enquiryMessage.trim()}\n")
        }
        sb.append("\nNote: Order is confirmed only after ${shop.shopName} responds.")
        return sb.toString()
    }

    fun buildServiceRequestMessage(
        shop: PublicShopConfig,
        customerName: String,
        customerPhone: String,
        brand: String,
        model: String,
        issue: String
    ): String {
        return buildString {
            append("*Mobile Service Enquiry — ${shop.shopName}*\n")
            append("------------------------\n")
            append("Customer Name: ${customerName.trim()}\n")
            append("Phone Number: ${customerPhone.trim()}\n")
            append("Device: ${brand.trim()} ${model.trim()}\n")
            append("Issue: ${issue.trim()}\n")
            append("------------------------\n")
            append("Please confirm repair availability & estimate.")
        }
    }

    fun buildInvoiceMessage(
        shop: PublicShopConfig,
        invoice: InvoiceItem
    ): String {
        val sym = shop.currencySymbol
        val sb = StringBuilder()
        sb.append("*${shop.shopName}*\n")
        sb.append(if (invoice.gstEnabled) "Tax Invoice: *${invoice.invoiceNumber}*\n" else "Digital Invoice: *${invoice.invoiceNumber}*\n")
        sb.append("Date: ${Formatters.date(invoice.createdAt)}\n")
        sb.append("Customer: ${invoice.customerName}")
        if (invoice.customerPhone.isNotBlank()) sb.append(" (${invoice.customerPhone})")
        sb.append("\n------------------------\n")
        invoice.items.forEach { item ->
            val bm = listOf(item.brand, item.model).filter { it.isNotBlank() }.joinToString(" ")
            sb.append("• ${item.productName}")
            if (bm.isNotBlank()) sb.append(" [$bm]")
            sb.append(" ×${item.quantity} — ${Formatters.currencyExact(item.lineTotal, sym)}\n")
        }
        sb.append("------------------------\n")
        sb.append("Subtotal: ${Formatters.currencyExact(invoice.subtotal, sym)}\n")
        if (invoice.gstEnabled && invoice.gstAmount > 0) {
            sb.append("GST: ${Formatters.currencyExact(invoice.gstAmount, sym)}\n")
        }
        if (invoice.discount > 0) {
            sb.append("Discount: -${Formatters.currencyExact(invoice.discount, sym)}\n")
        }
        sb.append("*Total Amount: ${Formatters.currencyExact(invoice.grandTotal, sym)}*\n")
        sb.append("Amount Received: ${Formatters.currencyExact(invoice.amountReceived, sym)}\n")
        if (invoice.outstandingBalance > 0) {
            sb.append("Balance Due: ${Formatters.currencyExact(invoice.outstandingBalance, sym)}\n")
        }
        if (invoice.warrantyDetails.isNotBlank()) {
            sb.append("Warranty: ${invoice.warrantyDetails}\n")
        }
        if (shop.invoiceFooter.isNotBlank()) {
            sb.append("\n${shop.invoiceFooter}")
        }
        return sb.toString()
    }

    fun buildRepairUpdateMessage(
        shop: PublicShopConfig,
        repair: RepairTicketItem
    ): String {
        val sym = shop.currencySymbol
        val sb = StringBuilder()
        sb.append("*${shop.shopName} — Service Update*\n")
        sb.append("Ticket: *${repair.ticketNumber}*\n")
        sb.append("Device: ${repair.deviceBrand} ${repair.deviceModel}\n")
        sb.append("Status: *${repair.status}*\n")
        val amountToShow = if (repair.finalCost > 0) repair.finalCost else repair.estimatedCost
        if (amountToShow > 0) {
            val balance = (amountToShow - repair.advancePaid).coerceAtLeast(0.0)
            sb.append("Service Charge: ${Formatters.currency(amountToShow, sym)}\n")
            if (repair.advancePaid > 0) {
                sb.append("Advance Paid: ${Formatters.currency(repair.advancePaid, sym)}\n")
                sb.append("Balance Due: ${Formatters.currency(balance, sym)}\n")
            }
        }
        if (repair.notes.isNotBlank()) {
            sb.append("Note: ${repair.notes}\n")
        }
        sb.append("\nThank you for choosing ${shop.shopName}.")
        return sb.toString()
    }

    fun buildWhatsAppUri(phoneRaw: String, message: String): Uri {
        val digits = sanitizePhone(phoneRaw)
        val encoded = Uri.encode(message)
        return Uri.parse("https://wa.me/$digits?text=$encoded")
    }

    fun openWhatsAppChat(context: Context, phoneRaw: String, message: String): Boolean {
        val url = buildWhatsAppUri(phoneRaw, message)
        return try {
            val intent = Intent(Intent.ACTION_VIEW, url).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (_: ActivityNotFoundException) {
            copyToClipboard(context, "WhatsApp Message", message)
            false
        } catch (_: Exception) {
            copyToClipboard(context, "WhatsApp Message", message)
            false
        }
    }

    fun sharePdfToWhatsApp(
        context: Context,
        pdfUri: Uri,
        invoice: InvoiceItem,
        shop: PublicShopConfig
    ): Boolean {
        val caption = buildInvoiceMessage(shop, invoice)
        val packages = listOf("com.whatsapp", "com.whatsapp.w4b")
        for (pkg in packages) {
            try {
                val intent = Intent(Intent.ACTION_SEND).apply {
                    type = "application/pdf"
                    setPackage(pkg)
                    putExtra(Intent.EXTRA_STREAM, pdfUri)
                    putExtra(Intent.EXTRA_TEXT, caption)
                    putExtra(Intent.EXTRA_SUBJECT, "Invoice ${invoice.invoiceNumber}")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                return true
            } catch (_: ActivityNotFoundException) {
                // Try next WhatsApp package or chooser fallback
            } catch (_: Exception) {
                // Try next
            }
        }
        return try {
            val chooser = Intent.createChooser(
                Intent(Intent.ACTION_SEND).apply {
                    type = "application/pdf"
                    putExtra(Intent.EXTRA_STREAM, pdfUri)
                    putExtra(Intent.EXTRA_TEXT, caption)
                    putExtra(Intent.EXTRA_SUBJECT, "Invoice ${invoice.invoiceNumber}")
                    addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                },
                "Share Invoice PDF via WhatsApp"
            ).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(chooser)
            true
        } catch (_: Exception) {
            copyToClipboard(context, "Invoice ${invoice.invoiceNumber}", caption)
            false
        }
    }

    fun copyToClipboard(context: Context, label: String, text: String) {
        val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
        clipboard?.setPrimaryClip(ClipData.newPlainText(label, text))
    }
}
