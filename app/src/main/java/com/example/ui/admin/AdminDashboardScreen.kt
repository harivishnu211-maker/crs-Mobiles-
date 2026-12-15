package com.example.ui.admin

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Inventory2
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.example.data.model.AdminPrivateSettings
import com.example.data.model.ExpenseItem
import com.example.data.model.InvoiceItem
import com.example.data.model.ProductItem
import com.example.data.model.PublicShopConfig
import com.example.data.model.PurchaseItem
import com.example.data.model.RepairTicketItem
import com.example.data.model.ServiceRequestItem
import com.example.data.model.WhatsAppOrderItem
import com.example.ui.components.CrsCard
import com.example.ui.components.EmptyStateView
import com.example.ui.components.PillTone
import com.example.ui.components.SectionHeader
import com.example.ui.components.StatusPill
import com.example.ui.theme.CrsAmber
import com.example.ui.theme.CrsBlack
import com.example.ui.theme.CrsBorder
import com.example.ui.theme.CrsCrimson
import com.example.ui.theme.CrsEmerald
import com.example.ui.theme.CrsInfoBlue
import com.example.ui.theme.CrsInkSecondary
import com.example.ui.theme.CrsMonoFamily
import com.example.ui.theme.CrsSurfaceSubtle
import com.example.util.Formatters

@Composable
fun AdminDashboardScreen(
    products: List<ProductItem>,
    invoices: List<InvoiceItem>,
    repairs: List<RepairTicketItem>,
    whatsAppOrders: List<WhatsAppOrderItem>,
    serviceRequests: List<ServiceRequestItem>,
    purchases: List<PurchaseItem>,
    expenses: List<ExpenseItem>,
    shopConfig: PublicShopConfig,
    adminSettings: AdminPrivateSettings,
    onNavigateToStock: () -> Unit,
    onNavigateToBilling: () -> Unit,
    onNavigateToRepairs: () -> Unit,
    onNavigateToManage: () -> Unit
) {
    val sym = shopConfig.currencySymbol

    val metrics = remember(products, invoices, repairs, whatsAppOrders, serviceRequests, purchases, expenses) {
        val totalSales = invoices.sumOf { it.grandTotal }
        val totalReceived = invoices.sumOf { it.amountReceived }
        val totalOutstanding = invoices.sumOf { it.outstandingBalance }
        val totalGstCollected = invoices.filter { it.gstEnabled }.sumOf { it.gstAmount }
        val gstSalesCount = invoices.count { it.gstEnabled }
        val nonGstSalesCount = invoices.count { !it.gstEnabled }

        val repairRevenue = repairs.filter { it.status == "Delivered" || it.status == "Ready" }
            .sumOf { if (it.finalCost > 0) it.finalCost else it.estimatedCost }
        val repairPartsCost = repairs.sumOf { it.partsCost }
        val openRepairs = repairs.count { it.status != "Delivered" }
        val pendingServiceRequests = serviceRequests.count { it.status == "New" }
        val pendingWaOrders = whatsAppOrders.count { it.status == "Enquiry" || it.status == "Confirmed" }

        val totalPurchases = purchases.sumOf { it.totalCost }
        val totalExpenses = expenses.sumOf { it.amount }
        val stockRetailValue = products.sumOf { it.sellPrice * it.stockQty }
        val stockCostValue = products.sumOf { it.costPrice * it.stockQty }
        val lowStockProducts = products.filter { it.stockQty <= it.lowStockThreshold }
        val netCashflow = (totalReceived + repairRevenue) - (totalPurchases + totalExpenses + repairPartsCost)

        DashboardMetrics(
            totalSales = totalSales,
            totalReceived = totalReceived,
            totalOutstanding = totalOutstanding,
            totalGstCollected = totalGstCollected,
            gstSalesCount = gstSalesCount,
            nonGstSalesCount = nonGstSalesCount,
            repairRevenue = repairRevenue,
            openRepairs = openRepairs,
            pendingServiceRequests = pendingServiceRequests,
            pendingWaOrders = pendingWaOrders,
            totalPurchases = totalPurchases,
            totalExpenses = totalExpenses,
            stockRetailValue = stockRetailValue,
            stockCostValue = stockCostValue,
            lowStockProducts = lowStockProducts,
            netCashflow = netCashflow
        )
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            SectionHeader(
                title = "Business Overview & Reports",
                subtitle = "${shopConfig.shopName} • Live Cloud Ledger"
            )
        }

        // Top KPI Grid (2x3)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    KpiCard(
                        title = "Total Sales",
                        value = Formatters.currency(metrics.totalSales, sym),
                        caption = "${invoices.size} invoices",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToBilling
                    )
                    KpiCard(
                        title = "Net Cashflow",
                        value = Formatters.currency(metrics.netCashflow, sym),
                        caption = "Received − Outflows",
                        toneColor = if (metrics.netCashflow >= 0) CrsEmerald else CrsCrimson,
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    KpiCard(
                        title = "Payments Received",
                        value = Formatters.currency(metrics.totalReceived, sym),
                        caption = "Due: ${Formatters.currency(metrics.totalOutstanding, sym)}",
                        toneColor = CrsEmerald,
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToBilling
                    )
                    KpiCard(
                        title = "WhatsApp Enquiries",
                        value = metrics.pendingWaOrders.toString(),
                        caption = "${whatsAppOrders.size} logged orders",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToManage
                    )
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    KpiCard(
                        title = "Inventory Value",
                        value = Formatters.currency(metrics.stockRetailValue, sym),
                        caption = "Cost: ${Formatters.currency(metrics.stockCostValue, sym)}",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToStock
                    )
                    KpiCard(
                        title = "Service & Repairs",
                        value = "${metrics.openRepairs} open",
                        caption = "${metrics.pendingServiceRequests} new web/app reqs",
                        modifier = Modifier.weight(1f),
                        onClick = onNavigateToRepairs
                    )
                }
            }
        }

        // Visual Financial Bar Chart
        item {
            CrsCard {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Revenue vs Outflow", style = MaterialTheme.typography.titleMedium, color = CrsBlack)
                        StatusPill("Ledger", PillTone.NEUTRAL)
                    }

                    val bars = listOf(
                        BarEntry("Sales", metrics.totalSales, CrsBlack),
                        BarEntry("Received", metrics.totalReceived, CrsEmerald),
                        BarEntry("Repairs", metrics.repairRevenue, CrsInfoBlue),
                        BarEntry("Purchases", metrics.totalPurchases, CrsAmber),
                        BarEntry("Expenses", metrics.totalExpenses, CrsCrimson)
                    )
                    val maxVal = (bars.maxOfOrNull { it.value } ?: 1.0).coerceAtLeast(1.0)

                    bars.forEach { entry ->
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(entry.label, style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
                                Text(
                                    text = Formatters.currency(entry.value, sym),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = CrsBlack
                                )
                            }
                            Canvas(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(10.dp)
                            ) {
                                drawRoundRect(
                                    color = Color(0xFFF0F0F2),
                                    size = size,
                                    cornerRadius = CornerRadius(6f, 6f)
                                )
                                val fraction = (entry.value / maxVal).toFloat().coerceIn(0f, 1f)
                                if (fraction > 0f) {
                                    drawRoundRect(
                                        color = entry.color,
                                        topLeft = Offset.Zero,
                                        size = Size(size.width * fraction, size.height),
                                        cornerRadius = CornerRadius(6f, 6f)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Sales & Balance Summary Card
        item {
            CrsCard(containerColor = CrsSurfaceSubtle) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Receivables & GST Summary", style = MaterialTheme.typography.titleMedium, color = CrsBlack)
                        StatusPill(
                            label = if (adminSettings.gstin.isNotBlank()) adminSettings.gstin else "GST Optional",
                            tone = PillTone.DARK
                        )
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        ReportColumn("Total GST Recorded", Formatters.currencyExact(metrics.totalGstCollected, sym))
                        ReportColumn("CGST / SGST Split", "${Formatters.currencyExact(metrics.totalGstCollected / 2, sym)} each")
                    }
                    HorizontalDivider(color = CrsBorder)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        ReportColumn("Invoice Breakdown", "${metrics.gstSalesCount} GST • ${metrics.nonGstSalesCount} Digital")
                        ReportColumn("Outstanding Balance", Formatters.currencyExact(metrics.totalOutstanding, sym))
                    }
                }
            }
        }

        // Low Stock Alerts
        item {
            SectionHeader(
                title = "Low Stock Alerts (${metrics.lowStockProducts.size})",
                subtitle = "Items at or below threshold",
                trailing = {
                    TextButton(onClick = onNavigateToStock) {
                        Text("Manage Stock", color = CrsBlack)
                    }
                }
            )
        }

        if (metrics.lowStockProducts.isEmpty()) {
            item {
                EmptyStateView(
                    icon = Icons.Outlined.Inventory2,
                    title = "Inventory levels healthy",
                    subtitle = "All active products are above their low-stock alert threshold."
                )
            }
        } else {
            items(metrics.lowStockProducts, key = { it.id }) { item ->
                CrsCard(onClick = onNavigateToStock) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.name, style = MaterialTheme.typography.titleSmall, color = CrsBlack)
                            Text(
                                text = "SKU: ${item.sku} • Threshold: ${item.lowStockThreshold}",
                                style = MaterialTheme.typography.bodySmall,
                                color = CrsInkSecondary
                            )
                        }
                        Spacer(Modifier.width(8.dp))
                        StatusPill(
                            label = if (item.stockQty <= 0L) "OUT OF STOCK" else "${item.stockQty} left",
                            tone = if (item.stockQty <= 0L) PillTone.DANGER else PillTone.WARNING
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun KpiCard(
    title: String,
    value: String,
    caption: String,
    modifier: Modifier = Modifier,
    toneColor: Color = CrsBlack,
    onClick: (() -> Unit)? = null
) {
    CrsCard(modifier = modifier, onClick = onClick) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            Text(title, style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
            Text(
                text = value,
                style = MaterialTheme.typography.headlineSmall.copy(fontFamily = CrsMonoFamily),
                color = toneColor
            )
            Text(caption, style = MaterialTheme.typography.labelSmall, color = CrsInkSecondary)
        }
    }
}

@Composable
private fun ReportColumn(label: String, value: String) {
    Column {
        Text(label, style = MaterialTheme.typography.bodySmall, color = CrsInkSecondary)
        Spacer(Modifier.height(2.dp))
        Text(value, style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily), color = CrsBlack)
    }
}

private data class BarEntry(val label: String, val value: Double, val color: Color)

private data class DashboardMetrics(
    val totalSales: Double,
    val totalReceived: Double,
    val totalOutstanding: Double,
    val totalGstCollected: Double,
    val gstSalesCount: Int,
    val nonGstSalesCount: Int,
    val repairRevenue: Double,
    val openRepairs: Int,
    val pendingServiceRequests: Int,
    val pendingWaOrders: Int,
    val totalPurchases: Double,
    val totalExpenses: Double,
    val stockRetailValue: Double,
    val stockCostValue: Double,
    val lowStockProducts: List<ProductItem>,
    val netCashflow: Double
)
