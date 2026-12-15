package com.example.ui.admin

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Chat
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Build
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.outlined.Build
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.model.PublicShopConfig
import com.example.data.model.RepairTicketItem
import com.example.data.model.ServiceRequestItem
import com.example.ui.components.CrsCard
import com.example.ui.components.CrsPrimaryButton
import com.example.ui.components.CrsSecondaryButton
import com.example.ui.components.CrsTextField
import com.example.ui.components.EmptyStateView
import com.example.ui.components.PillTone
import com.example.ui.components.SectionHeader
import com.example.ui.components.ServicePhotoThumbnail
import com.example.ui.components.ServicePhotoViewerDialog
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
import com.example.util.WhatsAppHelper

private val repairStatuses = listOf("Received", "Diagnosing", "Waiting Parts", "Ready", "Delivered")

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminRepairsScreen(
    repairs: List<RepairTicketItem>,
    serviceRequests: List<ServiceRequestItem>,
    shopConfig: PublicShopConfig,
    onSaveRepair: (RepairTicketItem) -> Unit,
    onDeleteRepair: (String) -> Unit,
    onConvertServiceRequest: (ServiceRequestItem) -> Unit,
    onUpdateServiceRequestStatus: (String, String) -> Unit,
    onDeleteServiceRequest: (String) -> Unit,
    onShowMessage: (String) -> Unit
) {
    val context = LocalContext.current
    var statusFilter by remember { mutableStateOf("All") }
    var editingTicket by remember { mutableStateOf<RepairTicketItem?>(null) }
    var showFormSheet by remember { mutableStateOf(false) }
    var ticketToDelete by remember { mutableStateOf<RepairTicketItem?>(null) }
    var previewPhoto by remember { mutableStateOf<Pair<String, String>?>(null) }

    val openRequests = remember(serviceRequests) {
        serviceRequests.filter { it.status != "Converted" && it.status != "Closed" }
    }

    val filtered = remember(repairs, statusFilter) {
        if (statusFilter == "All") repairs else repairs.filter { it.status == statusFilter }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            SectionHeader(
                title = "Mobile Service & Repairs",
                subtitle = "${repairs.count { it.status != "Delivered" }} active tickets • ${openRequests.size} incoming requests",
                trailing = {
                    CrsPrimaryButton(
                        text = "New Ticket",
                        icon = Icons.Default.Add,
                        onClick = {
                            editingTicket = null
                            showFormSheet = true
                        }
                    )
                }
            )
        }

        if (openRequests.isNotEmpty()) {
            item {
                Text(
                    text = "Incoming Customer Service Requests (${openRequests.size})",
                    style = MaterialTheme.typography.titleSmall,
                    color = CrsBlack
                )
            }
            items(openRequests, key = { "req_${it.id}" }) { req ->
                CrsCard(containerColor = CrsSurfaceSubtle) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    StatusPill(req.status, PillTone.INFO)
                                    Text(
                                        text = "${req.deviceBrand} ${req.deviceModel}".trim(),
                                        style = MaterialTheme.typography.titleSmall,
                                        color = CrsBlack
                                    )
                                }
                                Text(
                                    text = "${req.customerName} (${req.customerPhone}) • ${Formatters.dateTime(req.createdAt)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = CrsInkSecondary
                                )
                            }
                            IconButton(onClick = { onDeleteServiceRequest(req.id) }) {
                                Icon(Icons.Default.DeleteOutline, contentDescription = "Delete request", tint = CrsCrimson)
                            }
                        }
                        Text(
                            text = "Issue: ${req.issueDescription}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = CrsBlack
                        )
                        if (req.photoBase64.isNotBlank()) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                ServicePhotoThumbnail(
                                    photoBase64 = req.photoBase64,
                                    contentDescription = "Customer device photo for ${req.deviceBrand} ${req.deviceModel}",
                                    modifier = Modifier.size(64.dp),
                                    onClick = {
                                        previewPhoto = "${req.deviceBrand} ${req.deviceModel}".trim() to req.photoBase64
                                    }
                                )
                                Text(
                                    text = "Customer attached device photo (tap to zoom)",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = CrsInkSecondary
                                )
                            }
                        }
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            CrsSecondaryButton(
                                text = "Close",
                                onClick = { onUpdateServiceRequestStatus(req.id, "Closed") },
                                modifier = Modifier.weight(0.7f)
                            )
                            CrsPrimaryButton(
                                text = "Convert to Repair Ticket",
                                icon = Icons.Default.Build,
                                onClick = { onConvertServiceRequest(req) },
                                modifier = Modifier.weight(1.3f)
                            )
                        }
                    }
                }
            }
        }

        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(listOf("All") + repairStatuses) { st ->
                    FilterChip(
                        selected = statusFilter == st,
                        onClick = { statusFilter = st },
                        label = { Text(st) },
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
                    icon = Icons.Outlined.Build,
                    title = "No repair tickets",
                    subtitle = "Log customer phone repairs, track service history permanently, and send live status updates via WhatsApp.",
                    actionLabel = "Log Repair Job",
                    onAction = {
                        editingTicket = null
                        showFormSheet = true
                    }
                )
            }
        } else {
            items(filtered, key = { it.id }) { ticket ->
                val tone = when (ticket.status) {
                    "Ready", "Delivered" -> PillTone.SUCCESS
                    "Waiting Parts" -> PillTone.WARNING
                    "Diagnosing" -> PillTone.INFO
                    else -> PillTone.DARK
                }
                val totalCharge = if (ticket.finalCost > 0) ticket.finalCost else ticket.estimatedCost
                val balance = (totalCharge - ticket.advancePaid).coerceAtLeast(0.0)

                CrsCard {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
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
                                        text = ticket.ticketNumber,
                                        style = MaterialTheme.typography.titleSmall.copy(fontFamily = CrsMonoFamily),
                                        color = CrsBlack
                                    )
                                    StatusPill(ticket.status, tone)
                                }
                                Text(
                                    text = "${ticket.deviceBrand} ${ticket.deviceModel}",
                                    style = MaterialTheme.typography.titleMedium,
                                    color = CrsBlack
                                )
                                Text(
                                    text = "${ticket.customerName} (${ticket.customerPhone})",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = CrsInkSecondary
                                )
                            }
                            IconButton(
                                onClick = {
                                    editingTicket = ticket
                                    showFormSheet = true
                                }
                            ) {
                                Icon(Icons.Default.Edit, contentDescription = "Edit ticket", tint = CrsBlack)
                            }
                            IconButton(onClick = { ticketToDelete = ticket }) {
                                Icon(Icons.Default.DeleteOutline, contentDescription = "Delete ticket", tint = CrsCrimson)
                            }
                        }

                        Text(
                            text = "Issue: ${ticket.issueDescription}",
                            style = MaterialTheme.typography.bodyMedium,
                            color = CrsBlack
                        )
                        if (ticket.photoBase64.isNotBlank()) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                ServicePhotoThumbnail(
                                    photoBase64 = ticket.photoBase64,
                                    contentDescription = "Repair device photo for ${ticket.ticketNumber}",
                                    modifier = Modifier.size(64.dp),
                                    onClick = {
                                        previewPhoto = "${ticket.ticketNumber} • ${ticket.deviceBrand} ${ticket.deviceModel}" to ticket.photoBase64
                                    }
                                )
                                Text(
                                    text = "Service photo attached (tap to zoom)",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = CrsInkSecondary
                                )
                            }
                        }
                        if (ticket.imeiOrSerial.isNotBlank()) {
                            Text(
                                text = "IMEI/Serial: ${ticket.imeiOrSerial}",
                                style = MaterialTheme.typography.labelSmall,
                                color = CrsInkSecondary
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                text = "Charge: ${Formatters.currency(totalCharge, shopConfig.currencySymbol)}",
                                style = MaterialTheme.typography.labelMedium.copy(fontFamily = CrsMonoFamily)
                            )
                            Text(
                                text = "Balance: ${Formatters.currency(balance, shopConfig.currencySymbol)}",
                                style = MaterialTheme.typography.labelMedium.copy(fontFamily = CrsMonoFamily),
                                color = CrsInkSecondary
                            )
                        }

                        HorizontalDivider(color = CrsBorder)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            val currentIdx = repairStatuses.indexOf(ticket.status)
                            val nextStatus = repairStatuses.getOrNull(currentIdx + 1)
                            if (nextStatus != null) {
                                CrsSecondaryButton(
                                    text = "Move → $nextStatus",
                                    onClick = { onSaveRepair(ticket.copy(status = nextStatus)) },
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            CrsPrimaryButton(
                                text = "Notify WhatsApp",
                                icon = Icons.AutoMirrored.Filled.Chat,
                                onClick = {
                                    val msg = WhatsAppHelper.buildRepairUpdateMessage(shopConfig, ticket)
                                    val launched = WhatsAppHelper.openWhatsAppChat(context, ticket.customerPhone, msg)
                                    if (!launched) {
                                        onShowMessage("WhatsApp unavailable; repair update copied.")
                                    }
                                },
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }
            }
        }
    }

    if (showFormSheet) {
        val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(
            onDismissRequest = { showFormSheet = false },
            sheetState = sheetState,
            containerColor = CrsWhite
        ) {
            RepairFormSheet(
                initial = editingTicket,
                onDismiss = { showFormSheet = false },
                onSave = { ticket ->
                    onSaveRepair(ticket)
                    showFormSheet = false
                }
            )
        }
    }

    ticketToDelete?.let { ticket ->
        AlertDialog(
            onDismissRequest = { ticketToDelete = null },
            containerColor = CrsWhite,
            title = { Text("Delete Ticket ${ticket.ticketNumber}?") },
            text = { Text("Remove this repair job permanently?") },
            confirmButton = {
                TextButton(
                    onClick = {
                        onDeleteRepair(ticket.id)
                        ticketToDelete = null
                    }
                ) {
                    Text("Delete", color = CrsCrimson)
                }
            },
            dismissButton = {
                TextButton(onClick = { ticketToDelete = null }) {
                    Text("Cancel", color = CrsBlack)
                }
            }
        )
    }

    previewPhoto?.let { (title, photo) ->
        ServicePhotoViewerDialog(
            photoBase64 = photo,
            title = title,
            onDismiss = { previewPhoto = null }
        )
    }
}

@Composable
private fun RepairFormSheet(
    initial: RepairTicketItem?,
    onDismiss: () -> Unit,
    onSave: (RepairTicketItem) -> Unit
) {
    val context = LocalContext.current
    var customerName by remember { mutableStateOf(initial?.customerName ?: "") }
    var customerPhone by remember { mutableStateOf(initial?.customerPhone ?: "") }
    var deviceBrand by remember { mutableStateOf(initial?.deviceBrand ?: "") }
    var deviceModel by remember { mutableStateOf(initial?.deviceModel ?: "") }
    var imeiOrSerial by remember { mutableStateOf(initial?.imeiOrSerial ?: "") }
    var issueDescription by remember { mutableStateOf(initial?.issueDescription ?: "") }
    var accessoriesIncluded by remember { mutableStateOf(initial?.accessoriesIncluded ?: "") }
    var estimatedCost by remember { mutableStateOf(initial?.estimatedCost?.toString() ?: "") }
    var partsCost by remember { mutableStateOf(initial?.partsCost?.toString() ?: "") }
    var finalCost by remember { mutableStateOf(initial?.finalCost?.toString() ?: "") }
    var advancePaid by remember { mutableStateOf(initial?.advancePaid?.toString() ?: "") }
    var photoBase64 by remember { mutableStateOf(initial?.photoBase64 ?: "") }
    var status by remember { mutableStateOf(initial?.status ?: "Received") }
    var notes by remember { mutableStateOf(initial?.notes ?: "") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val repairPhotoPicker = rememberLauncherForActivityResult(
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
        Text(
            text = if (initial == null) "Log Repair Job" else "Edit ${initial.ticketNumber}",
            style = MaterialTheme.typography.headlineSmall,
            color = CrsBlack
        )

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
                        contentDescription = "Repair device photo",
                        modifier = Modifier.size(64.dp)
                    )
                }
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(
                        text = if (photoBase64.isBlank()) "Device / Repair Photo" else "Service Photo Attached",
                        style = MaterialTheme.typography.titleSmall,
                        color = CrsBlack
                    )
                    Text(
                        text = if (photoBase64.isBlank()) {
                            "Attach intake condition or completed repair photo"
                        } else {
                            "Saved inside this service ticket"
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = CrsInkSecondary
                    )
                }
                if (photoBase64.isNotBlank()) {
                    IconButton(onClick = { photoBase64 = "" }) {
                        Icon(Icons.Default.Close, contentDescription = "Remove photo", tint = CrsCrimson)
                    }
                }
                CrsSecondaryButton(
                    text = if (photoBase64.isBlank()) "Upload" else "Change",
                    icon = Icons.Default.PhotoLibrary,
                    onClick = {
                        repairPhotoPicker.launch(
                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                        )
                    },
                    modifier = Modifier.testTag("repair_upload_photo_button")
                )
            }
        }

        CrsTextField(value = customerName, onValueChange = { customerName = it }, label = "Customer Name *")
        CrsTextField(
            value = customerPhone,
            onValueChange = { customerPhone = it },
            label = "Customer Phone *",
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
        )
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(value = deviceBrand, onValueChange = { deviceBrand = it }, label = "Brand *", modifier = Modifier.weight(1f))
            CrsTextField(value = deviceModel, onValueChange = { deviceModel = it }, label = "Model *", modifier = Modifier.weight(1f))
        }
        CrsTextField(value = imeiOrSerial, onValueChange = { imeiOrSerial = it }, label = "IMEI / Serial Number")
        CrsTextField(value = issueDescription, onValueChange = { issueDescription = it }, label = "Reported Issue *", singleLine = false)
        CrsTextField(value = accessoriesIncluded, onValueChange = { accessoriesIncluded = it }, label = "Accessories (SIM tray, case, etc.)")

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(
                value = estimatedCost,
                onValueChange = { estimatedCost = it },
                label = "Estimate",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(1f)
            )
            CrsTextField(
                value = partsCost,
                onValueChange = { partsCost = it },
                label = "Parts Cost",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(1f)
            )
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsTextField(
                value = finalCost,
                onValueChange = { finalCost = it },
                label = "Final Charge",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(1f)
            )
            CrsTextField(
                value = advancePaid,
                onValueChange = { advancePaid = it },
                label = "Advance Paid",
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                modifier = Modifier.weight(1f)
            )
        }

        Text("Status", style = MaterialTheme.typography.labelMedium, color = CrsInkSecondary)
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(repairStatuses) { st ->
                FilterChip(
                    selected = status == st,
                    onClick = { status = st },
                    label = { Text(st) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = CrsBlack,
                        selectedLabelColor = CrsWhite
                    )
                )
            }
        }

        CrsTextField(value = notes, onValueChange = { notes = it }, label = "Technician Notes", singleLine = false)

        if (!errorMsg.isNullOrBlank()) {
            Text(errorMsg!!, style = MaterialTheme.typography.bodySmall, color = CrsCrimson)
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CrsSecondaryButton(text = "Cancel", onClick = onDismiss, modifier = Modifier.weight(1f))
            CrsPrimaryButton(
                text = "Save Ticket",
                onClick = {
                    if (customerName.isBlank() || customerPhone.isBlank() || deviceBrand.isBlank() || deviceModel.isBlank() || issueDescription.isBlank()) {
                        errorMsg = "Please fill customer, device, and issue details."
                        return@CrsPrimaryButton
                    }
                    onSave(
                        RepairTicketItem(
                            id = initial?.id ?: "",
                            ticketNumber = initial?.ticketNumber ?: "",
                            customerId = initial?.customerId ?: "",
                            customerName = customerName.trim(),
                            customerPhone = customerPhone.trim(),
                            deviceBrand = deviceBrand.trim(),
                            deviceModel = deviceModel.trim(),
                            imeiOrSerial = imeiOrSerial.trim(),
                            issueDescription = issueDescription.trim(),
                            accessoriesIncluded = accessoriesIncluded.trim(),
                            estimatedCost = estimatedCost.toDoubleOrNull() ?: 0.0,
                            partsCost = partsCost.toDoubleOrNull() ?: 0.0,
                            finalCost = finalCost.toDoubleOrNull() ?: 0.0,
                            advancePaid = advancePaid.toDoubleOrNull() ?: 0.0,
                            photoBase64 = photoBase64,
                            status = status,
                            notes = notes.trim(),
                            createdAt = initial?.createdAt
                        )
                    )
                },
                modifier = Modifier.weight(1f)
            )
        }
    }
}
