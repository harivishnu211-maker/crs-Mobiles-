package com.example.ui.shop

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.outlined.AdminPanelSettings
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material.icons.outlined.ShoppingBag
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.model.ProductItem
import com.example.data.model.PublicShopConfig
import com.example.data.model.ServiceRequestItem
import com.example.ui.components.CrsCard
import com.example.ui.components.CrsLogoBadge
import com.example.ui.components.CrsPrimaryButton
import com.example.ui.components.CrsSearchBar
import com.example.ui.components.CrsSecondaryButton
import com.example.ui.components.CrsTextField
import com.example.ui.components.EmptyStateView
import com.example.ui.components.PillTone
import com.example.ui.components.ProductThumbnail
import com.example.ui.components.ServicePhotoThumbnail
import com.example.ui.components.StatusPill
import com.example.ui.theme.CrsBlack
import com.example.ui.theme.CrsBorder
import com.example.ui.theme.CrsCrimson
import com.example.ui.theme.CrsInkSecondary
import com.example.ui.theme.CrsMonoFamily
import com.example.ui.theme.CrsSurfaceSubtle
import com.example.ui.theme.CrsWhite
import com.example.util.CartItem
import com.example.util.Formatters
import com.example.util.ImageStorageHelper
import com.example.util.WhatsAppHelper
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ShopScreen(
    products: List<ProductItem>,
    cartItems: List<CartItem>,
    shopConfig: PublicShopConfig,
    isSubmittingService: Boolean,
    onAddToCart: (ProductItem, Long) -> Unit,
    onUpdateCartQty: (String, Long) -> Unit,
    onSubmitServiceRequest: (ServiceRequestItem, (Result<String>) -> Unit) -> Unit,
    onOpenCart: () -> Unit,
    onOpenAdmin: () -> Unit
) {
    val context = LocalContext.current
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("All") }
    var inspectedProduct by remember { mutableStateOf<ProductItem?>(null) }
    var showServiceSheet by remember { mutableStateOf(false) }

    val categories = remember(products) {
        listOf("All") + products.map { it.category }.filter { it.isNotBlank() }.distinct().sorted()
    }

    val filteredProducts = remember(products, searchQuery, selectedCategory) {
        products.filter { product ->
            val matchesCat = selectedCategory == "All" || product.category.equals(selectedCategory, ignoreCase = true)
            val q = searchQuery.trim()
            val matchesQuery = q.isEmpty() ||
                product.name.contains(q, ignoreCase = true) ||
                product.brand.contains(q, ignoreCase = true) ||
                product.model.contains(q, ignoreCase = true) ||
                product.category.contains(q, ignoreCase = true) ||
                product.sku.contains(q, ignoreCase = true)
            matchesCat && matchesQuery
        }
    }

    val totalCartQty = cartItems.sumOf { it.quantity }
    val totalCartAmount = cartItems.sumOf { it.product.sellPrice * it.quantity }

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
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            CrsLogoBadge(modifier = Modifier.size(38.dp))
                            Column {
                                Text(
                                    text = shopConfig.shopName,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = CrsBlack,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = shopConfig.tagline,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = CrsInkSecondary,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    },
                    actions = {
                        IconButton(
                            onClick = onOpenCart,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .testTag("shop_cart_button")
                        ) {
                            BadgedBox(
                                badge = {
                                    if (totalCartQty > 0L) {
                                        Badge(containerColor = CrsBlack, contentColor = CrsWhite) {
                                            Text(totalCartQty.toString())
                                        }
                                    }
                                }
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.ShoppingBag,
                                    contentDescription = "Shopping Bag",
                                    tint = CrsBlack
                                )
                            }
                        }
                        IconButton(
                            onClick = onOpenAdmin,
                            modifier = Modifier
                                .minimumInteractiveComponentSize()
                                .testTag("open_admin_button")
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.AdminPanelSettings,
                                contentDescription = "Admin Panel",
                                tint = CrsBlack
                            )
                        }
                    }
                )
                HorizontalDivider(color = CrsBorder)
            }
        },
        bottomBar = {
            AnimatedVisibility(
                visible = totalCartQty > 0L,
                enter = slideInVertically { it } + fadeIn(),
                exit = slideOutVertically { it } + fadeOut()
            ) {
                Surface(
                    color = CrsWhite,
                    border = BorderStroke(1.dp, CrsBorder),
                    shadowElevation = 6.dp
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .navigationBarsPadding()
                            .padding(horizontal = 16.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column {
                            Text(
                                text = "$totalCartQty ${if (totalCartQty == 1L) "item" else "items"} in bag",
                                style = MaterialTheme.typography.bodySmall,
                                color = CrsInkSecondary
                            )
                            Text(
                                text = Formatters.currency(totalCartAmount, shopConfig.currencySymbol),
                                style = MaterialTheme.typography.titleMedium.copy(fontFamily = CrsMonoFamily),
                                color = CrsBlack
                            )
                        }
                        CrsPrimaryButton(
                            text = "Order on WhatsApp",
                            icon = Icons.AutoMirrored.Filled.Chat,
                            onClick = onOpenCart,
                            modifier = Modifier.testTag("sticky_checkout_button")
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        LazyVerticalGrid(
            columns = GridCells.Adaptive(minSize = 168.dp),
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .testTag("shop_grid"),
            contentPadding = PaddingValues(16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Editorial Storefront Hero & Mobile Service Card
            item(span = { GridItemSpan(maxLineSpan) }) {
                CrsCard(containerColor = CrsSurfaceSubtle) {
                    Column {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(152.dp)
                                .background(CrsWhite)
                        ) {
                            Image(
                                painter = painterResource(id = R.drawable.img_store_hero),
                                contentDescription = "CRS Shopping Centre showcase",
                                modifier = Modifier.fillMaxSize(),
                                contentScale = ContentScale.Crop
                            )
                        }
                        HorizontalDivider(color = CrsBorder)
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Column {
                                Text(
                                    text = "WhatsApp Direct Ordering & Mobile Service",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = CrsBlack
                                )
                                Spacer(Modifier.height(2.dp))
                                Text(
                                    text = "Browse mobiles & accessories, send an order enquiry on WhatsApp, or book a phone repair. Orders are confirmed only after CRS Shopping Centre responds.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = CrsInkSecondary
                                )
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                CrsSecondaryButton(
                                    text = "Book Service",
                                    icon = Icons.Default.Build,
                                    onClick = { showServiceSheet = true },
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("book_service_button")
                                )
                                CrsPrimaryButton(
                                    text = "WhatsApp Shop",
                                    icon = Icons.AutoMirrored.Filled.Chat,
                                    onClick = {
                                        val launched = WhatsAppHelper.openWhatsAppChat(
                                            context,
                                            shopConfig.whatsappNumber,
                                            "Hi ${shopConfig.shopName}, I would like to enquire about a mobile phone or accessory."
                                        )
                                        if (!launched) {
                                            scope.launch {
                                                snackbarHostState.showSnackbar("WhatsApp not found; message copied to clipboard.")
                                            }
                                        }
                                    },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                        }
                    }
                }
            }

            // Search & Filter
            item(span = { GridItemSpan(maxLineSpan) }) {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    CrsSearchBar(
                        query = searchQuery,
                        onQueryChange = { searchQuery = it },
                        placeholder = "Search Samsung, iPhone, model, audio, chargers...",
                        modifier = Modifier.testTag("shop_search_input")
                    )
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        items(categories) { category ->
                            val selected = selectedCategory == category
                            FilterChip(
                                selected = selected,
                                onClick = { selectedCategory = category },
                                label = {
                                    Text(
                                        text = category,
                                        style = MaterialTheme.typography.labelMedium
                                    )
                                },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = CrsBlack,
                                    selectedLabelColor = CrsWhite,
                                    containerColor = CrsWhite,
                                    labelColor = CrsBlack
                                ),
                                border = FilterChipDefaults.filterChipBorder(
                                    enabled = true,
                                    selected = selected,
                                    borderColor = CrsBorder,
                                    selectedBorderColor = CrsBlack
                                )
                            )
                        }
                    }
                }
            }

            if (filteredProducts.isEmpty()) {
                item(span = { GridItemSpan(maxLineSpan) }) {
                    EmptyStateView(
                        icon = Icons.Outlined.Inventory2,
                        title = if (products.isEmpty()) "Catalog coming soon" else "No matching products",
                        subtitle = if (products.isEmpty()) {
                            "Products added by the shop owner appear here automatically. You can still message us on WhatsApp or book a repair."
                        } else {
                            "Try clearing your search or switching category filters."
                        },
                        actionLabel = if (searchQuery.isNotBlank() || selectedCategory != "All") "Reset Filters" else "Ask on WhatsApp",
                        onAction = {
                            if (searchQuery.isNotBlank() || selectedCategory != "All") {
                                searchQuery = ""
                                selectedCategory = "All"
                            } else {
                                WhatsAppHelper.openWhatsAppChat(
                                    context,
                                    shopConfig.whatsappNumber,
                                    "Hi ${shopConfig.shopName}, I am looking for a product."
                                )
                            }
                        }
                    )
                }
            } else {
                items(filteredProducts, key = { it.id }) { product ->
                    val inCartQty = cartItems.find { it.product.id == product.id }?.quantity ?: 0L
                    ShopProductCard(
                        product = product,
                        currencySymbol = shopConfig.currencySymbol,
                        inCartQty = inCartQty,
                        onInspect = { inspectedProduct = product },
                        onAdd = { onAddToCart(product, 1L) },
                        onIncrement = { onUpdateCartQty(product.id, 1L) },
                        onDecrement = { onUpdateCartQty(product.id, -1L) }
                    )
                }
            }

            item(span = { GridItemSpan(maxLineSpan) }) {
                Spacer(Modifier.height(if (totalCartQty > 0L) 76.dp else 16.dp))
            }
        }
    }

    inspectedProduct?.let { product ->
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = { inspectedProduct = null },
            sheetState = sheetState,
            containerColor = CrsWhite
        ) {
            ProductDetailOrderSheet(
                product = product,
                shopConfig = shopConfig,
                inCartQty = cartItems.find { it.product.id == product.id }?.quantity ?: 0L,
                onOrderOnWhatsApp = { qty, custName, custPhone, msgText ->
                    val waMsg = WhatsAppHelper.buildSingleProductOrderMessage(
                        shop = shopConfig,
                        product = product,
                        quantity = qty,
                        customerName = custName,
                        customerPhone = custPhone,
                        enquiryMessage = msgText
                    )
                    val launched = WhatsAppHelper.openWhatsAppChat(context, shopConfig.whatsappNumber, waMsg)
                    inspectedProduct = null
                    scope.launch {
                        snackbarHostState.showSnackbar(
                            if (launched) {
                                "WhatsApp order opened. Order confirms once CRS Shopping Centre replies."
                            } else {
                                "WhatsApp unavailable; order enquiry copied to clipboard."
                            }
                        )
                    }
                },
                onAddToBag = { qty ->
                    onAddToCart(product, qty)
                    inspectedProduct = null
                    scope.launch {
                        snackbarHostState.showSnackbar("Added $qty × ${product.name} to bag.")
                    }
                }
            )
        }
    }

    if (showServiceSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = { showServiceSheet = false },
            sheetState = sheetState,
            containerColor = CrsWhite
        ) {
            MobileServiceRequestSheet(
                shopConfig = shopConfig,
                isSubmitting = isSubmittingService,
                onDismiss = { showServiceSheet = false },
                onSubmit = { request, alsoOpenWhatsApp ->
                    onSubmitServiceRequest(request) { result ->
                        result.onSuccess {
                            showServiceSheet = false
                            if (alsoOpenWhatsApp) {
                                val waMsg = WhatsAppHelper.buildServiceRequestMessage(
                                    shop = shopConfig,
                                    customerName = request.customerName,
                                    customerPhone = request.customerPhone,
                                    brand = request.deviceBrand,
                                    model = request.deviceModel,
                                    issue = request.issueDescription
                                )
                                WhatsAppHelper.openWhatsAppChat(context, shopConfig.whatsappNumber, waMsg)
                            }
                            scope.launch {
                                snackbarHostState.showSnackbar("Service request submitted to CRS Shopping Centre.")
                            }
                        }.onFailure { err ->
                            scope.launch {
                                snackbarHostState.showSnackbar(err.localizedMessage ?: "Failed to submit service request.")
                            }
                        }
                    }
                }
            )
        }
    }
}

@Composable
private fun ShopProductCard(
    product: ProductItem,
    currencySymbol: String,
    inCartQty: Long,
    onInspect: () -> Unit,
    onAdd: () -> Unit,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit
) {
    CrsCard(
        onClick = onInspect,
        modifier = Modifier
            .fillMaxWidth()
            .testTag("product_card_${product.id}")
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            ProductThumbnail(
                product = product,
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(4f / 3f)
            )
            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = listOf(product.brand, product.model).filter { it.isNotBlank() }.joinToString(" • ").uppercase(),
                    style = MaterialTheme.typography.labelSmall,
                    color = CrsInkSecondary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f)
                )
                Spacer(Modifier.width(6.dp))
                when {
                    product.stockQty <= 0L -> StatusPill("Enquire", PillTone.WARNING)
                    product.stockQty <= product.lowStockThreshold -> StatusPill("${product.stockQty} left", PillTone.WARNING)
                    else -> StatusPill("In Stock", PillTone.SUCCESS)
                }
            }
            Spacer(Modifier.height(4.dp))
            Text(
                text = product.name,
                style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                color = CrsBlack,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.height(40.dp)
            )
            Spacer(Modifier.height(6.dp))
            Text(
                text = if (product.sellPrice > 0.0) Formatters.currency(product.sellPrice, currencySymbol) else "Confirm on WhatsApp",
                style = MaterialTheme.typography.titleMedium.copy(fontFamily = CrsMonoFamily),
                color = CrsBlack
            )
            Spacer(Modifier.height(10.dp))

            if (product.stockQty <= 0L) {
                CrsSecondaryButton(
                    text = "Enquire",
                    onClick = onInspect,
                    modifier = Modifier.fillMaxWidth()
                )
            } else if (inCartQty == 0L) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    CrsPrimaryButton(
                        text = "Order",
                        icon = Icons.AutoMirrored.Filled.Chat,
                        onClick = onInspect,
                        modifier = Modifier
                            .weight(1f)
                            .testTag("order_product_${product.id}")
                    )
                    IconButton(
                        onClick = onAdd,
                        modifier = Modifier
                            .size(48.dp)
                            .clip(MaterialTheme.shapes.small)
                            .border(1.dp, CrsBorder, MaterialTheme.shapes.small)
                            .testTag("add_to_cart_${product.id}")
                    ) {
                        Icon(
                            imageVector = Icons.Default.ShoppingBag,
                            contentDescription = "Add to Bag",
                            tint = CrsBlack
                        )
                    }
                }
            } else {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp)
                        .clip(MaterialTheme.shapes.small)
                        .background(CrsBlack)
                        .padding(horizontal = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    IconButton(
                        onClick = onDecrement,
                        modifier = Modifier.size(40.dp)
                    ) {
                        Icon(Icons.Default.Remove, contentDescription = "Decrease quantity", tint = CrsWhite)
                    }
                    Text(
                        text = "$inCartQty in bag",
                        style = MaterialTheme.typography.labelLarge,
                        color = CrsWhite
                    )
                    IconButton(
                        onClick = onIncrement,
                        enabled = inCartQty < product.stockQty,
                        modifier = Modifier.size(40.dp)
                    ) {
                        Icon(
                            Icons.Default.Add,
                            contentDescription = "Increase quantity",
                            tint = if (inCartQty < product.stockQty) CrsWhite else CrsInkSecondary
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ProductDetailOrderSheet(
    product: ProductItem,
    shopConfig: PublicShopConfig,
    inCartQty: Long,
    onOrderOnWhatsApp: (quantity: Long, customerName: String, customerPhone: String, enquiryMessage: String) -> Unit,
    onAddToBag: (Long) -> Unit
) {
    val maxSelectable = product.stockQty.coerceAtLeast(1L)
    var quantity by remember { mutableLongStateOf(1L) }
    var customerName by remember { mutableStateOf("") }
    var customerPhone by remember { mutableStateOf("") }
    var enquiryMessage by remember { mutableStateOf("") }
    var validationError by remember { mutableStateOf<String?>(null) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .navigationBarsPadding()
            .padding(horizontal = 20.dp, vertical = 8.dp)
            .padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        ProductThumbnail(
            product = product,
            modifier = Modifier
                .fillMaxWidth()
                .height(190.dp)
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = listOf(product.brand, product.model, product.category).filter { it.isNotBlank() }.joinToString(" • "),
                style = MaterialTheme.typography.labelMedium,
                color = CrsInkSecondary
            )
            StatusPill(
                label = if (product.stockQty > 0L) "${product.stockQty} available" else "Check Availability",
                tone = if (product.stockQty > 0L) PillTone.SUCCESS else PillTone.WARNING
            )
        }
        Text(
            text = product.name,
            style = MaterialTheme.typography.headlineSmall,
            color = CrsBlack
        )
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(
                text = if (product.sellPrice > 0.0) Formatters.currency(product.sellPrice, shopConfig.currencySymbol) else "Price on confirmation",
                style = MaterialTheme.typography.titleLarge.copy(fontFamily = CrsMonoFamily),
                color = CrsBlack
            )
            if (product.sku.isNotBlank()) StatusPill("SKU: ${product.sku}", PillTone.NEUTRAL)
        }
        if (product.warrantyInfo.isNotBlank()) {
            Text(
                text = "Warranty: ${product.warrantyInfo}",
                style = MaterialTheme.typography.labelMedium,
                color = CrsBlack
            )
        }
        if (product.description.isNotBlank()) {
            Text(
                text = product.description,
                style = MaterialTheme.typography.bodyMedium,
                color = CrsInkSecondary
            )
        }

        HorizontalDivider(color = CrsBorder)

        // Quantity Stepper
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Quantity", style = MaterialTheme.typography.titleSmall, color = CrsBlack)
            Row(
                modifier = Modifier
                    .clip(MaterialTheme.shapes.small)
                    .border(1.dp, CrsBorder, MaterialTheme.shapes.small)
                    .background(CrsSurfaceSubtle),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(
                    onClick = { if (quantity > 1L) quantity -= 1L },
                    enabled = quantity > 1L,
                    modifier = Modifier.testTag("detail_qty_minus")
                ) {
                    Icon(Icons.Default.Remove, contentDescription = "Decrease quantity", tint = CrsBlack)
                }
                Text(
                    text = quantity.toString(),
                    style = MaterialTheme.typography.titleMedium.copy(fontFamily = CrsMonoFamily),
                    modifier = Modifier.padding(horizontal = 12.dp)
                )
                IconButton(
                    onClick = { if (quantity < maxSelectable) quantity += 1L },
                    enabled = quantity < maxSelectable,
                    modifier = Modifier.testTag("detail_qty_plus")
                ) {
                    Icon(Icons.Default.Add, contentDescription = "Increase quantity", tint = CrsBlack)
                }
            }
        }

        CrsTextField(
            value = customerName,
            onValueChange = {
                customerName = it
                validationError = null
            },
            label = "Your Name *",
            placeholder = "Enter full name",
            modifier = Modifier.testTag("wa_order_name")
        )
        CrsTextField(
            value = customerPhone,
            onValueChange = {
                customerPhone = it
                validationError = null
            },
            label = "Phone Number *",
            placeholder = "10-digit mobile number",
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
            modifier = Modifier.testTag("wa_order_phone")
        )
        CrsTextField(
            value = enquiryMessage,
            onValueChange = { enquiryMessage = it },
            label = "Enquiry Message (Optional)",
            placeholder = "Preferred colour, pickup or delivery note...",
            singleLine = false,
            modifier = Modifier.testTag("wa_order_message")
        )

        CrsCard(containerColor = CrsSurfaceSubtle) {
            Text(
                text = "Your order is confirmed only after CRS Shopping Centre responds on WhatsApp. Enquiries sent on WhatsApp are not automatically stored in the app database until registered by the shop.",
                style = MaterialTheme.typography.bodySmall,
                color = CrsInkSecondary,
                modifier = Modifier.padding(12.dp)
            )
        }

        if (!validationError.isNullOrBlank()) {
            Text(validationError!!, style = MaterialTheme.typography.bodySmall, color = CrsCrimson)
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (product.stockQty > inCartQty) {
                CrsSecondaryButton(
                    text = "Add to Bag",
                    icon = Icons.Default.ShoppingBag,
                    onClick = { onAddToBag(quantity) },
                    modifier = Modifier.weight(0.85f)
                )
            }
            CrsPrimaryButton(
                text = "Order on WhatsApp",
                icon = Icons.AutoMirrored.Filled.Chat,
                onClick = {
                    if (customerName.isBlank() || customerPhone.filter { it.isDigit() }.length < 6) {
                        validationError = "Please enter your name and valid phone number."
                        return@CrsPrimaryButton
                    }
                    onOrderOnWhatsApp(quantity, customerName, customerPhone, enquiryMessage)
                },
                modifier = Modifier
                    .weight(1.15f)
                    .testTag("product_order_whatsapp_button")
            )
        }
    }
}

@Composable
private fun MobileServiceRequestSheet(
    shopConfig: PublicShopConfig,
    isSubmitting: Boolean,
    onDismiss: () -> Unit,
    onSubmit: (ServiceRequestItem, alsoOpenWhatsApp: Boolean) -> Unit
) {
    val context = LocalContext.current
    var customerName by remember { mutableStateOf("") }
    var customerPhone by remember { mutableStateOf("") }
    var deviceBrand by remember { mutableStateOf("") }
    var deviceModel by remember { mutableStateOf("") }
    var issueDescription by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }
    var photoBase64 by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val servicePhotoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            val encoded = ImageStorageHelper.encodeResizedBase64Jpeg(context, uri)
            if (encoded != null) {
                photoBase64 = encoded
                errorMsg = null
            } else {
                errorMsg = "Could not process selected photo. Try another image."
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .navigationBarsPadding()
            .padding(horizontal = 20.dp)
            .padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("Book Mobile Service / Repair", style = MaterialTheme.typography.headlineSmall, color = CrsBlack)
        Text(
            text = "Submit your phone repair details and optional device photo to ${shopConfig.shopName}. Our technician will update your repair ticket and contact you.",
            style = MaterialTheme.typography.bodySmall,
            color = CrsInkSecondary
        )
        CrsTextField(
            value = customerName,
            onValueChange = { customerName = it; errorMsg = null },
            label = "Customer Name *",
            modifier = Modifier.testTag("service_customer_name")
        )
        CrsTextField(
            value = customerPhone,
            onValueChange = { customerPhone = it; errorMsg = null },
            label = "Phone / WhatsApp Number *",
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
            modifier = Modifier.testTag("service_customer_phone")
        )
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(
                value = deviceBrand,
                onValueChange = { deviceBrand = it; errorMsg = null },
                label = "Phone Brand *",
                placeholder = "e.g. Samsung",
                modifier = Modifier
                    .weight(1f)
                    .testTag("service_device_brand")
            )
            CrsTextField(
                value = deviceModel,
                onValueChange = { deviceModel = it; errorMsg = null },
                label = "Model *",
                placeholder = "e.g. Galaxy A55",
                modifier = Modifier
                    .weight(1f)
                    .testTag("service_device_model")
            )
        }
        CrsTextField(
            value = issueDescription,
            onValueChange = { issueDescription = it; errorMsg = null },
            label = "Issue Description *",
            placeholder = "Screen crack, battery drain, charging port...",
            singleLine = false,
            modifier = Modifier.testTag("service_issue_description")
        )

        // Device Photo Upload Section
        CrsCard(containerColor = CrsSurfaceSubtle) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                if (photoBase64.isNotBlank()) {
                    ServicePhotoThumbnail(
                        photoBase64 = photoBase64,
                        contentDescription = "Uploaded phone service photo",
                        modifier = Modifier.size(64.dp)
                    )
                }
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        text = if (photoBase64.isBlank()) "Phone / Damage Photo (Optional)" else "Device Photo Attached",
                        style = MaterialTheme.typography.titleSmall,
                        color = CrsBlack
                    )
                    Text(
                        text = if (photoBase64.isBlank()) {
                            "Upload a clear photo of the screen or issue for faster diagnosis."
                        } else {
                            "Ready to send with your mobile service request."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = CrsInkSecondary
                    )
                }
                if (photoBase64.isNotBlank()) {
                    IconButton(
                        onClick = { photoBase64 = "" },
                        modifier = Modifier.testTag("service_remove_photo_button")
                    ) {
                        Icon(Icons.Default.Close, contentDescription = "Remove photo", tint = CrsCrimson)
                    }
                }
                CrsSecondaryButton(
                    text = if (photoBase64.isBlank()) "Upload Photo" else "Change",
                    icon = Icons.Default.PhotoLibrary,
                    onClick = {
                        servicePhotoPicker.launch(
                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                        )
                    },
                    modifier = Modifier.testTag("service_upload_photo_button")
                )
            }
        }

        CrsTextField(
            value = notes,
            onValueChange = { notes = it },
            label = "Additional Notes (Optional)",
            singleLine = false
        )

        if (!errorMsg.isNullOrBlank()) {
            Text(errorMsg!!, style = MaterialTheme.typography.bodySmall, color = CrsCrimson)
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsSecondaryButton(
                text = "Submit Only",
                enabled = !isSubmitting,
                onClick = {
                    if (customerName.isBlank() || customerPhone.filter { it.isDigit() }.length < 6 || deviceBrand.isBlank() || issueDescription.isBlank()) {
                        errorMsg = "Please enter name, phone, device brand, and issue."
                        return@CrsSecondaryButton
                    }
                    onSubmit(
                        ServiceRequestItem(
                            customerName = customerName.trim(),
                            customerPhone = customerPhone.trim(),
                            enquiryType = "Service",
                            deviceBrand = deviceBrand.trim(),
                            deviceModel = deviceModel.trim(),
                            issueDescription = issueDescription.trim(),
                            notes = notes.trim(),
                            photoBase64 = photoBase64
                        ),
                        false
                    )
                },
                modifier = Modifier.weight(1f)
            )
            CrsPrimaryButton(
                text = if (isSubmitting) "Submitting..." else "Submit & WhatsApp",
                enabled = !isSubmitting,
                icon = Icons.AutoMirrored.Filled.Chat,
                onClick = {
                    if (customerName.isBlank() || customerPhone.filter { it.isDigit() }.length < 6 || deviceBrand.isBlank() || issueDescription.isBlank()) {
                        errorMsg = "Please enter name, phone, device brand, and issue."
                        return@CrsPrimaryButton
                    }
                    onSubmit(
                        ServiceRequestItem(
                            customerName = customerName.trim(),
                            customerPhone = customerPhone.trim(),
                            enquiryType = "Service",
                            deviceBrand = deviceBrand.trim(),
                            deviceModel = deviceModel.trim(),
                            issueDescription = issueDescription.trim(),
                            notes = notes.trim(),
                            photoBase64 = photoBase64
                        ),
                        true
                    )
                },
                modifier = Modifier
                    .weight(1.2f)
                    .testTag("submit_service_request_button")
            )
        }
        CrsSecondaryButton(
            text = "Cancel",
            onClick = onDismiss,
            modifier = Modifier.fillMaxWidth()
        )
    }
}
