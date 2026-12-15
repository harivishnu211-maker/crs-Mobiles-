package com.example.ui

import android.content.Context
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.example.data.model.AdminPrivateSettings
import com.example.data.model.AuthorizedEmailItem
import com.example.data.model.CustomerItem
import com.example.data.model.ExpenseItem
import com.example.data.model.InvoiceItem
import com.example.data.model.ProductItem
import com.example.data.model.PublicShopConfig
import com.example.data.model.PurchaseItem
import com.example.data.model.RepairTicketItem
import com.example.data.model.ServiceRequestItem
import com.example.data.model.SupplierItem
import com.example.data.model.WhatsAppOrderItem
import com.example.data.remote.CrsRepository
import com.example.data.remote.FirestoreCrsRepository
import com.example.data.remote.InvoiceLineDraft
import com.example.util.CartItem
import com.google.firebase.firestore.FirebaseFirestoreException
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

private fun <T> Flow<T>.safeStateIn(
    viewModel: ViewModel,
    scope: kotlinx.coroutines.CoroutineScope,
    initialValue: T,
    onError: (String) -> Unit
): StateFlow<T> = this
    .catch { error ->
        val fsError = generateSequence(error) { it.cause }
            .filterIsInstance<FirebaseFirestoreException>()
            .firstOrNull()
        if (fsError == null && error is CancellationException) throw error
        onError(fsError?.localizedMessage ?: error.localizedMessage ?: "Unable to sync data.")
    }
    .stateIn(scope, SharingStarted.WhileSubscribed(5000), initialValue)

class ShopViewModel(
    private val repository: CrsRepository
) : ViewModel() {

    private val _storefrontError = MutableStateFlow<String?>(null)
    val storefrontError: StateFlow<String?> = _storefrontError.asStateFlow()

    val products: StateFlow<List<ProductItem>> = repository.observePublicProducts()
        .safeStateIn(this, viewModelScope, emptyList()) { msg ->
            _storefrontError.value = msg
        }

    val shopConfig: StateFlow<PublicShopConfig> = repository.observePublicShopConfig()
        .safeStateIn(this, viewModelScope, PublicShopConfig()) { msg ->
            _storefrontError.value = msg
        }

    private val _cartItems = MutableStateFlow<List<CartItem>>(emptyList())
    val cartItems: StateFlow<List<CartItem>> = _cartItems.asStateFlow()

    private val _isSubmittingService = MutableStateFlow(false)
    val isSubmittingService: StateFlow<Boolean> = _isSubmittingService.asStateFlow()

    fun clearError() {
        _storefrontError.value = null
    }

    fun addToCart(product: ProductItem, quantity: Long = 1L) {
        if (product.stockQty <= 0L) return
        val addQty = quantity.coerceAtLeast(1L)
        _cartItems.update { current ->
            val existing = current.find { it.product.id == product.id }
            if (existing != null) {
                val nextQty = (existing.quantity + addQty).coerceAtMost(product.stockQty)
                current.map {
                    if (it.product.id == product.id) it.copy(quantity = nextQty) else it
                }
            } else {
                current + CartItem(product, addQty.coerceAtMost(product.stockQty))
            }
        }
    }

    fun updateCartQuantity(productId: String, delta: Long) {
        _cartItems.update { current ->
            current.mapNotNull { item ->
                if (item.product.id != productId) {
                    item
                } else {
                    val nextQty = item.quantity + delta
                    when {
                        nextQty <= 0L -> null
                        nextQty > item.product.stockQty -> item
                        else -> item.copy(quantity = nextQty)
                    }
                }
            }
        }
    }

    fun clearCart() {
        _cartItems.value = emptyList()
    }

    fun submitServiceRequest(
        request: ServiceRequestItem,
        onResult: (Result<String>) -> Unit
    ) {
        viewModelScope.launch {
            _isSubmittingService.value = true
            val res = repository.submitServiceRequest(request)
            _isSubmittingService.value = false
            onResult(res)
        }
    }

    companion object {
        fun factory(context: Context): ViewModelProvider.Factory = viewModelFactory {
            initializer {
                ShopViewModel(FirestoreCrsRepository(context.applicationContext))
            }
        }
    }
}

class AdminViewModel(
    private val repository: CrsRepository,
    val currentUserId: String,
    val currentUserEmail: String
) : ViewModel() {

    private val _statusMessage = MutableStateFlow<String?>(null)
    val statusMessage: StateFlow<String?> = _statusMessage.asStateFlow()

    private fun reportError(msg: String) {
        _statusMessage.value = msg
    }

    fun clearStatusMessage() {
        _statusMessage.value = null
    }

    val products: StateFlow<List<ProductItem>> = repository.observeAllProducts()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    val publicShopConfig: StateFlow<PublicShopConfig> = repository.observePublicShopConfig()
        .safeStateIn(this, viewModelScope, PublicShopConfig(), ::reportError)

    val adminSettings: StateFlow<AdminPrivateSettings> = repository.observeAdminSettings()
        .safeStateIn(this, viewModelScope, AdminPrivateSettings(), ::reportError)

    val serviceRequests: StateFlow<List<ServiceRequestItem>> = repository.observeServiceRequests()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    val whatsAppOrders: StateFlow<List<WhatsAppOrderItem>> = repository.observeWhatsAppOrders()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    val customers: StateFlow<List<CustomerItem>> = repository.observeCustomers()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    val suppliers: StateFlow<List<SupplierItem>> = repository.observeSuppliers()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    val invoices: StateFlow<List<InvoiceItem>> = repository.observeInvoices()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    val repairs: StateFlow<List<RepairTicketItem>> = repository.observeRepairs()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    val purchases: StateFlow<List<PurchaseItem>> = repository.observePurchases()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    val expenses: StateFlow<List<ExpenseItem>> = repository.observeExpenses()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    val authorizedEmails: StateFlow<List<AuthorizedEmailItem>> = repository.observeAuthorizedEmails()
        .safeStateIn(this, viewModelScope, emptyList(), ::reportError)

    fun saveProduct(product: ProductItem, onComplete: (Result<String>) -> Unit = {}) {
        viewModelScope.launch {
            val res = repository.saveProduct(product)
            res.onFailure { reportError(it.localizedMessage ?: "Failed to save product.") }
            onComplete(res)
        }
    }

    fun deleteProduct(productId: String) {
        viewModelScope.launch {
            repository.deleteProduct(productId)
                .onFailure { reportError(it.localizedMessage ?: "Failed to delete product.") }
        }
    }

    fun adjustStock(productId: String, delta: Long) {
        viewModelScope.launch {
            repository.adjustProductStock(productId, delta)
                .onFailure { reportError(it.localizedMessage ?: "Failed to adjust stock.") }
        }
    }

    fun seedStarterCatalog(onComplete: (Result<Unit>) -> Unit = {}) {
        viewModelScope.launch {
            val res = repository.seedStarterCatalog()
            res.onSuccess { _statusMessage.value = "Starter CRS catalog added." }
            res.onFailure { reportError(it.localizedMessage ?: "Failed to add starter catalog.") }
            onComplete(res)
        }
    }

    fun saveWhatsAppOrder(order: WhatsAppOrderItem, onComplete: (Result<String>) -> Unit = {}) {
        viewModelScope.launch {
            val res = repository.saveWhatsAppOrder(order)
            res.onFailure { reportError(it.localizedMessage ?: "Failed to save WhatsApp order.") }
            onComplete(res)
        }
    }

    fun deleteWhatsAppOrder(orderId: String) {
        viewModelScope.launch {
            repository.deleteWhatsAppOrder(orderId)
                .onFailure { reportError(it.localizedMessage ?: "Failed to delete order.") }
        }
    }

    fun updateServiceRequestStatus(requestId: String, status: String) {
        viewModelScope.launch {
            repository.updateServiceRequestStatus(requestId, status)
                .onFailure { reportError(it.localizedMessage ?: "Failed to update request status.") }
        }
    }

    fun deleteServiceRequest(requestId: String) {
        viewModelScope.launch {
            repository.deleteServiceRequest(requestId)
                .onFailure { reportError(it.localizedMessage ?: "Failed to delete service request.") }
        }
    }

    fun convertServiceRequestToRepair(request: ServiceRequestItem, onComplete: (Result<String>) -> Unit = {}) {
        viewModelScope.launch {
            val ticket = RepairTicketItem(
                customerName = request.customerName,
                customerPhone = request.customerPhone,
                deviceBrand = request.deviceBrand.ifBlank { "Mobile" },
                deviceModel = request.deviceModel.ifBlank { request.productName.ifBlank { "Device" } },
                issueDescription = request.issueDescription,
                photoBase64 = request.photoBase64,
                notes = request.notes,
                status = "Received"
            )
            val saveRes = repository.saveRepair(ticket)
            if (saveRes.isSuccess) {
                repository.updateServiceRequestStatus(request.id, "Converted")
                _statusMessage.value = "Service request converted to repair ticket."
            } else {
                reportError(saveRes.exceptionOrNull()?.localizedMessage ?: "Conversion failed.")
            }
            onComplete(saveRes)
        }
    }

    fun saveCustomer(customer: CustomerItem) {
        viewModelScope.launch {
            repository.saveCustomer(customer)
                .onFailure { reportError(it.localizedMessage ?: "Failed to save customer.") }
        }
    }

    fun deleteCustomer(customerId: String) {
        viewModelScope.launch {
            repository.deleteCustomer(customerId)
                .onFailure { reportError(it.localizedMessage ?: "Failed to delete customer.") }
        }
    }

    fun saveSupplier(supplier: SupplierItem) {
        viewModelScope.launch {
            repository.saveSupplier(supplier)
                .onFailure { reportError(it.localizedMessage ?: "Failed to save supplier.") }
        }
    }

    fun deleteSupplier(supplierId: String) {
        viewModelScope.launch {
            repository.deleteSupplier(supplierId)
                .onFailure { reportError(it.localizedMessage ?: "Failed to delete supplier.") }
        }
    }

    fun createInvoice(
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
        onResult: (Result<InvoiceItem>) -> Unit
    ) {
        viewModelScope.launch {
            val res = repository.createInvoice(
                customerId = customerId,
                customerName = customerName,
                customerPhone = customerPhone,
                customerGstin = customerGstin,
                gstEnabled = gstEnabled,
                discount = discount,
                amountReceived = amountReceived,
                paymentReceivedDate = paymentReceivedDate,
                paymentNotes = paymentNotes,
                warrantyDetails = warrantyDetails,
                notes = notes,
                lines = lines
            )
            res.onFailure { reportError(it.localizedMessage ?: "Failed to create invoice.") }
            onResult(res)
        }
    }

    fun updateInvoicePaymentRecord(
        invoiceId: String,
        grandTotal: Double,
        amountReceived: Double,
        paymentReceivedDate: String,
        paymentNotes: String
    ) {
        viewModelScope.launch {
            repository.updateInvoicePaymentRecord(
                invoiceId = invoiceId,
                grandTotal = grandTotal,
                amountReceived = amountReceived,
                paymentReceivedDate = paymentReceivedDate,
                paymentNotes = paymentNotes
            )
                .onSuccess { _statusMessage.value = "Payment record updated." }
                .onFailure { reportError(it.localizedMessage ?: "Failed to update payment record.") }
        }
    }

    fun deleteInvoice(invoiceId: String) {
        viewModelScope.launch {
            repository.deleteInvoice(invoiceId)
                .onFailure { reportError(it.localizedMessage ?: "Failed to delete invoice.") }
        }
    }

    fun saveRepair(repair: RepairTicketItem) {
        viewModelScope.launch {
            repository.saveRepair(repair)
                .onFailure { reportError(it.localizedMessage ?: "Failed to save repair ticket.") }
        }
    }

    fun deleteRepair(repairId: String) {
        viewModelScope.launch {
            repository.deleteRepair(repairId)
                .onFailure { reportError(it.localizedMessage ?: "Failed to delete repair ticket.") }
        }
    }

    fun recordPurchase(
        supplierId: String,
        supplierName: String,
        referenceNo: String,
        productId: String,
        productName: String,
        quantity: Long,
        unitCost: Double,
        paymentStatus: String,
        notes: String
    ) {
        viewModelScope.launch {
            repository.recordPurchase(
                supplierId = supplierId,
                supplierName = supplierName,
                referenceNo = referenceNo,
                productId = productId,
                productName = productName,
                quantity = quantity,
                unitCost = unitCost,
                paymentStatus = paymentStatus,
                notes = notes
            ).onFailure { reportError(it.localizedMessage ?: "Failed to record purchase.") }
        }
    }

    fun updatePurchase(purchase: PurchaseItem) {
        viewModelScope.launch {
            repository.updatePurchase(purchase)
                .onSuccess { _statusMessage.value = "Purchase details updated." }
                .onFailure { reportError(it.localizedMessage ?: "Failed to update purchase.") }
        }
    }

    fun deletePurchase(purchaseId: String) {
        viewModelScope.launch {
            repository.deletePurchase(purchaseId)
                .onFailure { reportError(it.localizedMessage ?: "Failed to delete purchase.") }
        }
    }

    fun saveExpense(expense: ExpenseItem) {
        viewModelScope.launch {
            repository.saveExpense(expense)
                .onFailure { reportError(it.localizedMessage ?: "Failed to save expense.") }
        }
    }

    fun deleteExpense(expenseId: String) {
        viewModelScope.launch {
            repository.deleteExpense(expenseId)
                .onFailure { reportError(it.localizedMessage ?: "Failed to delete expense.") }
        }
    }

    fun saveShopAndAdminSettings(publicConfig: PublicShopConfig, adminSettings: AdminPrivateSettings) {
        viewModelScope.launch {
            repository.saveShopAndAdminSettings(publicConfig, adminSettings)
                .onSuccess { _statusMessage.value = "Shop settings saved." }
                .onFailure { reportError(it.localizedMessage ?: "Failed to save settings.") }
        }
    }

    fun addAuthorizedEmail(email: String) {
        viewModelScope.launch {
            repository.addAuthorizedEmail(email)
                .onSuccess { _statusMessage.value = "Authorized admin email added." }
                .onFailure { reportError(it.localizedMessage ?: "Failed to add authorized email.") }
        }
    }

    fun removeAuthorizedEmail(email: String) {
        viewModelScope.launch {
            repository.removeAuthorizedEmail(email)
                .onSuccess { _statusMessage.value = "Authorized email removed." }
                .onFailure { reportError(it.localizedMessage ?: "Failed to remove authorized email.") }
        }
    }

    companion object {
        fun factory(
            context: Context,
            currentUserId: String,
            currentUserEmail: String
        ): ViewModelProvider.Factory = viewModelFactory {
            initializer {
                AdminViewModel(
                    repository = FirestoreCrsRepository(context.applicationContext),
                    currentUserId = currentUserId,
                    currentUserEmail = currentUserEmail
                )
            }
        }
    }
}
