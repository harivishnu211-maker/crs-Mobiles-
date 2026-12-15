package com.example.ui.admin

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.outlined.Inventory2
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.model.AdminPrivateSettings
import com.example.data.model.ProductItem
import com.example.data.model.PublicShopConfig
import com.example.ui.components.CrsCard
import com.example.ui.components.CrsPrimaryButton
import com.example.ui.components.CrsSearchBar
import com.example.ui.components.CrsSecondaryButton
import com.example.ui.components.CrsTextField
import com.example.ui.components.EmptyStateView
import com.example.ui.components.PillTone
import com.example.ui.components.ProductThumbnail
import com.example.ui.components.SectionHeader
import com.example.ui.components.StatusPill
import com.example.ui.theme.CrsBlack
import com.example.ui.theme.CrsBorder
import com.example.ui.theme.CrsCrimson
import com.example.ui.theme.CrsInkSecondary
import com.example.ui.theme.CrsMonoFamily
import com.example.ui.theme.CrsSurfaceSubtle
import com.example.ui.theme.CrsWhite
import com.example.util.Formatters
import com.example.util.ImageStorageHelper

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminProductsScreen(
    products: List<ProductItem>,
    shopConfig: PublicShopConfig,
    adminSettings: AdminPrivateSettings,
    onSaveProduct: (ProductItem) -> Unit,
    onDeleteProduct: (String) -> Unit,
    onAdjustStock: (String, Long) -> Unit,
    onSeedStarter: () -> Unit
) {
    var searchQuery by remember { mutableStateOf("") }
    var lowStockOnly by remember { mutableStateOf(false) }
    var editingProduct by remember { mutableStateOf<ProductItem?>(null) }
    var isSheetOpen by remember { mutableStateOf(false) }
    var productToDelete by remember { mutableStateOf<ProductItem?>(null) }

    val filtered = remember(products, searchQuery, lowStockOnly) {
        products.filter { p ->
            val q = searchQuery.trim()
            val matchesQ = q.isEmpty() ||
                p.name.contains(q, ignoreCase = true) ||
                p.brand.contains(q, ignoreCase = true) ||
                p.model.contains(q, ignoreCase = true) ||
                p.sku.contains(q, ignoreCase = true) ||
                p.imei.contains(q, ignoreCase = true)
            val matchesStock = !lowStockOnly || p.stockQty <= p.lowStockThreshold
            matchesQ && matchesStock
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            SectionHeader(
                title = "Products & Inventory",
                subtitle = "${products.size} SKUs • ${products.sumOf { it.stockQty }} total units",
                trailing = {
                    CrsPrimaryButton(
                        text = "Add Product",
                        icon = Icons.Default.Add,
                        onClick = {
                            editingProduct = null
                            isSheetOpen = true
                        },
                        modifier = Modifier.testTag("add_product_button")
                    )
                }
            )
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                CrsSearchBar(
                    query = searchQuery,
                    onQueryChange = { searchQuery = it },
                    placeholder = "Search SKU, model, brand, IMEI..."
                )
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    FilterChip(
                        selected = !lowStockOnly,
                        onClick = { lowStockOnly = false },
                        label = { Text("All (${products.size})") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = CrsBlack,
                            selectedLabelColor = CrsWhite
                        )
                    )
                    FilterChip(
                        selected = lowStockOnly,
                        onClick = { lowStockOnly = true },
                        label = { Text("Low Stock (${products.count { it.stockQty <= it.lowStockThreshold }})") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = CrsBlack,
                            selectedLabelColor = CrsWhite
                        )
                    )
                    if (products.isEmpty()) {
                        TextButton(onClick = onSeedStarter) {
                            Text("Load Starter Catalog", color = CrsBlack)
                        }
                    }
                }
            }
        }

        if (filtered.isEmpty()) {
            item {
                EmptyStateView(
                    icon = Icons.Outlined.Inventory2,
                    title = "No products found",
                    subtitle = "Add your smartphones, accessories, or chargers manually, or load the CRS starter catalog.",
                    actionLabel = "Add First Product",
                    onAction = {
                        editingProduct = null
                        isSheetOpen = true
                    }
                )
            }
        } else {
            items(filtered, key = { it.id }) { product ->
                CrsCard {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            ProductThumbnail(
                                product = product,
                                modifier = Modifier.size(64.dp)
                            )
                            Spacer(Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Text(
                                        text = listOf(product.brand, product.model).filter { it.isNotBlank() }.joinToString(" • "),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = CrsInkSecondary
                                    )
                                    if (!product.activeOnStore) {
                                        StatusPill("Hidden", PillTone.NEUTRAL)
                                    }
                                    if (product.stockQty <= product.lowStockThreshold) {
                                        StatusPill(
                                            label = if (product.stockQty <= 0L) "Out" else "Low",
                                            tone = if (product.stockQty <= 0L) PillTone.DANGER else PillTone.WARNING
                                        )
                                    }
                                }
                                Text(
                                    text = product.name,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = CrsBlack
                                )
                                Text(
                                    text = "SKU: ${product.sku}" + if (product.imei.isNotBlank()) " • IMEI: ${product.imei}" else "",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = CrsInkSecondary
                                )
                            }
                            IconButton(
                                onClick = {
                                    editingProduct = product
                                    isSheetOpen = true
                                }
                            ) {
                                Icon(Icons.Default.Edit, contentDescription = "Edit product", tint = CrsBlack)
                            }
                            IconButton(onClick = { productToDelete = product }) {
                                Icon(Icons.Default.DeleteOutline, contentDescription = "Delete product", tint = CrsCrimson)
                            }
                        }

                        HorizontalDivider(color = CrsBorder)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(
                                    text = "Sell: ${Formatters.currency(product.sellPrice, shopConfig.currencySymbol)}  •  GST ${product.gstRate.toInt()}%",
                                    style = MaterialTheme.typography.labelMedium.copy(fontFamily = CrsMonoFamily),
                                    color = CrsBlack
                                )
                                Text(
                                    text = "Cost: ${Formatters.currency(product.costPrice, shopConfig.currencySymbol)}",
                                    style = MaterialTheme.typography.bodySmall.copy(fontFamily = CrsMonoFamily),
                                    color = CrsInkSecondary
                                )
                            }
                            Row(
                                modifier = Modifier
                                    .clip(MaterialTheme.shapes.extraSmall)
                                    .border(1.dp, CrsBorder, MaterialTheme.shapes.extraSmall)
                                    .background(CrsSurfaceSubtle),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                IconButton(
                                    onClick = { onAdjustStock(product.id, -1L) },
                                    enabled = product.stockQty > 0L,
                                    modifier = Modifier.size(38.dp)
                                ) {
                                    Icon(Icons.Default.Remove, contentDescription = "Decrease stock", modifier = Modifier.size(16.dp))
                                }
                                Text(
                                    text = "Stock: ${product.stockQty}",
                                    style = MaterialTheme.typography.labelMedium.copy(fontFamily = CrsMonoFamily),
                                    modifier = Modifier.padding(horizontal = 8.dp)
                                )
                                IconButton(
                                    onClick = { onAdjustStock(product.id, 1L) },
                                    modifier = Modifier.size(38.dp)
                                ) {
                                    Icon(Icons.Default.Add, contentDescription = "Increase stock", modifier = Modifier.size(16.dp))
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (isSheetOpen) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = { isSheetOpen = false },
            sheetState = sheetState,
            containerColor = CrsWhite
        ) {
            ProductFormSheet(
                initial = editingProduct,
                defaultGstRate = adminSettings.defaultGstRate,
                onDismiss = { isSheetOpen = false },
                onSave = { saved ->
                    onSaveProduct(saved)
                    isSheetOpen = false
                }
            )
        }
    }

    productToDelete?.let { prod ->
        AlertDialog(
            onDismissRequest = { productToDelete = null },
            containerColor = CrsWhite,
            title = { Text("Delete Product?") },
            text = { Text("Remove ${prod.name} from inventory? Existing historical invoices remain intact.") },
            confirmButton = {
                TextButton(
                    onClick = {
                        onDeleteProduct(prod.id)
                        productToDelete = null
                    }
                ) {
                    Text("Delete", color = CrsCrimson)
                }
            },
            dismissButton = {
                TextButton(onClick = { productToDelete = null }) {
                    Text("Cancel", color = CrsBlack)
                }
            }
        )
    }
}

@Composable
private fun ProductFormSheet(
    initial: ProductItem?,
    defaultGstRate: Double,
    onDismiss: () -> Unit,
    onSave: (ProductItem) -> Unit
) {
    val context = LocalContext.current
    var name by remember { mutableStateOf(initial?.name ?: "") }
    var brand by remember { mutableStateOf(initial?.brand ?: "") }
    var model by remember { mutableStateOf(initial?.model ?: "") }
    var category by remember { mutableStateOf(initial?.category ?: "Smartphones") }
    var sku by remember { mutableStateOf(initial?.sku ?: "CRS-${(1000..9999).random()}") }
    var imei by remember { mutableStateOf(initial?.imei ?: "") }
    var warrantyInfo by remember { mutableStateOf(initial?.warrantyInfo ?: "1 Year Brand Warranty") }
    var description by remember { mutableStateOf(initial?.description ?: "") }
    var costPrice by remember { mutableStateOf(initial?.costPrice?.toString() ?: "") }
    var sellPrice by remember { mutableStateOf(initial?.sellPrice?.toString() ?: "") }
    var gstRate by remember { mutableStateOf((initial?.gstRate ?: defaultGstRate).toString()) }
    var stockQty by remember { mutableStateOf((initial?.stockQty ?: 1L).toString()) }
    var lowStockThreshold by remember { mutableStateOf((initial?.lowStockThreshold ?: 2L).toString()) }
    var imageUri by remember { mutableStateOf(initial?.imageUri ?: "") }
    var drawableKey by remember { mutableStateOf(initial?.drawableKey ?: "phone") }
    var activeOnStore by remember { mutableStateOf(initial?.activeOnStore ?: true) }
    var featured by remember { mutableStateOf(initial?.featured ?: false) }
    var validationError by remember { mutableStateOf<String?>(null) }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            val savedPath = ImageStorageHelper.copyUriToInternalStorage(context, uri)
            if (savedPath != null) {
                imageUri = savedPath
            }
        }
    }

    val categoryOptions = listOf("Smartphones", "Audio", "Chargers", "Wearables", "Accessories")

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .navigationBarsPadding()
            .padding(horizontal = 20.dp)
            .padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = if (initial == null) "Add New Product" else "Edit Product",
            style = MaterialTheme.typography.headlineSmall,
            color = CrsBlack
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            ProductThumbnail(
                product = ProductItem(
                    name = name,
                    brand = brand,
                    model = model,
                    category = category,
                    sku = sku,
                    imageUri = imageUri,
                    drawableKey = drawableKey
                ),
                modifier = Modifier.size(72.dp)
            )
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                CrsSecondaryButton(
                    text = if (imageUri.isBlank()) "Pick Photo" else "Change Photo",
                    icon = Icons.Default.PhotoLibrary,
                    onClick = {
                        photoPickerLauncher.launch(
                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                        )
                    }
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf("phone" to "Phone", "audio" to "Audio", "watch" to "Charger").forEach { (key, label) ->
                        FilterChip(
                            selected = imageUri.isBlank() && drawableKey == key,
                            onClick = {
                                imageUri = ""
                                drawableKey = key
                            },
                            label = { Text(label, style = MaterialTheme.typography.labelSmall) }
                        )
                    }
                }
            }
        }

        CrsTextField(value = name, onValueChange = { name = it }, label = "Product Name *")
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(value = brand, onValueChange = { brand = it }, label = "Brand *", modifier = Modifier.weight(1f))
            CrsTextField(value = model, onValueChange = { model = it }, label = "Model No.", modifier = Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(value = sku, onValueChange = { sku = it }, label = "SKU *", modifier = Modifier.weight(1f))
            CrsTextField(value = imei, onValueChange = { imei = it }, label = "IMEI / Serial", modifier = Modifier.weight(1f))
        }

        Text("Category", style = MaterialTheme.typography.labelMedium, color = CrsInkSecondary)
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(categoryOptions) { cat ->
                FilterChip(
                    selected = category == cat,
                    onClick = { category = cat },
                    label = { Text(cat) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = CrsBlack,
                        selectedLabelColor = CrsWhite
                    )
                )
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(
                value = costPrice,
                onValueChange = { costPrice = it },
                label = "Cost Price *",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(1f)
            )
            CrsTextField(
                value = sellPrice,
                onValueChange = { sellPrice = it },
                label = "Sell Price *",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(1f)
            )
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(
                value = gstRate,
                onValueChange = { gstRate = it },
                label = "GST %",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(1f)
            )
            CrsTextField(
                value = stockQty,
                onValueChange = { stockQty = it },
                label = "Stock Qty",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                modifier = Modifier.weight(1f)
            )
            CrsTextField(
                value = lowStockThreshold,
                onValueChange = { lowStockThreshold = it },
                label = "Alert At",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                modifier = Modifier.weight(1f)
            )
        }

        CrsTextField(value = warrantyInfo, onValueChange = { warrantyInfo = it }, label = "Warranty Details")
        CrsTextField(
            value = description,
            onValueChange = { description = it },
            label = "Specifications / Notes",
            singleLine = false
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Visible on Customer Storefront", style = MaterialTheme.typography.bodyMedium)
            Switch(
                checked = activeOnStore,
                onCheckedChange = { activeOnStore = it },
                colors = SwitchDefaults.colors(checkedTrackColor = CrsBlack, checkedThumbColor = CrsWhite)
            )
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Featured Item", style = MaterialTheme.typography.bodyMedium)
            Switch(
                checked = featured,
                onCheckedChange = { featured = it },
                colors = SwitchDefaults.colors(checkedTrackColor = CrsBlack, checkedThumbColor = CrsWhite)
            )
        }

        if (!validationError.isNullOrBlank()) {
            Text(validationError!!, style = MaterialTheme.typography.bodySmall, color = CrsCrimson)
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            CrsSecondaryButton(text = "Cancel", onClick = onDismiss, modifier = Modifier.weight(1f))
            CrsPrimaryButton(
                text = "Save Product",
                onClick = {
                    val sell = sellPrice.toDoubleOrNull()
                    val cost = costPrice.toDoubleOrNull() ?: 0.0
                    if (name.isBlank() || brand.isBlank() || sell == null) {
                        validationError = "Please enter product name, brand, and valid sell price."
                        return@CrsPrimaryButton
                    }
                    onSave(
                        ProductItem(
                            id = initial?.id ?: "",
                            name = name.trim(),
                            brand = brand.trim(),
                            model = model.trim(),
                            category = category,
                            sku = sku.trim().ifBlank { "CRS-${System.currentTimeMillis() % 10000}" },
                            imei = imei.trim(),
                            description = description.trim(),
                            warrantyInfo = warrantyInfo.trim(),
                            costPrice = cost,
                            sellPrice = sell,
                            gstRate = gstRate.toDoubleOrNull() ?: defaultGstRate,
                            stockQty = (stockQty.toLongOrNull() ?: 0L).coerceAtLeast(0L),
                            lowStockThreshold = (lowStockThreshold.toLongOrNull() ?: 2L).coerceAtLeast(0L),
                            imageUri = imageUri,
                            drawableKey = drawableKey,
                            activeOnStore = activeOnStore,
                            featured = featured,
                            createdAt = initial?.createdAt
                        )
                    )
                },
                modifier = Modifier.weight(1f)
            )
        }
    }
}
