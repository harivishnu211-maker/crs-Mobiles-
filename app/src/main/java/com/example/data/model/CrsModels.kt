package com.example.data.model

import androidx.annotation.Keep
import com.google.firebase.Timestamp
import com.google.firebase.firestore.DocumentId
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.IgnoreExtraProperties
import com.google.firebase.firestore.ServerTimestamp

@Keep
@IgnoreExtraProperties
data class ProductItem(
    @DocumentId val id: String = "",
    val name: String = "",
    val brand: String = "",
    val model: String = "",
    val category: String = "Smartphones",
    val sku: String = "",
    val imei: String = "",
    val description: String = "",
    val warrantyInfo: String = "1 Year Brand Warranty",
    val costPrice: Double = 0.0,
    val sellPrice: Double = 0.0,
    val gstRate: Double = 18.0,
    val stockQty: Long = 0L,
    val lowStockThreshold: Long = 2L,
    val imageUri: String = "",
    val drawableKey: String = "phone",
    val activeOnStore: Boolean = true,
    val featured: Boolean = false,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toFirestoreMap(isCreate: Boolean): Map<String, Any> {
        val map = mutableMapOf<String, Any>(
            "name" to name.trim(),
            "brand" to brand.trim(),
            "model" to model.trim(),
            "category" to category.trim(),
            "sku" to sku.trim(),
            "imei" to imei.trim(),
            "description" to description.trim(),
            "warrantyInfo" to warrantyInfo.trim(),
            "costPrice" to costPrice,
            "sellPrice" to sellPrice,
            "gstRate" to gstRate,
            "stockQty" to stockQty,
            "lowStockThreshold" to lowStockThreshold,
            "imageUri" to imageUri.trim(),
            "drawableKey" to drawableKey.trim(),
            "activeOnStore" to activeOnStore,
            "featured" to featured,
            "updatedAt" to FieldValue.serverTimestamp()
        )
        if (isCreate) {
            map["createdAt"] = FieldValue.serverTimestamp()
        } else {
            map["createdAt"] = createdAt ?: FieldValue.serverTimestamp()
        }
        return map
    }
}

@Keep
@IgnoreExtraProperties
data class PublicShopConfig(
    @DocumentId val id: String = "public",
    val shopName: String = "CRS Shopping Centre",
    val tagline: String = "CRS Mobiles • Smartphones, Accessories & Service",
    val whatsappNumber: String = "919943293140",
    val phone: String = "+91 99432 93140",
    val address: String = "CRS Shopping Centre, Main Road",
    val currencySymbol: String = "₹",
    val invoiceFooter: String = "Thank you for shopping with CRS Shopping Centre.",
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toFirestoreMap(): Map<String, Any> = mapOf(
        "shopName" to shopName.trim().ifBlank { "CRS Shopping Centre" },
        "tagline" to tagline.trim(),
        "whatsappNumber" to whatsappNumber.trim().ifBlank { "919943293140" },
        "phone" to phone.trim().ifBlank { "+91 99432 93140" },
        "address" to address.trim(),
        "currencySymbol" to currencySymbol.trim().ifBlank { "₹" },
        "invoiceFooter" to invoiceFooter.trim(),
        "updatedAt" to FieldValue.serverTimestamp()
    )
}

@Keep
@IgnoreExtraProperties
data class AdminPrivateSettings(
    @DocumentId val id: String = "default",
    val email: String = "",
    val gstin: String = "",
    val defaultGstRate: Double = 18.0,
    val gstByDefault: Boolean = false,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toFirestoreMap(): Map<String, Any> = mapOf(
        "email" to email.trim(),
        "gstin" to gstin.trim(),
        "defaultGstRate" to defaultGstRate,
        "gstByDefault" to gstByDefault,
        "updatedAt" to FieldValue.serverTimestamp()
    )
}

@Keep
@IgnoreExtraProperties
data class ServiceRequestItem(
    @DocumentId val id: String = "",
    val customerName: String = "",
    val customerPhone: String = "",
    val enquiryType: String = "Service",
    val deviceBrand: String = "",
    val deviceModel: String = "",
    val productName: String = "",
    val quantity: Long = 1L,
    val issueDescription: String = "",
    val notes: String = "",
    val photoBase64: String = "",
    val status: String = "New",
    @ServerTimestamp val createdAt: Timestamp? = null
) {
    fun toCreateMap(): Map<String, Any> = buildMap {
        put("customerName", customerName.trim())
        put("customerPhone", customerPhone.trim())
        put("enquiryType", enquiryType)
        put("deviceBrand", deviceBrand.trim())
        put("deviceModel", deviceModel.trim())
        put("productName", productName.trim())
        put("quantity", quantity.coerceAtLeast(1L))
        put("issueDescription", issueDescription.trim())
        put("notes", notes.trim())
        if (photoBase64.isNotBlank()) {
            put("photoBase64", photoBase64)
        }
        put("status", "New")
        put("createdAt", FieldValue.serverTimestamp())
    }
}

@Keep
@IgnoreExtraProperties
data class WhatsAppOrderItem(
    @DocumentId val id: String = "",
    val orderRef: String = "",
    val customerName: String = "",
    val customerPhone: String = "",
    val productId: String = "",
    val productName: String = "",
    val brand: String = "",
    val model: String = "",
    val quantity: Long = 1L,
    val unitPrice: Double = 0.0,
    val totalAmount: Double = 0.0,
    val customerMessage: String = "",
    val status: String = "Enquiry",
    val notes: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toFirestoreMap(isCreate: Boolean): Map<String, Any> {
        val map = mutableMapOf<String, Any>(
            "orderRef" to orderRef.trim(),
            "customerName" to customerName.trim(),
            "customerPhone" to customerPhone.trim(),
            "productId" to productId.trim(),
            "productName" to productName.trim(),
            "brand" to brand.trim(),
            "model" to model.trim(),
            "quantity" to quantity.coerceAtLeast(1L),
            "unitPrice" to unitPrice,
            "totalAmount" to totalAmount,
            "customerMessage" to customerMessage.trim(),
            "status" to status,
            "notes" to notes.trim(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        map["createdAt"] = if (isCreate) FieldValue.serverTimestamp() else (createdAt ?: FieldValue.serverTimestamp())
        return map
    }
}

@Keep
@IgnoreExtraProperties
data class CustomerItem(
    @DocumentId val id: String = "",
    val name: String = "",
    val phone: String = "",
    val email: String = "",
    val address: String = "",
    val gstin: String = "",
    val notes: String = "",
    val totalSpent: Double = 0.0,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toFirestoreMap(isCreate: Boolean): Map<String, Any> {
        val map = mutableMapOf<String, Any>(
            "name" to name.trim(),
            "phone" to phone.trim(),
            "email" to email.trim(),
            "address" to address.trim(),
            "gstin" to gstin.trim(),
            "notes" to notes.trim(),
            "totalSpent" to totalSpent,
            "updatedAt" to FieldValue.serverTimestamp()
        )
        map["createdAt"] = if (isCreate) FieldValue.serverTimestamp() else (createdAt ?: FieldValue.serverTimestamp())
        return map
    }
}

@Keep
@IgnoreExtraProperties
data class SupplierItem(
    @DocumentId val id: String = "",
    val name: String = "",
    val contactPerson: String = "",
    val phone: String = "",
    val email: String = "",
    val address: String = "",
    val gstin: String = "",
    val notes: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toFirestoreMap(isCreate: Boolean): Map<String, Any> {
        val map = mutableMapOf<String, Any>(
            "name" to name.trim(),
            "contactPerson" to contactPerson.trim(),
            "phone" to phone.trim(),
            "email" to email.trim(),
            "address" to address.trim(),
            "gstin" to gstin.trim(),
            "notes" to notes.trim(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        map["createdAt"] = if (isCreate) FieldValue.serverTimestamp() else (createdAt ?: FieldValue.serverTimestamp())
        return map
    }
}

@Keep
@IgnoreExtraProperties
data class InvoiceLineItem(
    val productId: String = "",
    val productName: String = "",
    val brand: String = "",
    val model: String = "",
    val hsnSac: String = "8517",
    val quantity: Long = 1L,
    val unitPrice: Double = 0.0,
    val gstRate: Double = 0.0,
    val gstAmount: Double = 0.0,
    val lineTotal: Double = 0.0
) {
    fun toMap(): Map<String, Any> = mapOf(
        "productId" to productId,
        "productName" to productName,
        "brand" to brand,
        "model" to model,
        "hsnSac" to hsnSac,
        "quantity" to quantity,
        "unitPrice" to unitPrice,
        "gstRate" to gstRate,
        "gstAmount" to gstAmount,
        "lineTotal" to lineTotal
    )
}

@Keep
@IgnoreExtraProperties
data class InvoiceItem(
    @DocumentId val id: String = "",
    val invoiceNumber: String = "",
    val customerId: String = "",
    val customerName: String = "",
    val customerPhone: String = "",
    val customerGstin: String = "",
    val gstEnabled: Boolean = false,
    val subtotal: Double = 0.0,
    val gstAmount: Double = 0.0,
    val discount: Double = 0.0,
    val grandTotal: Double = 0.0,
    val amountReceived: Double = 0.0,
    val outstandingBalance: Double = 0.0,
    val paymentReceivedDate: String = "",
    val paymentNotes: String = "",
    val paymentStatus: String = "Paid",
    val warrantyDetails: String = "",
    val notes: String = "",
    val items: List<InvoiceLineItem> = emptyList(),
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toCreateMap(): Map<String, Any> = mapOf(
        "invoiceNumber" to invoiceNumber,
        "customerId" to customerId,
        "customerName" to customerName,
        "customerPhone" to customerPhone,
        "customerGstin" to customerGstin,
        "gstEnabled" to gstEnabled,
        "subtotal" to subtotal,
        "gstAmount" to gstAmount,
        "discount" to discount,
        "grandTotal" to grandTotal,
        "amountReceived" to amountReceived,
        "outstandingBalance" to outstandingBalance,
        "paymentReceivedDate" to paymentReceivedDate,
        "paymentNotes" to paymentNotes,
        "paymentStatus" to paymentStatus,
        "warrantyDetails" to warrantyDetails,
        "notes" to notes,
        "items" to items.map { it.toMap() },
        "createdAt" to FieldValue.serverTimestamp(),
        "updatedAt" to FieldValue.serverTimestamp()
    )
}

@Keep
@IgnoreExtraProperties
data class RepairTicketItem(
    @DocumentId val id: String = "",
    val ticketNumber: String = "",
    val customerId: String = "",
    val customerName: String = "",
    val customerPhone: String = "",
    val deviceBrand: String = "",
    val deviceModel: String = "",
    val imeiOrSerial: String = "",
    val issueDescription: String = "",
    val accessoriesIncluded: String = "",
    val estimatedCost: Double = 0.0,
    val partsCost: Double = 0.0,
    val finalCost: Double = 0.0,
    val advancePaid: Double = 0.0,
    val photoBase64: String = "",
    val status: String = "Received",
    val notes: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toFirestoreMap(isCreate: Boolean): Map<String, Any> {
        val map = mutableMapOf<String, Any>(
            "ticketNumber" to ticketNumber.trim(),
            "customerId" to customerId.trim(),
            "customerName" to customerName.trim(),
            "customerPhone" to customerPhone.trim(),
            "deviceBrand" to deviceBrand.trim(),
            "deviceModel" to deviceModel.trim(),
            "imeiOrSerial" to imeiOrSerial.trim(),
            "issueDescription" to issueDescription.trim(),
            "accessoriesIncluded" to accessoriesIncluded.trim(),
            "estimatedCost" to estimatedCost,
            "partsCost" to partsCost,
            "finalCost" to finalCost,
            "advancePaid" to advancePaid,
            "photoBase64" to photoBase64,
            "status" to status,
            "notes" to notes.trim(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        map["createdAt"] = if (isCreate) FieldValue.serverTimestamp() else (createdAt ?: FieldValue.serverTimestamp())
        return map
    }
}

@Keep
@IgnoreExtraProperties
data class PurchaseItem(
    @DocumentId val id: String = "",
    val supplierId: String = "",
    val supplierName: String = "",
    val referenceNo: String = "",
    val productId: String = "",
    val productName: String = "",
    val quantity: Long = 1L,
    val unitCost: Double = 0.0,
    val totalCost: Double = 0.0,
    val paymentStatus: String = "Paid",
    val notes: String = "",
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toFirestoreMap(isCreate: Boolean): Map<String, Any> {
        val map = mutableMapOf<String, Any>(
            "supplierId" to supplierId,
            "supplierName" to supplierName.trim(),
            "referenceNo" to referenceNo.trim(),
            "productId" to productId,
            "productName" to productName.trim(),
            "quantity" to quantity.coerceAtLeast(1L),
            "unitCost" to unitCost,
            "totalCost" to totalCost,
            "paymentStatus" to paymentStatus,
            "notes" to notes.trim(),
            "updatedAt" to FieldValue.serverTimestamp()
        )
        map["createdAt"] = if (isCreate) FieldValue.serverTimestamp() else (createdAt ?: FieldValue.serverTimestamp())
        return map
    }
}

@Keep
@IgnoreExtraProperties
data class ExpenseItem(
    @DocumentId val id: String = "",
    val title: String = "",
    val category: String = "Rent & Utilities",
    val amount: Double = 0.0,
    val paymentMethod: String = "Cash",
    val notes: String = "",
    @ServerTimestamp val incurredAt: Timestamp? = null,
    @ServerTimestamp val createdAt: Timestamp? = null,
    @ServerTimestamp val updatedAt: Timestamp? = null
) {
    fun toCreateMap(): Map<String, Any> = mapOf(
        "title" to title.trim(),
        "category" to category.trim(),
        "amount" to amount,
        "paymentMethod" to paymentMethod.trim(),
        "notes" to notes.trim(),
        "incurredAt" to FieldValue.serverTimestamp(),
        "createdAt" to FieldValue.serverTimestamp(),
        "updatedAt" to FieldValue.serverTimestamp()
    )
}

@Keep
@IgnoreExtraProperties
data class AuthorizedEmailItem(
    @DocumentId val id: String = "",
    val email: String = "",
    val role: String = "admin",
    @ServerTimestamp val createdAt: Timestamp? = null
)
