import React, { useMemo, useState } from 'react';
import { Camera, MessageCircle, Plus, Trash2, X } from 'lucide-react';
import { ModalShell, PageHeadline, PrimaryButton, SecondaryButton, StatusBadge } from '../../components/UiPrimitives';
import {
  deleteServiceRequestRecord,
  saveRepairTicketRecord,
  updateServiceRequestStatus
} from '../../services/crsService';
import {
  REPAIR_STATUS_LIST,
  type AdminPrivateSettings,
  type PublicShopConfig,
  type RepairStatus,
  type RepairTicketItem,
  type ServiceRequestItem
} from '../../types/crs';
import { formatCurrencyExact, generateRefCode } from '../../utils/formatters';
import { compressImageFileToBase64 } from '../../utils/imageCompress';
import { buildRepairStatusMessage, openWhatsAppChat } from '../../utils/whatsapp';

export function AdminRepairs({
  serviceRequests,
  repairs,
  shopConfig,
  adminSettings,
  onNotify
}: {
  serviceRequests: ServiceRequestItem[];
  repairs: RepairTicketItem[];
  shopConfig: PublicShopConfig;
  adminSettings: AdminPrivateSettings;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editingRepair, setEditingRepair] = useState<RepairTicketItem | null>(null);
  const [zoomPhoto, setZoomPhoto] = useState<string | null>(null);

  const filteredRepairs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return repairs.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.ticketNumber.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.deviceBrand.toLowerCase().includes(q) ||
        r.deviceModel.toLowerCase().includes(q)
      );
    });
  }, [repairs, search, statusFilter]);

  const openNewTicket = (fromRequest?: ServiceRequestItem) => {
    const photos = fromRequest?.photoBase64 ? [fromRequest.photoBase64] : [];
    setEditingRepair({
      id: '',
      ticketNumber: generateRefCode(adminSettings.servicePrefix || 'CRS-SRV', repairs.length),
      customerId: '',
      customerName: fromRequest?.customerName || '',
      customerPhone: fromRequest?.customerPhone || '',
      deviceBrand: fromRequest?.deviceBrand || '',
      deviceModel: fromRequest?.deviceModel || '',
      imeiOrSerial: '',
      issueDescription: fromRequest?.issueDescription || '',
      accessoriesIncluded: '',
      receivedDate: new Date().toISOString().slice(0, 10),
      expectedDeliveryDate: '',
      estimatedCost: 0,
      partsCost: 0,
      finalCost: 0,
      advancePaid: 0,
      showEstimateToCustomer: true,
      photoBase64: photos[0] || '',
      photos,
      status: 'Received',
      notes: fromRequest?.notes || ''
    });
  };

  const getTicketPhotos = (ticket: RepairTicketItem): string[] => {
    const list = [...(ticket.photos || [])];
    if (ticket.photoBase64 && !list.includes(ticket.photoBase64)) {
      list.unshift(ticket.photoBase64);
    }
    return list.filter(Boolean);
  };

  const statusTone = (status: RepairStatus) => {
    if (status === 'Completed' || status === 'Ready for Delivery' || status === 'Delivered' || status === 'Ready') {
      return 'success';
    }
    if (status === 'Cancelled') return 'danger';
    return 'warning';
  };

  return (
    <div className="space-y-6">
      <PageHeadline
        title="Mobile Service Management"
        subtitle="Register repair intake forms, upload front/back/damage photos, update repair statuses, and notify customers on WhatsApp."
        action={
          <PrimaryButton type="button" onClick={() => openNewTicket()}>
            <Plus className="h-4 w-4" />
            New Service Record
          </PrimaryButton>
        }
      />

      {serviceRequests.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-bold text-[#111111]">
            Website Service Bookings ({serviceRequests.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {serviceRequests.map((req) => (
              <div key={req.id} className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-bold text-[#111111]">{req.customerName}</h4>
                    <p className="text-xs text-[#666666]">
                      {req.customerPhone} • {req.deviceBrand} {req.deviceModel}
                    </p>
                    <p className="mt-1 text-sm text-[#111111]">{req.issueDescription}</p>
                  </div>
                  {req.photoBase64 && (
                    <button
                      type="button"
                      onClick={() => setZoomPhoto(req.photoBase64)}
                      className="shrink-0 rounded-lg border border-[#E5E5E5] bg-white p-0.5"
                    >
                      <img
                        src={req.photoBase64}
                        alt="Device"
                        className="h-14 w-14 rounded object-cover"
                      />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5E5E5]">
                  <StatusBadge label={req.status} tone={req.status === 'New' ? 'warning' : 'neutral'} />
                  <div className="flex gap-2">
                    <SecondaryButton
                      type="button"
                      onClick={async () => {
                        openNewTicket(req);
                        if (req.status === 'New') {
                          await updateServiceRequestStatus(req.id, 'Converted');
                        }
                      }}
                      className="px-2.5 py-1.5 text-xs"
                    >
                      Create Service Ticket
                    </SecondaryButton>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteServiceRequestRecord(req.id);
                        onNotify('Removed service booking.');
                      }}
                      className="rounded-lg border border-[#E5E5E5] bg-white p-1.5 text-red-600 hover:bg-red-50"
                      aria-label="Delete service request"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Service ID (CRS-SRV-...), mobile number, customer name, or phone model..."
            className="flex-1 rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:border-[#111111] focus:outline-none"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm font-semibold"
          >
            <option value="All">All Repair Statuses</option>
            {REPAIR_STATUS_LIST.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {filteredRepairs.length === 0 ? (
          <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 text-center text-sm text-[#666666]">
            No repair tickets found matching your filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRepairs.map((ticket) => {
              const photos = getTicketPhotos(ticket);
              return (
                <div key={ticket.id} className="rounded-xl border border-[#E5E5E5] bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#111111]">
                          {ticket.ticketNumber}
                        </span>
                        {ticket.receivedDate && (
                          <span className="text-xs text-[#666666]">• Received: {ticket.receivedDate}</span>
                        )}
                        {ticket.expectedDeliveryDate && (
                          <span className="text-xs text-[#666666]">
                            • Expected: {ticket.expectedDeliveryDate}
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-bold text-[#111111]">
                        {ticket.customerName} • {ticket.deviceBrand} {ticket.deviceModel}
                      </h4>
                      <p className="text-xs text-[#666666]">{ticket.customerPhone}</p>
                      <p className="pt-1 text-sm text-[#111111]">{ticket.issueDescription}</p>
                      {ticket.notes && (
                        <p className="text-xs text-[#666666]">Remarks: {ticket.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <StatusBadge label={ticket.status} tone={statusTone(ticket.status)} />
                      {photos.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {photos.slice(0, 3).map((src, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setZoomPhoto(src)}
                              className="rounded-lg border border-[#E5E5E5] p-0.5"
                            >
                              <img
                                src={src}
                                alt={`Repair photo ${idx + 1}`}
                                className="h-11 w-11 rounded object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E5] pt-3 text-xs">
                    <div className="font-mono space-x-3">
                      <span>Est: {formatCurrencyExact(ticket.estimatedCost, shopConfig.currencySymbol)}</span>
                      <span>
                        Final: <strong>{formatCurrencyExact(ticket.finalCost, shopConfig.currencySymbol)}</strong>
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <SecondaryButton
                        type="button"
                        onClick={() =>
                          setEditingRepair({
                            ...ticket,
                            receivedDate: ticket.receivedDate || new Date().toISOString().slice(0, 10),
                            expectedDeliveryDate: ticket.expectedDeliveryDate || '',
                            showEstimateToCustomer: ticket.showEstimateToCustomer ?? true,
                            photos: getTicketPhotos(ticket)
                          })
                        }
                        className="px-3 py-1.5 text-xs"
                      >
                        Edit / Update Status
                      </SecondaryButton>

                      <PrimaryButton
                        type="button"
                        onClick={() =>
                          openWhatsAppChat(
                            ticket.customerPhone || shopConfig.whatsappNumber,
                            buildRepairStatusMessage(shopConfig, ticket)
                          )
                        }
                        className="px-3 py-1.5 text-xs"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp Update
                      </PrimaryButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {editingRepair && (
        <RepairFormModal
          initial={editingRepair}
          shopConfig={shopConfig}
          onClose={() => setEditingRepair(null)}
          onSaved={(savedTicket, openWa) => {
            setEditingRepair(null);
            onNotify(`Saved repair record ${savedTicket.ticketNumber} & synced tracking.`);
            if (openWa && savedTicket.customerPhone) {
              openWhatsAppChat(
                savedTicket.customerPhone,
                buildRepairStatusMessage(shopConfig, savedTicket)
              );
            }
          }}
        />
      )}

      {zoomPhoto && (
        <ModalShell title="Device Inspection Photo" onClose={() => setZoomPhoto(null)}>
          <img
            src={zoomPhoto}
            alt="Zoomed repair device"
            className="max-h-[70vh] w-full rounded-lg border border-[#E5E5E5] object-contain"
          />
        </ModalShell>
      )}
    </div>
  );
}

function RepairFormModal({
  initial,
  shopConfig,
  onClose,
  onSaved
}: {
  initial: RepairTicketItem;
  shopConfig: PublicShopConfig;
  onClose: () => void;
  onSaved: (ticket: RepairTicketItem, openWhatsApp: boolean) => void;
}) {
  const [form, setForm] = useState<RepairTicketItem>(initial);
  const [notifyCustomer, setNotifyCustomer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handlePhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError('');
    try {
      const next = [...(form.photos || [])];
      for (const file of files.slice(0, 6)) {
        if (next.length >= 6) break;
        const compressed = await compressImageFileToBase64(file, 680, 90000);
        next.push(compressed);
      }
      setForm({
        ...form,
        photos: next,
        photoBase64: next[0] || ''
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload photos.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.customerName.trim() ||
      form.customerPhone.trim().length < 5 ||
      !form.deviceBrand.trim() ||
      !form.deviceModel.trim() ||
      !form.issueDescription.trim()
    ) {
      setError('Customer name, valid mobile, brand, model, and repair problem are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await saveRepairTicketRecord(form);
      onSaved(form, notifyCustomer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save repair ticket.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={form.id ? `Edit Service • ${form.ticketNumber}` : 'New Mobile Service Record'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Service ID *</label>
            <input
              type="text"
              value={form.ticketNumber}
              onChange={(e) => setForm({ ...form, ticketNumber: e.target.value.toUpperCase() })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Service Status *</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as RepairStatus })}
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm font-semibold"
            >
              {REPAIR_STATUS_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Customer Name *</label>
            <input
              type="text"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Customer Mobile Number *</label>
            <input
              type="tel"
              value={form.customerPhone}
              onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Mobile Brand *</label>
            <input
              type="text"
              value={form.deviceBrand}
              onChange={(e) => setForm({ ...form, deviceBrand: e.target.value })}
              placeholder="e.g. Samsung"
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Mobile Model *</label>
            <input
              type="text"
              value={form.deviceModel}
              onChange={(e) => setForm({ ...form, deviceModel: e.target.value })}
              placeholder="e.g. Galaxy A55"
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">IMEI / Serial (Private)</label>
            <input
              type="text"
              value={form.imeiOrSerial}
              onChange={(e) => setForm({ ...form, imeiOrSerial: e.target.value })}
              placeholder="Admin-only"
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Repair Problem / Complaint *</label>
          <textarea
            rows={2}
            value={form.issueDescription}
            onChange={(e) => setForm({ ...form, issueDescription: e.target.value })}
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Date Received</label>
            <input
              type="date"
              value={form.receivedDate}
              onChange={(e) => setForm({ ...form, receivedDate: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Expected Delivery Date</label>
            <input
              type="date"
              value={form.expectedDeliveryDate}
              onChange={(e) => setForm({ ...form, expectedDeliveryDate: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">
              Estimated ({shopConfig.currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              value={form.estimatedCost}
              onChange={(e) => setForm({ ...form, estimatedCost: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Final Charges ({shopConfig.currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              value={form.finalCost}
              onChange={(e) => setForm({ ...form, finalCost: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Advance Paid ({shopConfig.currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              value={form.advancePaid}
              onChange={(e) => setForm({ ...form, advancePaid: Number(e.target.value) })}
              className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Additional Remarks (Internal)</label>
          <input
            type="text"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Accessories, SIM tray status, internal repair remarks"
            className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-2 rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">
              Device Photos (Front, Back & Damaged Area — up to 6)
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-white/70">
              <Camera className="h-4 w-4" />
              Upload Photos
              <input type="file" accept="image/*" multiple onChange={handlePhotos} className="hidden" />
            </label>
          </div>
          {form.photos && form.photos.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {form.photos.map((src, idx) => (
                <div key={idx} className="relative h-14 w-14 rounded-lg border border-[#E5E5E5] bg-white p-0.5">
                  <img src={src} alt={`Repair photo ${idx + 1}`} className="h-full w-full rounded object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      const next = form.photos.filter((_, i) => i !== idx);
                      setForm({ ...form, photos: next, photoBase64: next[0] || '' });
                    }}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-[#111111] p-0.5 text-white"
                    aria-label="Remove photo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.showEstimateToCustomer}
              onChange={(e) => setForm({ ...form, showEstimateToCustomer: e.target.checked })}
            />
            Display estimated charges on public customer tracking page
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={notifyCustomer}
              onChange={(e) => setNotifyCustomer(e.target.checked)}
            />
            Prepare WhatsApp status update message after saving
          </label>
        </div>

        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

        <PrimaryButton type="submit" disabled={saving} className="w-full">
          {saving ? 'Saving & Syncing Tracking...' : 'Save Service Record'}
        </PrimaryButton>
      </form>
    </ModalShell>
  );
}
