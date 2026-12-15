package com.example.data.remote

import android.content.Context
import com.example.R
import com.example.data.model.AdminPrivateSettings
import com.example.data.model.AuthorizedEmailItem
import com.example.data.model.CustomerItem
import com.example.data.model.ExpenseItem
import com.example.data.model.InvoiceItem
import com.example.data.model.InvoiceLineItem
import com.example.data.model.ProductItem
import com.example.data.model.PublicShopConfig
import com.example.data.model.PurchaseItem
import com.example.data.model.RepairTicketItem
import com.example.data.model.ServiceRequestItem
import com.example.data.model.SupplierItem
import com.example.data.model.WhatsAppOrderItem
import com.google.firebase.Firebase
import com.google.firebase.Timestamp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.auth
import com.google.firebase.firestore.DocumentSnapshot
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.FirebaseFirestoreException
import com.google.firebase.firestore.snapshots
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.tasks.await
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class InvoiceLineDraft(
    val productId: String = "",
    val productName: String,
    val brand: String = "",
    val model: String = "",
    val hsnSac: String = "8517",
    val quantity: Long,
    val unitPrice: Double,
    val gstRate: Double
)

interface CrsRepository {
    // Public Storefront
    fun observePublicProducts(): Flow<List<ProductItem>>
    fun observePublicShopConfig(): Flow<PublicShopConfig>
    suspend fun submitServiceRequest(request: ServiceRequestItem): Result<String>

    // Admin Streams (only collect when authenticated as authorized admin)
    fun observeAllProducts(): Flow<List<ProductItem>>
    fun observeAdminSettings(): Flow<AdminPrivateSettings>
    fun observeServiceRequests(): Flow<List<ServiceRequestItem>>
    fun observeWhatsAppOrders(): Flow<List<WhatsAppOrderItem>>
    fun observeCustomers(): Flow<List<CustomerItem>>
    fun observeSuppliers(): Flow<List<SupplierItem>>
    fun observeInvoices(): Flow<List<InvoiceItem>>
    fun observeRepairs(): Flow<List<RepairTicketItem>>
    fun observePurchases(): Flow<List<PurchaseItem>>
    fun observeExpenses(): Flow<List<ExpenseItem>>
    fun observeAuthorizedEmails(): Flow<List<AuthorizedEmailItem>>

    // Admin Mutations
    suspend fun saveProduct(product: ProductItem): Result<String>
    suspend fun deleteProduct(productId: String): Result<Unit>
    suspend fun adjustProductStock(productId: String, delta: Long): Result<Unit>
    suspend fun seedStarterCatalog(): Result<Unit>

    suspend fun saveShopAndAdminSettings(publicConfig: PublicShopConfig, adminSettings: AdminPrivateSettings): Result<Unit>
    suspend fun updateServiceRequestStatus(requestId: String, status: String): Result<Unit>
    suspend fun deleteServiceRequest(requestId: String): Result<Unit>

    suspend fun saveWhatsAppOrder(order: WhatsAppOrderItem): Result<String>
    suspend fun deleteWhatsAppOrder(orderId: String): Result<Unit>

    suspend fun saveCustomer(customer: CustomerItem): Result<String>
    suspend fun deleteCustomer(customerId: String): Result<Unit>

    suspend fun saveSupplier(supplier: SupplierItem): Result<String>
    suspend fun deleteSupplier(supplierId: String): Result<Unit>

    suspend fun createInvoice(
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
    ): Result<InvoiceItem>

    suspend fun updateInvoicePaymentRecord(
        invoiceId: String,
        grandTotal: Double,
        amountReceived: Double,
        paymentReceivedDate: String,
        paymentNotes: String
    ): Result<Unit>

    suspend fun deleteInvoice(invoiceId: String): Result<Unit>

    suspend fun saveRepair(repair: RepairTicketItem): Result<String>
    suspend fun deleteRepair(repairId: String): Result<Unit>

    suspend fun recordPurchase(
        supplierId: String,
        supplierName: String,
        referenceNo: String,
        productId: String,
        productName: String,
        quantity: Long,
        unitCost: Double,
        paymentStatus: String,
        notes: String
    ): Result<Unit>

    suspend fun updatePurchase(purchase: PurchaseItem): Result<Unit>
    suspend fun deletePurchase(purchaseId: String): Result<Unit>

    suspend fun saveExpense(expense: ExpenseItem): Result<String>
    suspend fun deleteExpense(expenseId: String): Result<Unit>

    suspend fun addAuthorizedEmail(email: String): Result<Unit>
    suspend fun removeAuthorizedEmail(email: String): Result<Unit>
}

class FirestoreCrsRepository(
    private val db: FirebaseFirestore,
    private val auth: FirebaseAuth = Firebase.auth
) : CrsRepository {

    constructor(context: Context) : this(
        FirebaseFirestore.getInstance(
            context.applicationContext.getString(R.string.firestore_database_id)
        )
    )

    private fun requireAdminUid(): String {
        val user = auth.currentUser
        if (user == null || !user.isEmailVerified) {
            throw IllegalStateException("Admin must sign in with a verified account before accessing business data.")
        }
        return user.uid
    }

    private fun <T> Flow<T>.logAndRethrowFirestore(op: OperationType, path: String): Flow<T> = catch { error ->
        val fsError = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
        if (fsError == null && error is CancellationException) throw error
        val toLog = fsError ?: (error as? Exception)
        if (toLog != null) {
            handleFirestoreError(toLog, op, path)
        }
        throw (fsError ?: error)
    }

    override fun observePublicProducts(): Flow<List<ProductItem>> =
        db.collection("products")
            .snapshots()
            .map { snap ->
                snap.toObjects(ProductItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .filter { it.activeOnStore }
                    .sortedWith(
                        compareByDescending<ProductItem> { it.featured }
                            .thenByDescending { it.createdAt ?: Timestamp(0, 0) }
                    )
            }
            .logAndRethrowFirestore(OperationType.LIST, "products")

    override fun observePublicShopConfig(): Flow<PublicShopConfig> =
        db.collection("shop_config").document("public")
            .snapshots()
            .map { snap ->
                snap.toObject(PublicShopConfig::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    ?: PublicShopConfig()
            }
            .logAndRethrowFirestore(OperationType.GET, "shop_config/public")

    override suspend fun submitServiceRequest(request: ServiceRequestItem): Result<String> {
        val docRef = db.collection("service_requests").document()
        return try {
            require(request.customerName.isNotBlank()) { "Customer name is required" }
            require(request.customerPhone.trim().length >= 6) { "Valid phone number is required" }
            require(request.issueDescription.isNotBlank()) { "Description is required" }
            docRef.set(request.toCreateMap()).await()
            Result.success(docRef.id)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docRef.path)
            Result.failure(e)
        }
    }

    override fun observeAllProducts(): Flow<List<ProductItem>> =
        db.collection("products")
            .snapshots()
            .map { snap ->
                snap.toObjects(ProductItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedWith(
                        compareByDescending<ProductItem> { it.featured }
                            .thenByDescending { it.createdAt ?: Timestamp(0, 0) }
                    )
            }
            .logAndRethrowFirestore(OperationType.LIST, "products")

    override fun observeAdminSettings(): Flow<AdminPrivateSettings> =
        db.collection("admin_settings").document("default")
            .snapshots()
            .map { snap ->
                snap.toObject(AdminPrivateSettings::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    ?: AdminPrivateSettings()
            }
            .logAndRethrowFirestore(OperationType.GET, "admin_settings/default")

    override fun observeServiceRequests(): Flow<List<ServiceRequestItem>> =
        db.collection("service_requests")
            .snapshots()
            .map { snap ->
                snap.toObjects(ServiceRequestItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
            }
            .logAndRethrowFirestore(OperationType.LIST, "service_requests")

    override fun observeWhatsAppOrders(): Flow<List<WhatsAppOrderItem>> =
        db.collection("whatsapp_orders")
            .snapshots()
            .map { snap ->
                snap.toObjects(WhatsAppOrderItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
            }
            .logAndRethrowFirestore(OperationType.LIST, "whatsapp_orders")

    override fun observeCustomers(): Flow<List<CustomerItem>> =
        db.collection("customers")
            .snapshots()
            .map { snap ->
                snap.toObjects(CustomerItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
            }
            .logAndRethrowFirestore(OperationType.LIST, "customers")

    override fun observeSuppliers(): Flow<List<SupplierItem>> =
        db.collection("suppliers")
            .snapshots()
            .map { snap ->
                snap.toObjects(SupplierItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
            }
            .logAndRethrowFirestore(OperationType.LIST, "suppliers")

    override fun observeInvoices(): Flow<List<InvoiceItem>> =
        db.collection("invoices")
            .snapshots()
            .map { snap ->
                snap.toObjects(InvoiceItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
            }
            .logAndRethrowFirestore(OperationType.LIST, "invoices")

    override fun observeRepairs(): Flow<List<RepairTicketItem>> =
        db.collection("repairs")
            .snapshots()
            .map { snap ->
                snap.toObjects(RepairTicketItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.updatedAt ?: it.createdAt ?: Timestamp(0, 0) }
            }
            .logAndRethrowFirestore(OperationType.LIST, "repairs")

    override fun observePurchases(): Flow<List<PurchaseItem>> =
        db.collection("purchases")
            .snapshots()
            .map { snap ->
                snap.toObjects(PurchaseItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.createdAt ?: Timestamp(0, 0) }
            }
            .logAndRethrowFirestore(OperationType.LIST, "purchases")

    override fun observeExpenses(): Flow<List<ExpenseItem>> =
        db.collection("expenses")
            .snapshots()
            .map { snap ->
                snap.toObjects(ExpenseItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedByDescending { it.incurredAt ?: Timestamp(0, 0) }
            }
            .logAndRethrowFirestore(OperationType.LIST, "expenses")

    override fun observeAuthorizedEmails(): Flow<List<AuthorizedEmailItem>> =
        db.collection("authorized_emails")
            .snapshots()
            .map { snap ->
                snap.toObjects(AuthorizedEmailItem::class.java, DocumentSnapshot.ServerTimestampBehavior.ESTIMATE)
                    .sortedBy { it.email }
            }
            .logAndRethrowFirestore(OperationType.LIST, "authorized_emails")

    override suspend fun saveProduct(product: ProductItem): Result<String> {
        val isCreate = product.id.isBlank()
        val docRef = if (isCreate) db.collection("products").document() else db.collection("products").document(product.id)
        return try {
            requireAdminUid()
            docRef.set(product.toFirestoreMap(isCreate)).await()
            Result.success(docRef.id)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, if (isCreate) OperationType.CREATE else OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun deleteProduct(productId: String): Result<Unit> {
        val path = "products/$productId"
        return try {
            requireAdminUid()
            require(productId.isNotBlank())
            db.collection("products").document(productId).delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, path)
            Result.failure(e)
        }
    }

    override suspend fun adjustProductStock(productId: String, delta: Long): Result<Unit> {
        val docRef = db.collection("products").document(productId)
        return try {
            requireAdminUid()
            val snap = docRef.get().await()
            val current = snap.getLong("stockQty") ?: 0L
            val next = (current + delta).coerceAtLeast(0L)
            docRef.update(
                mapOf(
                    "stockQty" to next,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun seedStarterCatalog(): Result<Unit> {
        return try {
            requireAdminUid()
            val starter = listOf(
                ProductItem(
                    name = "Samsung Galaxy S25 Ultra (512GB)",
                    brand = "Samsung",
                    model = "SM-S938B",
                    category = "Smartphones",
                    sku = "CRS-SAM-S25U",
                    description = "Titanium Gray, 200MP quad camera array, S-Pen, 5000mAh battery, official Samsung warranty.",
                    warrantyInfo = "1 Year Samsung India Warranty",
                    costPrice = 112000.0,
                    sellPrice = 129999.0,
                    gstRate = 18.0,
                    stockQty = 4L,
                    lowStockThreshold = 2L,
                    drawableKey = "phone",
                    activeOnStore = true,
                    featured = true
                ),
                ProductItem(
                    name = "Samsung Galaxy A55 5G (256GB)",
                    brand = "Samsung",
                    model = "SM-A556E",
                    category = "Smartphones",
                    sku = "CRS-SAM-A55",
                    description = "Awesome Navy, 6.6-inch Super AMOLED 120Hz, IP67 water resistance, 50MP OIS camera.",
                    warrantyInfo = "1 Year Samsung India Warranty",
                    costPrice = 34500.0,
                    sellPrice = 39999.0,
                    gstRate = 18.0,
                    stockQty = 6L,
                    lowStockThreshold = 2L,
                    drawableKey = "phone",
                    activeOnStore = true,
                    featured = true
                ),
                ProductItem(
                    name = "iPhone 16 Pro (256GB)",
                    brand = "Apple",
                    model = "A3293",
                    category = "Smartphones",
                    sku = "CRS-APL-16P256",
                    description = "Natural Titanium finish, A18 Pro chip, 120Hz ProMotion OLED, 1-year official Apple warranty.",
                    warrantyInfo = "1 Year Apple Warranty",
                    costPrice = 104000.0,
                    sellPrice = 119900.0,
                    gstRate = 18.0,
                    stockQty = 5L,
                    lowStockThreshold = 2L,
                    drawableKey = "phone",
                    activeOnStore = true,
                    featured = true
                ),
                ProductItem(
                    name = "OnePlus 13 (16GB / 512GB)",
                    brand = "OnePlus",
                    model = "CPH2653",
                    category = "Smartphones",
                    sku = "CRS-OPL-13512",
                    description = "Midnight Ocean, Hasselblad triple camera, 6000mAh silicon-carbon battery.",
                    warrantyInfo = "1 Year OnePlus Warranty",
                    costPrice = 61000.0,
                    sellPrice = 69999.0,
                    gstRate = 18.0,
                    stockQty = 7L,
                    lowStockThreshold = 3L,
                    drawableKey = "phone",
                    activeOnStore = true,
                    featured = false
                ),
                ProductItem(
                    name = "CRS Studio Buds ANC + USB-C Cable",
                    brand = "CRS Audio",
                    model = "CRS-ANC-01",
                    category = "Audio",
                    sku = "CRS-AUD-ANC01",
                    description = "Active noise cancellation, 36h battery life with braided 60W USB-C cable included.",
                    warrantyInfo = "6 Months Replacement Warranty",
                    costPrice = 2400.0,
                    sellPrice = 3999.0,
                    gstRate = 18.0,
                    stockQty = 14L,
                    lowStockThreshold = 4L,
                    drawableKey = "audio",
                    activeOnStore = true,
                    featured = true
                ),
                ProductItem(
                    name = "GaN 65W Dual-Port Fast Charger",
                    brand = "Anker",
                    model = "A2667",
                    category = "Chargers",
                    sku = "CRS-CHG-65WGAN",
                    description = "Compact GaN II charger with dual USB-C PD + USB-A ports for phones & laptops.",
                    warrantyInfo = "18 Months Brand Warranty",
                    costPrice = 1550.0,
                    sellPrice = 2499.0,
                    gstRate = 18.0,
                    stockQty = 18L,
                    lowStockThreshold = 5L,
                    drawableKey = "watch",
                    activeOnStore = true,
                    featured = false
                )
            )
            val batch = db.batch()
            starter.forEach { prod ->
                val ref = db.collection("products").document()
                batch.set(ref, prod.toFirestoreMap(isCreate = true))
            }
            val pubRef = db.collection("shop_config").document("public")
            val pubSnap = pubRef.get().await()
            if (!pubSnap.exists()) {
                batch.set(pubRef, PublicShopConfig().toFirestoreMap())
            }
            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, "products")
            Result.failure(e)
        }
    }

    override suspend fun saveShopAndAdminSettings(
        publicConfig: PublicShopConfig,
        adminSettings: AdminPrivateSettings
    ): Result<Unit> {
        return try {
            requireAdminUid()
            val batch = db.batch()
            batch.set(db.collection("shop_config").document("public"), publicConfig.toFirestoreMap())
            batch.set(db.collection("admin_settings").document("default"), adminSettings.toFirestoreMap())
            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.WRITE, "shop_config/public")
            Result.failure(e)
        }
    }

    override suspend fun updateServiceRequestStatus(requestId: String, status: String): Result<Unit> {
        val docRef = db.collection("service_requests").document(requestId)
        return try {
            requireAdminUid()
            docRef.update(mapOf("status" to status)).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun deleteServiceRequest(requestId: String): Result<Unit> {
        val docRef = db.collection("service_requests").document(requestId)
        return try {
            requireAdminUid()
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun saveWhatsAppOrder(order: WhatsAppOrderItem): Result<String> {
        val isCreate = order.id.isBlank()
        val docRef = if (isCreate) db.collection("whatsapp_orders").document() else db.collection("whatsapp_orders").document(order.id)
        return try {
            requireAdminUid()
            val finalOrder = if (isCreate && order.orderRef.isBlank()) {
                order.copy(orderRef = "WA-${(1000..9999).random()}")
            } else {
                order
            }
            docRef.set(finalOrder.toFirestoreMap(isCreate)).await()
            Result.success(docRef.id)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, if (isCreate) OperationType.CREATE else OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun deleteWhatsAppOrder(orderId: String): Result<Unit> {
        val docRef = db.collection("whatsapp_orders").document(orderId)
        return try {
            requireAdminUid()
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun saveCustomer(customer: CustomerItem): Result<String> {
        val isCreate = customer.id.isBlank()
        val docRef = if (isCreate) db.collection("customers").document() else db.collection("customers").document(customer.id)
        return try {
            requireAdminUid()
            docRef.set(customer.toFirestoreMap(isCreate)).await()
            Result.success(docRef.id)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, if (isCreate) OperationType.CREATE else OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun deleteCustomer(customerId: String): Result<Unit> {
        val docRef = db.collection("customers").document(customerId)
        return try {
            requireAdminUid()
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun saveSupplier(supplier: SupplierItem): Result<String> {
        val isCreate = supplier.id.isBlank()
        val docRef = if (isCreate) db.collection("suppliers").document() else db.collection("suppliers").document(supplier.id)
        return try {
            requireAdminUid()
            docRef.set(supplier.toFirestoreMap(isCreate)).await()
            Result.success(docRef.id)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, if (isCreate) OperationType.CREATE else OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun deleteSupplier(supplierId: String): Result<Unit> {
        val docRef = db.collection("suppliers").document(supplierId)
        return try {
            requireAdminUid()
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun createInvoice(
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
    ): Result<InvoiceItem> {
        val docRef = db.collection("invoices").document()
        return try {
            requireAdminUid()
            require(lines.isNotEmpty()) { "Invoice must contain at least one item." }

            val dateStamp = SimpleDateFormat("yyMMdd", Locale.US).format(Date())
            val suffix = (1000..9999).random()
            val invoiceNumber = "CRS-$dateStamp-$suffix"

            var subtotal = 0.0
            var totalGst = 0.0
            val computedItems = lines.map { line ->
                val base = line.unitPrice * line.quantity
                val gstAmt = if (gstEnabled) (base * line.gstRate / 100.0) else 0.0
                subtotal += base
                totalGst += gstAmt
                InvoiceLineItem(
                    productId = line.productId,
                    productName = line.productName,
                    brand = line.brand,
                    model = line.model,
                    hsnSac = line.hsnSac,
                    quantity = line.quantity,
                    unitPrice = line.unitPrice,
                    gstRate = if (gstEnabled) line.gstRate else 0.0,
                    gstAmount = gstAmt,
                    lineTotal = base + gstAmt
                )
            }

            val grandTotal = (subtotal + totalGst - discount).coerceAtLeast(0.0)
            val safeReceived = amountReceived.coerceIn(0.0, grandTotal)
            val balance = (grandTotal - safeReceived).coerceAtLeast(0.0)
            val paymentStatus = when {
                balance <= 0.01 -> "Paid"
                safeReceived > 0.0 -> "Partial"
                else -> "Pending"
            }

            val invoice = InvoiceItem(
                id = docRef.id,
                invoiceNumber = invoiceNumber,
                customerId = customerId,
                customerName = customerName.ifBlank { "Walk-in Customer" },
                customerPhone = customerPhone.trim(),
                customerGstin = customerGstin.trim(),
                gstEnabled = gstEnabled,
                subtotal = subtotal,
                gstAmount = totalGst,
                discount = discount,
                grandTotal = grandTotal,
                amountReceived = safeReceived,
                outstandingBalance = balance,
                paymentReceivedDate = paymentReceivedDate.trim(),
                paymentNotes = paymentNotes.trim(),
                paymentStatus = paymentStatus,
                warrantyDetails = warrantyDetails.trim(),
                notes = notes.trim(),
                items = computedItems,
                createdAt = Timestamp.now(),
                updatedAt = Timestamp.now()
            )

            // Fetch stock snapshots for referenced products before batch write
            val stockUpdates = mutableListOf<Pair<String, Long>>()
            for (line in lines) {
                if (line.productId.isNotBlank()) {
                    val pSnap = db.collection("products").document(line.productId).get().await()
                    if (pSnap.exists()) {
                        val currentStock = pSnap.getLong("stockQty") ?: 0L
                        val nextStock = (currentStock - line.quantity).coerceAtLeast(0L)
                        stockUpdates.add(line.productId to nextStock)
                    }
                }
            }

            val batch = db.batch()
            batch.set(docRef, invoice.toCreateMap())
            stockUpdates.forEach { (prodId, nextStock) ->
                batch.update(
                    db.collection("products").document(prodId),
                    mapOf("stockQty" to nextStock, "updatedAt" to FieldValue.serverTimestamp())
                )
            }
            if (customerId.isNotBlank()) {
                batch.update(
                    db.collection("customers").document(customerId),
                    mapOf(
                        "totalSpent" to FieldValue.increment(grandTotal),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                )
            }
            batch.commit().await()
            Result.success(invoice)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun updateInvoicePaymentRecord(
        invoiceId: String,
        grandTotal: Double,
        amountReceived: Double,
        paymentReceivedDate: String,
        paymentNotes: String
    ): Result<Unit> {
        val docRef = db.collection("invoices").document(invoiceId)
        return try {
            requireAdminUid()
            val safeReceived = amountReceived.coerceIn(0.0, grandTotal)
            val balance = (grandTotal - safeReceived).coerceAtLeast(0.0)
            val status = when {
                balance <= 0.01 -> "Paid"
                safeReceived > 0.0 -> "Partial"
                else -> "Pending"
            }
            docRef.update(
                mapOf(
                    "amountReceived" to safeReceived,
                    "outstandingBalance" to balance,
                    "paymentReceivedDate" to paymentReceivedDate.trim(),
                    "paymentNotes" to paymentNotes.trim(),
                    "paymentStatus" to status,
                    "updatedAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun deleteInvoice(invoiceId: String): Result<Unit> {
        val docRef = db.collection("invoices").document(invoiceId)
        return try {
            requireAdminUid()
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun saveRepair(repair: RepairTicketItem): Result<String> {
        val isCreate = repair.id.isBlank()
        val docRef = if (isCreate) db.collection("repairs").document() else db.collection("repairs").document(repair.id)
        return try {
            requireAdminUid()
            val finalRepair = if (isCreate && repair.ticketNumber.isBlank()) {
                repair.copy(ticketNumber = "REP-${(1000..9999).random()}")
            } else {
                repair
            }
            docRef.set(finalRepair.toFirestoreMap(isCreate)).await()
            Result.success(docRef.id)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, if (isCreate) OperationType.CREATE else OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun deleteRepair(repairId: String): Result<Unit> {
        val docRef = db.collection("repairs").document(repairId)
        return try {
            requireAdminUid()
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun recordPurchase(
        supplierId: String,
        supplierName: String,
        referenceNo: String,
        productId: String,
        productName: String,
        quantity: Long,
        unitCost: Double,
        paymentStatus: String,
        notes: String
    ): Result<Unit> {
        val docRef = db.collection("purchases").document()
        return try {
            requireAdminUid()
            require(quantity > 0) { "Purchase quantity must be at least 1" }
            val purchase = PurchaseItem(
                supplierId = supplierId,
                supplierName = supplierName,
                referenceNo = referenceNo,
                productId = productId,
                productName = productName,
                quantity = quantity,
                unitCost = unitCost,
                totalCost = quantity * unitCost,
                paymentStatus = paymentStatus,
                notes = notes
            )
            val batch = db.batch()
            batch.set(docRef, purchase.toFirestoreMap(isCreate = true))
            if (productId.isNotBlank()) {
                val pSnap = db.collection("products").document(productId).get().await()
                if (pSnap.exists()) {
                    val curStock = pSnap.getLong("stockQty") ?: 0L
                    batch.update(
                        db.collection("products").document(productId),
                        mapOf(
                            "stockQty" to (curStock + quantity),
                            "costPrice" to unitCost,
                            "updatedAt" to FieldValue.serverTimestamp()
                        )
                    )
                }
            }
            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun updatePurchase(purchase: PurchaseItem): Result<Unit> {
        val docRef = db.collection("purchases").document(purchase.id)
        return try {
            requireAdminUid()
            require(purchase.id.isNotBlank()) { "Purchase ID is required." }
            require(purchase.supplierName.isNotBlank()) { "Supplier name is required." }
            require(purchase.productName.isNotBlank()) { "Product name is required." }
            require(purchase.quantity >= 1L) { "Purchase quantity must be at least 1." }
            require(purchase.unitCost >= 0.0) { "Unit cost cannot be negative." }

            val existingSnap = docRef.get().await()
            val oldProductId = existingSnap.getString("productId") ?: ""
            val oldQuantity = existingSnap.getLong("quantity") ?: purchase.quantity
            val existingCreatedAt = existingSnap.getTimestamp("createdAt") ?: purchase.createdAt

            val totalCost = purchase.quantity * purchase.unitCost
            val updated = purchase.copy(
                totalCost = totalCost,
                createdAt = existingCreatedAt
            )

            val batch = db.batch()
            batch.set(docRef, updated.toFirestoreMap(isCreate = false))

            if (oldProductId == purchase.productId) {
                if (purchase.productId.isNotBlank()) {
                    val prodRef = db.collection("products").document(purchase.productId)
                    val pSnap = prodRef.get().await()
                    if (pSnap.exists()) {
                        val curStock = pSnap.getLong("stockQty") ?: 0L
                        val delta = purchase.quantity - oldQuantity
                        batch.update(
                            prodRef,
                            mapOf(
                                "stockQty" to (curStock + delta).coerceAtLeast(0L),
                                "costPrice" to purchase.unitCost,
                                "updatedAt" to FieldValue.serverTimestamp()
                            )
                        )
                    }
                }
            } else {
                if (oldProductId.isNotBlank()) {
                    val oldRef = db.collection("products").document(oldProductId)
                    val oldSnap = oldRef.get().await()
                    if (oldSnap.exists()) {
                        val curStock = oldSnap.getLong("stockQty") ?: 0L
                        batch.update(
                            oldRef,
                            mapOf(
                                "stockQty" to (curStock - oldQuantity).coerceAtLeast(0L),
                                "updatedAt" to FieldValue.serverTimestamp()
                            )
                        )
                    }
                }
                if (purchase.productId.isNotBlank()) {
                    val newRef = db.collection("products").document(purchase.productId)
                    val newSnap = newRef.get().await()
                    if (newSnap.exists()) {
                        val curStock = newSnap.getLong("stockQty") ?: 0L
                        batch.update(
                            newRef,
                            mapOf(
                                "stockQty" to (curStock + purchase.quantity).coerceAtLeast(0L),
                                "costPrice" to purchase.unitCost,
                                "updatedAt" to FieldValue.serverTimestamp()
                            )
                        )
                    }
                }
            }

            batch.commit().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun deletePurchase(purchaseId: String): Result<Unit> {
        val docRef = db.collection("purchases").document(purchaseId)
        return try {
            requireAdminUid()
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun saveExpense(expense: ExpenseItem): Result<String> {
        val isCreate = expense.id.isBlank()
        val docRef = if (isCreate) db.collection("expenses").document() else db.collection("expenses").document(expense.id)
        return try {
            requireAdminUid()
            if (isCreate) {
                docRef.set(expense.toCreateMap()).await()
            } else {
                docRef.update(
                    mapOf(
                        "title" to expense.title.trim(),
                        "category" to expense.category.trim(),
                        "amount" to expense.amount,
                        "paymentMethod" to expense.paymentMethod.trim(),
                        "notes" to expense.notes.trim(),
                        "updatedAt" to FieldValue.serverTimestamp()
                    )
                ).await()
            }
            Result.success(docRef.id)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, if (isCreate) OperationType.CREATE else OperationType.UPDATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun deleteExpense(expenseId: String): Result<Unit> {
        val docRef = db.collection("expenses").document(expenseId)
        return try {
            requireAdminUid()
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun addAuthorizedEmail(email: String): Result<Unit> {
        val normalized = email.trim().lowercase()
        val docRef = db.collection("authorized_emails").document(normalized)
        return try {
            requireAdminUid()
            require(normalized.contains("@")) { "Enter a valid email address" }
            docRef.set(
                mapOf(
                    "email" to normalized,
                    "role" to "admin",
                    "createdAt" to FieldValue.serverTimestamp()
                )
            ).await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.CREATE, docRef.path)
            Result.failure(e)
        }
    }

    override suspend fun removeAuthorizedEmail(email: String): Result<Unit> {
        val normalized = email.trim().lowercase()
        val docRef = db.collection("authorized_emails").document(normalized)
        return try {
            requireAdminUid()
            docRef.delete().await()
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            handleFirestoreError(e, OperationType.DELETE, docRef.path)
            Result.failure(e)
        }
    }
}
