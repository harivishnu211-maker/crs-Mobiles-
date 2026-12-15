package com.example

import android.content.Context
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performScrollToNode
import androidx.compose.ui.test.performTextInput
import androidx.test.core.app.ApplicationProvider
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
import com.example.data.remote.CrsRepository
import com.example.data.remote.InvoiceLineDraft
import com.example.ui.AdminViewModel
import com.example.ui.ShopViewModel
import com.example.ui.shop.ShopScreen
import com.example.ui.theme.CrsTheme
import com.example.util.PdfInvoiceGenerator
import com.example.util.WhatsAppHelper
import com.google.firebase.Timestamp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.resetMain
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.test.setMain
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

private class FakeCrsRepository : CrsRepository {
    val productsFlow = MutableStateFlow(
        listOf(
            ProductItem(
                id = "prod_sam_s25u",
                name = "Samsung Galaxy S25 Ultra (512GB)",
                brand = "Samsung",
                model = "SM-S938B",
                category = "Smartphones",
                sku = "CRS-SAM-S25U",
                warrantyInfo = "1 Year Samsung India Warranty",
                costPrice = 112000.0,
                sellPrice = 129999.0,
                gstRate = 18.0,
                stockQty = 4L,
                lowStockThreshold = 2L,
                activeOnStore = true,
                featured = true
            ),
            ProductItem(
                id = "prod_apple_16p",
                name = "iPhone 16 Pro (256GB)",
                brand = "Apple",
                model = "A3293",
                category = "Smartphones",
                sku = "CRS-APL-16P256",
                warrantyInfo = "1 Year Apple Warranty",
                costPrice = 104000.0,
                sellPrice = 119900.0,
                gstRate = 18.0,
                stockQty = 5L,
                lowStockThreshold = 2L,
                activeOnStore = true,
                featured = true
            )
        )
    )
    val shopConfigFlow = MutableStateFlow(PublicShopConfig())
    val adminSettingsFlow = MutableStateFlow(AdminPrivateSettings(email = "harivishnu211@gmail.com"))
    val serviceRequestsFlow = MutableStateFlow<List<ServiceRequestItem>>(emptyList())
    val whatsAppOrdersFlow = MutableStateFlow<List<WhatsAppOrderItem>>(emptyList())
    val customersFlow = MutableStateFlow<List<CustomerItem>>(emptyList())
    val suppliersFlow = MutableStateFlow<List<SupplierItem>>(emptyList())
    val invoicesFlow = MutableStateFlow<List<InvoiceItem>>(emptyList())
    val repairsFlow = MutableStateFlow<List<RepairTicketItem>>(emptyList())
    val purchasesFlow = MutableStateFlow<List<PurchaseItem>>(emptyList())
    val expensesFlow = MutableStateFlow<List<ExpenseItem>>(emptyList())
    val authorizedEmailsFlow = MutableStateFlow<List<AuthorizedEmailItem>>(emptyList())

    override fun observePublicProducts(): Flow<List<ProductItem>> =
        productsFlow.map { list -> list.filter { it.activeOnStore } }

    override fun observePublicShopConfig(): Flow<PublicShopConfig> = shopConfigFlow

    override suspend fun submitServiceRequest(request: ServiceRequestItem): Result<String> {
        val id = "srv_${serviceRequestsFlow.value.size + 1}"
        serviceRequestsFlow.update { listOf(request.copy(id = id, status = "New", createdAt = Timestamp.now())) + it }
        return Result.success(id)
    }

    override fun observeAllProducts(): Flow<List<ProductItem>> = productsFlow
    override fun observeAdminSettings(): Flow<AdminPrivateSettings> = adminSettingsFlow
    override fun observeServiceRequests(): Flow<List<ServiceRequestItem>> = serviceRequestsFlow
    override fun observeWhatsAppOrders(): Flow<List<WhatsAppOrderItem>> = whatsAppOrdersFlow
    override fun observeCustomers(): Flow<List<CustomerItem>> = customersFlow
    override fun observeSuppliers(): Flow<List<SupplierItem>> = suppliersFlow
    override fun observeInvoices(): Flow<List<InvoiceItem>> = invoicesFlow
    override fun observeRepairs(): Flow<List<RepairTicketItem>> = repairsFlow
    override fun observePurchases(): Flow<List<PurchaseItem>> = purchasesFlow
    override fun observeExpenses(): Flow<List<ExpenseItem>> = expensesFlow
    override fun observeAuthorizedEmails(): Flow<List<AuthorizedEmailItem>> = authorizedEmailsFlow

    override suspend fun saveProduct(product: ProductItem): Result<String> {
        val id = product.id.ifBlank { "prod_${productsFlow.value.size + 1}" }
        val saved = product.copy(id = id)
        productsFlow.update { list -> list.filterNot { it.id == id } + saved }
        return Result.success(id)
    }

    override suspend fun deleteProduct(productId: String): Result<Unit> {
        productsFlow.update { list -> list.filterNot { it.id == productId } }
        return Result.success(Unit)
    }

    override suspend fun adjustProductStock(productId: String, delta: Long): Result<Unit> {
        productsFlow.update { list ->
            list.map { if (it.id == productId) it.copy(stockQty = (it.stockQty + delta).coerceAtLeast(0L)) else it }
        }
        return Result.success(Unit)
    }

    override suspend fun seedStarterCatalog(): Result<Unit> = Result.success(Unit)

    override suspend fun saveShopAndAdminSettings(publicConfig: PublicShopConfig, adminSettings: AdminPrivateSettings): Result<Unit> {
        shopConfigFlow.value = publicConfig
        adminSettingsFlow.value = adminSettings
        return Result.success(Unit)
    }

    override suspend fun updateServiceRequestStatus(requestId: String, status: String): Result<Unit> {
        serviceRequestsFlow.update { list ->
            list.map { if (it.id == requestId) it.copy(status = status) else it }
        }
        return Result.success(Unit)
    }

    override suspend fun deleteServiceRequest(requestId: String): Result<Unit> {
        serviceRequestsFlow.update { list -> list.filterNot { it.id == requestId } }
        return Result.success(Unit)
    }

    override suspend fun saveWhatsAppOrder(order: WhatsAppOrderItem): Result<String> {
        val id = order.id.ifBlank { "wa_${whatsAppOrdersFlow.value.size + 1}" }
        val ref = order.orderRef.ifBlank { "WA-1001" }
        val saved = order.copy(id = id, orderRef = ref, createdAt = order.createdAt ?: Timestamp.now())
        whatsAppOrdersFlow.update { list -> list.filterNot { it.id == id } + saved }
        return Result.success(id)
    }

    override suspend fun deleteWhatsAppOrder(orderId: String): Result<Unit> {
        whatsAppOrdersFlow.update { list -> list.filterNot { it.id == orderId } }
        return Result.success(Unit)
    }

    override suspend fun saveCustomer(customer: CustomerItem): Result<String> {
        val id = customer.id.ifBlank { "cust_${customersFlow.value.size + 1}" }
        customersFlow.update { list -> list.filterNot { it.id == id } + customer.copy(id = id) }
        return Result.success(id)
    }

    override suspend fun deleteCustomer(customerId: String): Result<Unit> {
        customersFlow.update { list -> list.filterNot { it.id == customerId } }
        return Result.success(Unit)
    }

    override suspend fun saveSupplier(supplier: SupplierItem): Result<String> = Result.success("sup_1")
    override suspend fun deleteSupplier(supplierId: String): Result<Unit> = Result.success(Unit)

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
        val id = "inv_${invoicesFlow.value.size + 1}"
        val num = "CRS-261214-100${invoicesFlow.value.size + 1}"
        var subtotal = 0.0
        var gstAmt = 0.0
        val items = lines.map { l ->
            val base = l.unitPrice * l.quantity
            val g = if (gstEnabled) base * l.gstRate / 100.0 else 0.0
            subtotal += base
            gstAmt += g
            InvoiceLineItem(
                productId = l.productId,
                productName = l.productName,
                brand = l.brand,
                model = l.model,
                quantity = l.quantity,
                unitPrice = l.unitPrice,
                gstRate = if (gstEnabled) l.gstRate else 0.0,
                gstAmount = g,
                lineTotal = base + g
            )
        }
        val grandTotal = (subtotal + gstAmt - discount).coerceAtLeast(0.0)
        val received = amountReceived.coerceIn(0.0, grandTotal)
        val balance = (grandTotal - received).coerceAtLeast(0.0)
        val status = when {
            balance <= 0.01 -> "Paid"
            received > 0.0 -> "Partial"
            else -> "Pending"
        }
        val invoice = InvoiceItem(
            id = id,
            invoiceNumber = num,
            customerId = customerId,
            customerName = customerName,
            customerPhone = customerPhone,
            customerGstin = customerGstin,
            gstEnabled = gstEnabled,
            subtotal = subtotal,
            gstAmount = gstAmt,
            discount = discount,
            grandTotal = grandTotal,
            amountReceived = received,
            outstandingBalance = balance,
            paymentReceivedDate = paymentReceivedDate,
            paymentNotes = paymentNotes,
            paymentStatus = status,
            warrantyDetails = warrantyDetails,
            notes = notes,
            items = items,
            createdAt = Timestamp.now()
        )
        invoicesFlow.update { listOf(invoice) + it }
        lines.forEach { line ->
            if (line.productId.isNotBlank()) {
                adjustProductStock(line.productId, -line.quantity)
            }
        }
        return Result.success(invoice)
    }

    override suspend fun updateInvoicePaymentRecord(
        invoiceId: String,
        grandTotal: Double,
        amountReceived: Double,
        paymentReceivedDate: String,
        paymentNotes: String
    ): Result<Unit> {
        val received = amountReceived.coerceIn(0.0, grandTotal)
        val balance = (grandTotal - received).coerceAtLeast(0.0)
        val status = when {
            balance <= 0.01 -> "Paid"
            received > 0.0 -> "Partial"
            else -> "Pending"
        }
        invoicesFlow.update { list ->
            list.map {
                if (it.id == invoiceId) {
                    it.copy(
                        amountReceived = received,
                        outstandingBalance = balance,
                        paymentReceivedDate = paymentReceivedDate,
                        paymentNotes = paymentNotes,
                        paymentStatus = status
                    )
                } else it
            }
        }
        return Result.success(Unit)
    }

    override suspend fun deleteInvoice(invoiceId: String): Result<Unit> {
        invoicesFlow.update { list -> list.filterNot { it.id == invoiceId } }
        return Result.success(Unit)
    }

    override suspend fun saveRepair(repair: RepairTicketItem): Result<String> {
        val id = repair.id.ifBlank { "rep_${repairsFlow.value.size + 1}" }
        val num = repair.ticketNumber.ifBlank { "REP-400${repairsFlow.value.size + 1}" }
        val saved = repair.copy(id = id, ticketNumber = num, createdAt = repair.createdAt ?: Timestamp.now())
        repairsFlow.update { list -> list.filterNot { it.id == id } + saved }
        return Result.success(id)
    }

    override suspend fun deleteRepair(repairId: String): Result<Unit> {
        repairsFlow.update { list -> list.filterNot { it.id == repairId } }
        return Result.success(Unit)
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
        val id = "pur_${purchasesFlow.value.size + 1}"
        val item = PurchaseItem(
            id = id,
            supplierId = supplierId,
            supplierName = supplierName,
            referenceNo = referenceNo,
            productId = productId,
            productName = productName,
            quantity = quantity,
            unitCost = unitCost,
            totalCost = quantity * unitCost,
            paymentStatus = paymentStatus,
            notes = notes,
            createdAt = Timestamp.now()
        )
        purchasesFlow.update { listOf(item) + it }
        if (productId.isNotBlank()) {
            adjustProductStock(productId, quantity)
        }
        return Result.success(Unit)
    }

    override suspend fun updatePurchase(purchase: PurchaseItem): Result<Unit> {
        val old = purchasesFlow.value.find { it.id == purchase.id }
        val updated = purchase.copy(totalCost = purchase.quantity * purchase.unitCost)
        purchasesFlow.update { list -> list.map { if (it.id == purchase.id) updated else it } }
        if (old != null && purchase.productId.isNotBlank() && old.productId == purchase.productId) {
            adjustProductStock(purchase.productId, purchase.quantity - old.quantity)
        }
        return Result.success(Unit)
    }

    override suspend fun deletePurchase(purchaseId: String): Result<Unit> = Result.success(Unit)
    override suspend fun saveExpense(expense: ExpenseItem): Result<String> = Result.success("exp_1")
    override suspend fun deleteExpense(expenseId: String): Result<Unit> = Result.success(Unit)
    override suspend fun addAuthorizedEmail(email: String): Result<Unit> = Result.success(Unit)
    override suspend fun removeAuthorizedEmail(email: String): Result<Unit> = Result.success(Unit)
}

@OptIn(ExperimentalCoroutinesApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class CrsWorkflowRobolectricTest {

    @get:Rule
    val composeRule = createComposeRule()

    private val testDispatcher = StandardTestDispatcher()

    @Before
    fun setup() {
        Dispatchers.setMain(testDispatcher)
    }

    @After
    fun tearDown() {
        Dispatchers.resetMain()
    }

    @Test
    fun `workflows 1 to 3 customer searches samsung selects quantity and builds whatsapp enquiry`() {
        val repo = FakeCrsRepository()
        val shopViewModel = ShopViewModel(repo)

        composeRule.setContent {
            CrsTheme {
                ShopScreen(
                    products = repo.productsFlow.value,
                    cartItems = emptyList(),
                    shopConfig = PublicShopConfig(),
                    isSubmittingService = false,
                    onAddToCart = shopViewModel::addToCart,
                    onUpdateCartQty = shopViewModel::updateCartQuantity,
                    onSubmitServiceRequest = shopViewModel::submitServiceRequest,
                    onOpenCart = {},
                    onOpenAdmin = {}
                )
            }
        }

        // 1. Customer searches for a Samsung mobile
        composeRule.onNodeWithTag("shop_grid").performScrollToNode(hasTestTag("shop_search_input"))
        composeRule.onNodeWithTag("shop_search_input").performTextInput("Samsung")
        composeRule.waitForIdle()

        composeRule.onNodeWithTag("shop_grid").performScrollToNode(hasTestTag("product_card_prod_sam_s25u"))
        composeRule.onNodeWithTag("product_card_prod_sam_s25u").assertIsDisplayed()

        // 2. Customer selects Samsung model and quantity (2)
        composeRule.onNodeWithTag("product_card_prod_sam_s25u").performClick()
        composeRule.waitForIdle()

        composeRule.onNodeWithTag("detail_qty_plus").performScrollTo().performClick()
        composeRule.onNodeWithTag("wa_order_name").performScrollTo().performTextInput("Arun Kumar")
        composeRule.onNodeWithTag("wa_order_phone").performScrollTo().performTextInput("9876543210")
        composeRule.onNodeWithTag("wa_order_message").performScrollTo().performTextInput("Please confirm Titanium Gray availability")
        composeRule.waitForIdle()

        composeRule.onNodeWithTag("product_order_whatsapp_button").performScrollTo().assertIsDisplayed()

        // 3. Verify WhatsApp prefilled message and wa.me/919943293140 URI
        val samsungProduct = repo.productsFlow.value.first { it.brand == "Samsung" }
        val message = WhatsAppHelper.buildSingleProductOrderMessage(
            shop = PublicShopConfig(),
            product = samsungProduct,
            quantity = 2L,
            customerName = "Arun Kumar",
            customerPhone = "9876543210",
            enquiryMessage = "Please confirm Titanium Gray availability"
        )
        assertTrue(message.contains("Arun Kumar"))
        assertTrue(message.contains("9876543210"))
        assertTrue(message.contains("Samsung SM-S938B"))
        assertTrue(message.contains("Quantity: 2"))
        assertTrue(message.contains("Order is confirmed only after CRS Shopping Centre responds"))

        val uri = WhatsAppHelper.buildWhatsAppUri("919943293140", message)
        assertTrue(uri.toString().startsWith("https://wa.me/919943293140?text="))
    }

    @Test
    fun `workflows 4 to 7 admin registers confirmed sale generates pdf shares whatsapp and persists history`() = runTest {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val repo = FakeCrsRepository()
        val adminViewModel = AdminViewModel(repo, currentUserId = "uid_owner", currentUserEmail = "harivishnu211@gmail.com")

        val collectorJob = launch(UnconfinedTestDispatcher(testScheduler)) {
            launch { adminViewModel.invoices.collect {} }
            launch { adminViewModel.products.collect {} }
        }

        // 4. Admin registers confirmed WhatsApp order & sale
        val waOrder = WhatsAppOrderItem(
            customerName = "Arun Kumar",
            customerPhone = "9876543210",
            productId = "prod_sam_s25u",
            productName = "Samsung Galaxy S25 Ultra (512GB)",
            brand = "Samsung",
            model = "SM-S938B",
            quantity = 2L,
            unitPrice = 129999.0,
            totalAmount = 259998.0,
            status = "Confirmed"
        )
        adminViewModel.saveWhatsAppOrder(waOrder)
        advanceUntilIdle()
        assertEquals(1, repo.whatsAppOrdersFlow.value.size)

        var createdInvoice: InvoiceItem? = null
        adminViewModel.createInvoice(
            customerId = "",
            customerName = "Arun Kumar",
            customerPhone = "9876543210",
            customerGstin = "",
            gstEnabled = false,
            discount = 1998.0,
            amountReceived = 200000.0,
            paymentReceivedDate = "14 Dec 2026",
            paymentNotes = "Advance paid at counter",
            warrantyDetails = "1 Year Samsung India Warranty",
            notes = "Confirmed WhatsApp Sale",
            lines = listOf(
                InvoiceLineDraft(
                    productId = "prod_sam_s25u",
                    productName = "Samsung Galaxy S25 Ultra (512GB)",
                    brand = "Samsung",
                    model = "SM-S938B",
                    quantity = 2L,
                    unitPrice = 129999.0,
                    gstRate = 18.0
                )
            )
        ) { res ->
            createdInvoice = res.getOrNull()
        }
        advanceUntilIdle()

        val invoice = createdInvoice
        assertNotNull(invoice)
        assertEquals(258000.0, invoice!!.grandTotal, 0.01)
        assertEquals(200000.0, invoice.amountReceived, 0.01)
        assertEquals(58000.0, invoice.outstandingBalance, 0.01)
        assertEquals("Partial", invoice.paymentStatus)

        // Stock deducted from 4 -> 2
        val updatedSamsung = repo.productsFlow.value.first { it.id == "prod_sam_s25u" }
        assertEquals(2L, updatedSamsung.stockQty)

        // 5. Admin generates digital PDF invoice file & FileProvider URI
        val pdfFile = PdfInvoiceGenerator.generateInvoicePdfFile(
            context = context,
            shop = PublicShopConfig(),
            adminSettings = AdminPrivateSettings(),
            invoice = invoice
        )
        assertNotNull("Expected generated PDF file in cacheDir/invoices (error=${PdfInvoiceGenerator.lastError})", pdfFile)
        assertTrue(pdfFile!!.exists())
        val pdfBytes = pdfFile.readBytes()
        assertTrue("Expected valid PDF bytes > 300", pdfBytes.size > 300)
        assertEquals("%PDF", String(pdfBytes, 0, 4, Charsets.US_ASCII))
        val pdfUri = PdfInvoiceGenerator.generateInvoicePdf(
            context = context,
            shop = PublicShopConfig(),
            adminSettings = AdminPrivateSettings(),
            invoice = invoice
        )
        assertNotNull("Expected non-null FileProvider URI for PDF (error=${PdfInvoiceGenerator.lastError})", pdfUri)

        // 6. Admin shares invoice summary/PDF through WhatsApp
        val invoiceCaption = WhatsAppHelper.buildInvoiceMessage(PublicShopConfig(), invoice)
        assertTrue(invoiceCaption.contains(invoice.invoiceNumber))
        assertTrue(invoiceCaption.contains("Arun Kumar"))
        assertTrue(invoiceCaption.contains("Samsung SM-S938B"))
        assertTrue(invoiceCaption.contains("1 Year Samsung India Warranty"))

        // 7. Invoice remains permanently in sales history and manual payment record updates cleanly
        assertEquals(1, adminViewModel.invoices.value.size)
        adminViewModel.updateInvoicePaymentRecord(
            invoiceId = invoice.id,
            grandTotal = invoice.grandTotal,
            amountReceived = 258000.0,
            paymentReceivedDate = "15 Dec 2026",
            paymentNotes = "Balance settled"
        )
        advanceUntilIdle()
        assertEquals("Paid", adminViewModel.invoices.value.first().paymentStatus)
        assertEquals(0.0, adminViewModel.invoices.value.first().outstandingBalance, 0.01)

        collectorJob.cancel()
    }

    @Test
    fun `workflows 8 and 9 customer submits mobile service and admin updates repair status history`() = runTest {
        val repo = FakeCrsRepository()
        val shopViewModel = ShopViewModel(repo)
        val adminViewModel = AdminViewModel(repo, currentUserId = "uid_owner", currentUserEmail = "harivishnu211@gmail.com")

        val collectorJob = launch(UnconfinedTestDispatcher(testScheduler)) {
            launch { adminViewModel.serviceRequests.collect {} }
            launch { adminViewModel.repairs.collect {} }
        }

        // 8. Customer submits a mobile phone for service with an attached photo
        var submitSuccess = false
        val samplePhotoB64 = "/9j/4AAQSkZJRgABAQAAAQABAAD/"
        shopViewModel.submitServiceRequest(
            ServiceRequestItem(
                customerName = "Priya Nair",
                customerPhone = "9840011223",
                enquiryType = "Service",
                deviceBrand = "Samsung",
                deviceModel = "Galaxy A55",
                issueDescription = "Display cracked after drop",
                photoBase64 = samplePhotoB64
            )
        ) { res ->
            submitSuccess = res.isSuccess
        }
        advanceUntilIdle()

        assertTrue(submitSuccess)
        assertEquals(1, adminViewModel.serviceRequests.value.size)
        val req = adminViewModel.serviceRequests.value.first()
        assertEquals(samplePhotoB64, req.photoBase64)

        // 9. Admin converts request to repair ticket (preserving photo) and updates repair status permanently
        adminViewModel.convertServiceRequestToRepair(req)
        advanceUntilIdle()

        assertEquals("Converted", adminViewModel.serviceRequests.value.first().status)
        assertEquals(1, adminViewModel.repairs.value.size)
        val ticket = adminViewModel.repairs.value.first()
        assertEquals("Received", ticket.status)
        assertEquals(samplePhotoB64, ticket.photoBase64)

        adminViewModel.saveRepair(ticket.copy(status = "Ready", finalCost = 4500.0))
        advanceUntilIdle()

        val savedTicket = adminViewModel.repairs.value.first()
        assertEquals("Ready", savedTicket.status)
        assertEquals(4500.0, savedTicket.finalCost, 0.01)

        val repairMsg = WhatsAppHelper.buildRepairUpdateMessage(PublicShopConfig(), savedTicket)
        assertTrue(repairMsg.contains("Samsung Galaxy A55"))
        assertTrue(repairMsg.contains("Ready"))

        collectorJob.cancel()
    }

    @Test
    fun `admin records and updates purchase information with inventory sync`() = runTest {
        val repo = FakeCrsRepository()
        val adminViewModel = AdminViewModel(repo, currentUserId = "uid_owner", currentUserEmail = "harivishnu211@gmail.com")

        val collectorJob = launch(UnconfinedTestDispatcher(testScheduler)) {
            launch { adminViewModel.purchases.collect {} }
            launch { adminViewModel.products.collect {} }
        }

        // Initial Samsung stock is 4; record purchase of 3 units
        adminViewModel.recordPurchase(
            supplierId = "sup_1",
            supplierName = "Metro Distributors",
            referenceNo = "INV-881",
            productId = "prod_sam_s25u",
            productName = "Samsung Galaxy S25 Ultra (512GB)",
            quantity = 3L,
            unitCost = 110000.0,
            paymentStatus = "Pending",
            notes = "Initial batch"
        )
        advanceUntilIdle()

        assertEquals(1, adminViewModel.purchases.value.size)
        assertEquals(7L, repo.productsFlow.value.first { it.id == "prod_sam_s25u" }.stockQty)

        // Admin updates purchased quantity (3 -> 5), unit cost, status (Pending -> Paid), reference & notes
        val existing = adminViewModel.purchases.value.first()
        adminViewModel.updatePurchase(
            existing.copy(
                referenceNo = "INV-881-UPDATED",
                quantity = 5L,
                unitCost = 108000.0,
                paymentStatus = "Paid",
                notes = "Corrected bill qty & settled"
            )
        )
        advanceUntilIdle()

        val updated = adminViewModel.purchases.value.first()
        assertEquals("INV-881-UPDATED", updated.referenceNo)
        assertEquals(5L, updated.quantity)
        assertEquals(540000.0, updated.totalCost, 0.01)
        assertEquals("Paid", updated.paymentStatus)
        assertEquals("Corrected bill qty & settled", updated.notes)
        assertEquals(9L, repo.productsFlow.value.first { it.id == "prod_sam_s25u" }.stockQty)

        collectorJob.cancel()
    }
}
