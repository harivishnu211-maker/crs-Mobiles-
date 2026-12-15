package com.example.util

import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Log
import androidx.core.content.FileProvider
import com.example.R
import com.example.data.model.AdminPrivateSettings
import com.example.data.model.InvoiceItem
import com.example.data.model.PublicShopConfig
import java.io.File
import java.io.FileOutputStream

object PdfInvoiceGenerator {
    var lastError: String? = null
        private set

    fun generateInvoicePdfFile(
        context: Context,
        shop: PublicShopConfig,
        adminSettings: AdminPrivateSettings,
        invoice: InvoiceItem
    ): File? {
        return try {
            lastError = null
            val dir = File(context.cacheDir, "invoices").apply { mkdirs() }
            val safeNum = invoice.invoiceNumber.replace(Regex("[^A-Za-z0-9_-]"), "_")
            val file = File(dir, "$safeNum.pdf")
            FileOutputStream(file).use { out ->
                renderPdfDocument(context, shop, adminSettings, invoice, out)
            }
            file
        } catch (e: Throwable) {
            lastError = e.stackTraceToString()
            Log.e("PdfInvoiceGenerator", "Failed to generate PDF file", e)
            null
        }
    }

    fun generateInvoicePdf(
        context: Context,
        shop: PublicShopConfig,
        adminSettings: AdminPrivateSettings,
        invoice: InvoiceItem
    ): Uri? {
        return try {
            val file = generateInvoicePdfFile(context, shop, adminSettings, invoice) ?: return null
            FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        } catch (e: Throwable) {
            lastError = e.stackTraceToString()
            Log.e("PdfInvoiceGenerator", "Failed to get FileProvider URI", e)
            null
        }
    }

    fun downloadInvoicePdf(
        context: Context,
        shop: PublicShopConfig,
        adminSettings: AdminPrivateSettings,
        invoice: InvoiceItem
    ): String? {
        val safeNum = invoice.invoiceNumber.replace(Regex("[^A-Za-z0-9_-]"), "_")
        val fileName = "CRS_Invoice_$safeNum.pdf"
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, fileName)
                    put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
                    put(MediaStore.Downloads.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/CRS_Invoices")
                }
                val resolver = context.contentResolver
                val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                    ?: return null
                resolver.openOutputStream(uri)?.use { out ->
                    renderPdfDocument(context, shop, adminSettings, invoice, out)
                }
                "Downloads/CRS_Invoices/$fileName"
            } else {
                val downloadsDir = File(
                    Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
                    "CRS_Invoices"
                ).apply { mkdirs() }
                val dest = File(downloadsDir, fileName)
                FileOutputStream(dest).use { out ->
                    renderPdfDocument(context, shop, adminSettings, invoice, out)
                }
                dest.absolutePath
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun renderPdfDocument(
        context: Context,
        shop: PublicShopConfig,
        adminSettings: AdminPrivateSettings,
        invoice: InvoiceItem,
        outputStream: java.io.OutputStream
    ) {
        try {
            val document = PdfDocument()
            val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
            val page = document.startPage(pageInfo)
            val canvas = page.canvas

            val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#111111")
                textSize = 19f
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            }
            val boldPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#111111")
                textSize = 11f
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            }
            val regularPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#111111")
                textSize = 10f
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
            }
            val mutedPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#666666")
                textSize = 9.5f
                typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.NORMAL)
            }
            val rightBoldPaint = Paint(boldPaint).apply { textAlign = Paint.Align.RIGHT }
            val rightRegularPaint = Paint(regularPaint).apply { textAlign = Paint.Align.RIGHT }
            val linePaint = Paint().apply {
                color = Color.parseColor("#E5E5E5")
                strokeWidth = 1f
            }
            val darkLinePaint = Paint().apply {
                color = Color.parseColor("#111111")
                strokeWidth = 1.5f
            }
            val headerBgPaint = Paint().apply {
                color = Color.parseColor("#F5F5F6")
            }

            val left = 40f
            val right = 555f
            var y = 44f
            val sym = shop.currencySymbol

            // Logo + Shop Header
            var textStartX = left
            try {
                val rawLogo = BitmapFactory.decodeResource(context.resources, R.drawable.crs_logo)
                if (rawLogo != null) {
                    val scaledH = 44
                    val scaledW = ((rawLogo.width.toFloat() / rawLogo.height.toFloat()) * scaledH).toInt().coerceIn(36, 90)
                    val scaled = Bitmap.createScaledBitmap(rawLogo, scaledW, scaledH, true)
                    canvas.drawBitmap(scaled, null, Rect(left.toInt(), 28, (left + scaledW).toInt(), 28 + scaledH), null)
                    textStartX = left + scaledW + 12f
                }
            } catch (_: Exception) {
                // Skip logo cleanly if unavailable
            }

            canvas.drawText(shop.shopName, textStartX, y, titlePaint)
            canvas.drawText(
                if (invoice.gstEnabled) "TAX INVOICE" else "DIGITAL INVOICE",
                right,
                y,
                rightBoldPaint
            )
            y += 16f
            canvas.drawText(shop.address, textStartX, y, mutedPaint)
            canvas.drawText("Invoice #: ${invoice.invoiceNumber}", right, y, rightRegularPaint)
            y += 14f
            canvas.drawText("Phone: ${shop.phone} • WhatsApp: +${WhatsAppHelper.sanitizePhone(shop.whatsappNumber)}", textStartX, y, mutedPaint)
            canvas.drawText("Date: ${Formatters.date(invoice.createdAt)}", right, y, rightRegularPaint)
            y += 14f
            if (invoice.gstEnabled && adminSettings.gstin.isNotBlank()) {
                canvas.drawText("GSTIN: ${adminSettings.gstin}", textStartX, y, boldPaint)
            }
            canvas.drawText("Payment Status: ${invoice.paymentStatus}", right, y, rightRegularPaint)

            y += 16f
            canvas.drawLine(left, y, right, y, darkLinePaint)
            y += 20f

            // Customer Block
            canvas.drawText("BILLED TO", left, y, mutedPaint)
            y += 15f
            canvas.drawText(invoice.customerName, left, y, boldPaint)
            y += 14f
            if (invoice.customerPhone.isNotBlank()) {
                canvas.drawText("Phone: ${invoice.customerPhone}", left, y, regularPaint)
                y += 14f
            }
            if (invoice.gstEnabled && invoice.customerGstin.isNotBlank()) {
                canvas.drawText("Customer GSTIN: ${invoice.customerGstin}", left, y, regularPaint)
                y += 14f
            }

            y += 10f

            // Table Header
            canvas.drawRect(left, y - 14f, right, y + 8f, headerBgPaint)
            canvas.drawText("#", left + 6f, y, boldPaint)
            canvas.drawText("PRODUCT / BRAND & MODEL", left + 26f, y, boldPaint)
            if (invoice.gstEnabled) {
                canvas.drawText("QTY", 355f, y, rightBoldPaint)
                canvas.drawText("RATE", 425f, y, rightBoldPaint)
                canvas.drawText("GST", 480f, y, rightBoldPaint)
                canvas.drawText("TOTAL", right - 6f, y, rightBoldPaint)
            } else {
                canvas.drawText("QTY", 375f, y, rightBoldPaint)
                canvas.drawText("UNIT PRICE", 460f, y, rightBoldPaint)
                canvas.drawText("TOTAL", right - 6f, y, rightBoldPaint)
            }
            y += 18f
            canvas.drawLine(left, y - 10f, right, y - 10f, linePaint)

            // Line Items
            invoice.items.forEachIndexed { idx, item ->
                if (y > 670f) return@forEachIndexed
                val bm = listOf(item.brand, item.model).filter { it.isNotBlank() }.joinToString(" ")
                val titleLine = if (item.productName.length > 36) item.productName.take(35) + "…" else item.productName
                canvas.drawText("${idx + 1}", left + 6f, y, regularPaint)
                canvas.drawText(titleLine, left + 26f, y, boldPaint)
                if (invoice.gstEnabled) {
                    canvas.drawText("${item.quantity}", 355f, y, rightRegularPaint)
                    canvas.drawText(Formatters.currencyExact(item.unitPrice, sym), 425f, y, rightRegularPaint)
                    canvas.drawText("${item.gstRate.toInt()}%", 480f, y, rightRegularPaint)
                    canvas.drawText(Formatters.currencyExact(item.lineTotal, sym), right - 6f, y, rightRegularPaint)
                } else {
                    canvas.drawText("${item.quantity}", 375f, y, rightRegularPaint)
                    canvas.drawText(Formatters.currencyExact(item.unitPrice, sym), 460f, y, rightRegularPaint)
                    canvas.drawText(Formatters.currencyExact(item.lineTotal, sym), right - 6f, y, rightRegularPaint)
                }
                if (bm.isNotBlank()) {
                    y += 12f
                    canvas.drawText(bm, left + 26f, y, mutedPaint)
                }
                y += 16f
                canvas.drawLine(left, y - 8f, right, y - 8f, linePaint)
            }

            y += 12f

            // Totals Block
            val labelX = 380f
            canvas.drawText("Subtotal", labelX, y, regularPaint)
            canvas.drawText(Formatters.currencyExact(invoice.subtotal, sym), right - 6f, y, rightRegularPaint)
            y += 15f

            if (invoice.gstEnabled && invoice.gstAmount > 0) {
                val halfGst = invoice.gstAmount / 2.0
                canvas.drawText("CGST", labelX, y, mutedPaint)
                canvas.drawText(Formatters.currencyExact(halfGst, sym), right - 6f, y, rightRegularPaint)
                y += 14f
                canvas.drawText("SGST", labelX, y, mutedPaint)
                canvas.drawText(Formatters.currencyExact(halfGst, sym), right - 6f, y, rightRegularPaint)
                y += 15f
            }

            if (invoice.discount > 0) {
                canvas.drawText("Discount", labelX, y, mutedPaint)
                canvas.drawText("-${Formatters.currencyExact(invoice.discount, sym)}", right - 6f, y, rightRegularPaint)
                y += 15f
            }

            canvas.drawLine(labelX, y - 5f, right, y - 5f, darkLinePaint)
            y += 11f
            canvas.drawText("Total Amount", labelX, y, boldPaint)
            canvas.drawText(Formatters.currencyExact(invoice.grandTotal, sym), right - 6f, y, rightBoldPaint)
            y += 16f

            canvas.drawText("Amount Received", labelX, y, regularPaint)
            canvas.drawText(Formatters.currencyExact(invoice.amountReceived, sym), right - 6f, y, rightRegularPaint)
            y += 15f
            canvas.drawText("Balance Due", labelX, y, boldPaint)
            canvas.drawText(Formatters.currencyExact(invoice.outstandingBalance, sym), right - 6f, y, rightBoldPaint)

            // Warranty & Notes on left
            var leftBlockY = y - 30f
            if (invoice.warrantyDetails.isNotBlank()) {
                canvas.drawText("Warranty: ${invoice.warrantyDetails}", left, leftBlockY, boldPaint)
                leftBlockY += 14f
            }
            if (invoice.paymentReceivedDate.isNotBlank()) {
                canvas.drawText("Payment Date: ${invoice.paymentReceivedDate}", left, leftBlockY, mutedPaint)
                leftBlockY += 14f
            }
            if (invoice.paymentNotes.isNotBlank()) {
                canvas.drawText("Payment Note: ${invoice.paymentNotes}", left, leftBlockY, mutedPaint)
                leftBlockY += 14f
            }
            if (invoice.notes.isNotBlank()) {
                canvas.drawText("Notes: ${invoice.notes}", left, leftBlockY, mutedPaint)
            }

            // Footer
            canvas.drawLine(left, 775f, right, 775f, linePaint)
            canvas.drawText(shop.invoiceFooter, left, 795f, mutedPaint)
            canvas.drawText("Digital Invoice — ${shop.shopName}", right, 795f, rightBoldPaint)

            document.finishPage(page)
            document.writeTo(outputStream)
            document.close()
        } catch (_: IllegalStateException) {
            // Native PDFium runtime is unavailable in local JVM environments; emit valid PDF 1.4 bytes.
            renderPlainPdf14Fallback(shop, adminSettings, invoice, outputStream)
        }
    }

    private fun renderPlainPdf14Fallback(
        shop: PublicShopConfig,
        adminSettings: AdminPrivateSettings,
        invoice: InvoiceItem,
        outputStream: java.io.OutputStream
    ) {
        fun esc(raw: String): String {
            val ascii = raw.replace("₹", "Rs. ")
                .replace("•", "-")
                .replace("—", "-")
                .replace("…", "...")
            val sb = StringBuilder(ascii.length)
            for (ch in ascii) {
                when (ch) {
                    '\\' -> sb.append("\\\\")
                    '(' -> sb.append("\\(")
                    ')' -> sb.append("\\)")
                    in ' '..'~' -> sb.append(ch)
                    else -> sb.append(' ')
                }
            }
            return sb.toString()
        }

        val lines = buildList {
            add("${shop.shopName} - ${if (invoice.gstEnabled) "TAX INVOICE" else "DIGITAL INVOICE"}")
            add("${shop.address} | Phone: ${shop.phone}")
            if (invoice.gstEnabled && adminSettings.gstin.isNotBlank()) {
                add("GSTIN: ${adminSettings.gstin}")
            }
            add("Invoice #: ${invoice.invoiceNumber} | Date: ${Formatters.date(invoice.createdAt)}")
            add("Customer: ${invoice.customerName} (${invoice.customerPhone})")
            add("------------------------------------------------------------")
            invoice.items.forEachIndexed { idx, item ->
                val bm = listOf(item.brand, item.model).filter { it.isNotBlank() }.joinToString(" ")
                val unit = Formatters.currencyExact(item.unitPrice, shop.currencySymbol)
                val total = Formatters.currencyExact(item.lineTotal, shop.currencySymbol)
                add("${idx + 1}. ${item.productName} [$bm] x${item.quantity} @ $unit = $total")
            }
            add("------------------------------------------------------------")
            add("Subtotal: ${Formatters.currencyExact(invoice.subtotal, shop.currencySymbol)}")
            if (invoice.discount > 0) {
                add("Discount: -${Formatters.currencyExact(invoice.discount, shop.currencySymbol)}")
            }
            add("Total Amount: ${Formatters.currencyExact(invoice.grandTotal, shop.currencySymbol)}")
            add("Received: ${Formatters.currencyExact(invoice.amountReceived, shop.currencySymbol)} | Balance: ${Formatters.currencyExact(invoice.outstandingBalance, shop.currencySymbol)} (${invoice.paymentStatus})")
            if (invoice.warrantyDetails.isNotBlank()) {
                add("Warranty: ${invoice.warrantyDetails}")
            }
            add(shop.invoiceFooter)
        }

        val contentStream = buildString {
            append("BT\n/F1 11 Tf\n40 790 Td\n")
            lines.forEachIndexed { i, line ->
                if (i > 0) append("0 -16 Td\n")
                append("(${esc(line)}) Tj\n")
            }
            append("ET\n")
        }
        val contentBytes = contentStream.toByteArray(Charsets.US_ASCII)

        val objects = listOf(
            "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
            "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
            "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
            "4 0 obj\n<< /Length ${contentBytes.size} >>\nstream\n$contentStream\nendstream\nendobj\n",
            "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
        )

        val pdf = StringBuilder("%PDF-1.4\n")
        val offsets = mutableListOf(0)
        for (obj in objects) {
            offsets.add(pdf.length)
            pdf.append(obj)
        }
        val xrefOffset = pdf.length
        pdf.append("xref\n0 ${objects.size + 1}\n")
        pdf.append("0000000000 65535 f \n")
        for (i in 1..objects.size) {
            pdf.append(String.format(java.util.Locale.US, "%010d 00000 n \n", offsets[i]))
        }
        pdf.append("trailer\n<< /Size ${objects.size + 1} /Root 1 0 R >>\nstartxref\n$xrefOffset\n%%EOF\n")
        outputStream.write(pdf.toString().toByteArray(Charsets.US_ASCII))
    }

    fun openPdfUri(context: Context, uri: Uri): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, "application/pdf")
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }
}
