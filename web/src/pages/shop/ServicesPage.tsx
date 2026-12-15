import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Camera, CheckCircle2, MessageCircle, Search, Shield, Wrench } from 'lucide-react';
import { PageHeadline, PrimaryButton, StatusBadge } from '../../components/UiPrimitives';
import { usePublicStoreData } from '../../hooks/usePublicStoreData';
import { ShopLayout } from '../../layouts/ShopLayout';
import { lookupPublicRepairTracking, submitPublicServiceRequest } from '../../services/crsService';
import { isFirebaseConfigured } from '../../services/firebase';
import type { RepairTrackingPublicItem } from '../../types/crs';
import { formatCurrencyExact } from '../../utils/formatters';
import { compressImageFileToBase64 } from '../../utils/imageCompress';
import { buildServiceRequestMessage, openWhatsAppChat } from '../../utils/whatsapp';

export function ServicesPage() {
  const { shopConfig, categories } = usePublicStoreData();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'track' ? 'track' : 'book';

  // Book Repair Form State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deviceBrand, setDeviceBrand] = useState('');
  const [deviceModel, setDeviceModel] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [photoBase64, setPhotoBase64] = useState('');
  const [alsoWhatsApp, setAlsoWhatsApp] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookError, setBookError] = useState('');
  const [bookSuccess, setBookSuccess] = useState(false);

  // Track Repair Form State
  const [serviceId, setServiceId] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [searching, setSearching] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackResult, setTrackResult] = useState<RepairTrackingPublicItem | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(false);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToBase64(file);
      setPhotoBase64(compressed);
      setBookError('');
    } catch (err) {
      setBookError(err instanceof Error ? err.message : 'Unable to process selected photo.');
    }
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || customerPhone.trim().length < 6 || !issueDescription.trim()) {
      setBookError('Customer name, mobile number, and repair problem description are required.');
      return;
    }
    setSubmitting(true);
    setBookError('');
    try {
      if (isFirebaseConfigured) {
        await submitPublicServiceRequest({
          customerName,
          customerPhone,
          enquiryType: 'Service',
          deviceBrand,
          deviceModel,
          productName: `${deviceBrand} ${deviceModel}`.trim(),
          quantity: 1,
          issueDescription,
          notes,
          photoBase64
        });
      }
      setBookSuccess(true);
      if (alsoWhatsApp) {
        openWhatsAppChat(
          shopConfig.whatsappNumber,
          buildServiceRequestMessage({
            shop: shopConfig,
            customerName,
            customerPhone,
            brand: deviceBrand,
            model: deviceModel,
            issue: issueDescription
          })
        );
      }
      setCustomerName('');
      setCustomerPhone('');
      setDeviceBrand('');
      setDeviceModel('');
      setIssueDescription('');
      setNotes('');
      setPhotoBase64('');
    } catch (err) {
      setBookError(err instanceof Error ? err.message : 'Failed to submit service request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceId.trim() || trackPhone.replace(/\D/g, '').length < 6) {
      setTrackError('Enter both your Service ID (e.g. CRS-SRV-0001) and registered mobile number.');
      return;
    }
    setSearching(true);
    setTrackError('');
    setSearchedOnce(true);
    try {
      const result = await lookupPublicRepairTracking(serviceId, trackPhone);
      setTrackResult(result);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Unable to check repair status.');
      setTrackResult(null);
    } finally {
      setSearching(false);
    }
  };

  return (
    <ShopLayout shopConfig={shopConfig} categories={categories}>
      <div className="space-y-6">
        <PageHeadline
          title="Mobile Repair & Service Centre"
          subtitle="Book a mobile repair with device photo upload or track your existing service ticket securely."
        />

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E5E5E5] pb-3">
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'book' })}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
              activeTab === 'book'
                ? 'bg-[#111111] text-white'
                : 'border border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#F7F7F7]'
            }`}
          >
            <Wrench className="h-4 w-4" />
            Book Mobile Repair
          </button>
          <button
            type="button"
            onClick={() => setSearchParams({ tab: 'track' })}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
              activeTab === 'track'
                ? 'bg-[#111111] text-white'
                : 'border border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#F7F7F7]'
            }`}
          >
            <Search className="h-4 w-4" />
            Track Repair Status
          </button>
        </div>

        {activeTab === 'book' ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleBookSubmit}
              className="lg:col-span-7 rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-[#111111]">Submit Mobile Repair Request</h2>

              {bookSuccess && (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs sm:text-sm text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Repair request saved!</p>
                    <p>
                      Our technician team at {shopConfig.shopName}, Gudalur will review your request and issue your official Service ID (CRS-SRV-XXXX).
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Customer Name *</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Mobile Brand</label>
                  <input
                    type="text"
                    value={deviceBrand}
                    onChange={(e) => setDeviceBrand(e.target.value)}
                    placeholder="e.g. Samsung, Apple, Vivo"
                    className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Mobile Model</label>
                  <input
                    type="text"
                    value={deviceModel}
                    onChange={(e) => setDeviceModel(e.target.value)}
                    placeholder="e.g. Galaxy A55, iPhone 15"
                    className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Repair Problem / Complaint *</label>
                <textarea
                  rows={3}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Describe screen damage, battery drain, charging port, speaker, or software issue..."
                  className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Device Photo (Optional)</label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] px-3.5 py-2 text-xs font-semibold text-[#111111] hover:bg-white">
                    <Camera className="h-4 w-4" />
                    {photoBase64 ? 'Change Photo' : 'Upload Device Photo'}
                    <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                  </label>
                  {photoBase64 && (
                    <div className="flex items-center gap-2">
                      <img
                        src={photoBase64}
                        alt="Device preview"
                        className="h-12 w-12 rounded border border-[#E5E5E5] object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setPhotoBase64('')}
                        className="text-xs font-semibold text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Additional Remarks</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred visit timing or accessories included"
                  className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#666666]">
                <input
                  type="checkbox"
                  checked={alsoWhatsApp}
                  onChange={(e) => setAlsoWhatsApp(e.target.checked)}
                />
                Also open WhatsApp to share this repair request with {shopConfig.shopName}
              </label>

              {bookError && <p className="text-xs font-semibold text-red-600">{bookError}</p>}

              <PrimaryButton type="submit" disabled={submitting} className="w-full">
                <MessageCircle className="h-4 w-4" />
                {submitting ? 'Submitting Request...' : 'Submit Repair Request'}
              </PrimaryButton>
            </form>

            <aside className="lg:col-span-5 space-y-4">
              <div className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
                <img
                  src="/images/service-bench.jpg"
                  alt="Mobile repair lab"
                  className="h-48 w-full object-cover border-b border-[#E5E5E5]"
                />
                <div className="p-5 space-y-3">
                  <h3 className="text-base font-bold text-[#111111]">What We Repair</h3>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-[#666666]">
                    <li>• Original & OEM Display / Glass Replacement</li>
                    <li>• Battery Replacement & Fast Charging Port Repair</li>
                    <li>• Speaker, Mic, Camera & Network Diagnostics</li>
                    <li>• Water Damage Cleaning & Chip-Level Servicing</li>
                    <li>• Software Flashing, Backup & Data Transfer</li>
                  </ul>
                </div>
              </div>
            </aside>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleTrackSearch}
              className="lg:col-span-6 rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-6 space-y-4 h-fit"
            >
              <h2 className="text-lg font-bold text-[#111111]">Check Your Mobile Repair Status</h2>
              <p className="text-xs text-[#666666]">
                Enter both your Service ID and registered mobile number to check live status securely.
              </p>

              <div>
                <label className="block text-xs font-semibold mb-1">Service ID *</label>
                <input
                  type="text"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  placeholder="e.g. CRS-SRV-0001"
                  className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm font-mono uppercase focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Registered Mobile Number *</label>
                <input
                  type="tel"
                  value={trackPhone}
                  onChange={(e) => setTrackPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>

              {trackError && <p className="text-xs font-semibold text-red-600">{trackError}</p>}

              <PrimaryButton type="submit" disabled={searching} className="w-full">
                <Search className="h-4 w-4" />
                {searching ? 'Checking Status...' : 'Track Repair'}
              </PrimaryButton>

              <div className="flex items-start gap-2 rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] p-3 text-xs text-[#666666]">
                <Shield className="h-4 w-4 shrink-0 text-[#111111] mt-0.5" />
                <span>
                  Privacy protected: IMEI numbers, personal notes, and private customer records are never exposed publicly.
                </span>
              </div>
            </form>

            <div className="lg:col-span-6">
              {trackResult ? (
                <div className="rounded-2xl border border-[#111111] bg-[#F7F7F7] p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs font-bold text-[#666666]">
                        {trackResult.serviceId}
                      </p>
                      <h3 className="text-xl font-bold text-[#111111]">
                        {trackResult.brand} {trackResult.model}
                      </h3>
                    </div>
                    <StatusBadge
                      label={trackResult.status}
                      tone={
                        trackResult.status === 'Completed' ||
                        trackResult.status === 'Ready for Delivery' ||
                        trackResult.status === 'Delivered'
                          ? 'success'
                          : trackResult.status === 'Cancelled'
                            ? 'danger'
                            : 'warning'
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#E5E5E5] bg-white p-4 text-xs sm:text-sm">
                    <div>
                      <span className="text-[#666666] block text-xs">Date Received</span>
                      <strong className="text-[#111111]">{trackResult.receivedDate || 'Recorded'}</strong>
                    </div>
                    {trackResult.expectedDeliveryDate && (
                      <div>
                        <span className="text-[#666666] block text-xs">Expected Delivery</span>
                        <strong className="text-[#111111]">{trackResult.expectedDeliveryDate}</strong>
                      </div>
                    )}
                    {trackResult.showEstimateToCustomer &&
                      typeof trackResult.estimatedCharges === 'number' && (
                        <div>
                          <span className="text-[#666666] block text-xs">Approved Estimate</span>
                          <strong className="font-mono text-[#111111]">
                            {formatCurrencyExact(
                              trackResult.estimatedCharges,
                              shopConfig.currencySymbol
                            )}
                          </strong>
                        </div>
                      )}
                  </div>

                  <p className="text-xs sm:text-sm text-[#111111] font-medium">
                    Latest Update: {trackResult.latestUpdate}
                  </p>
                </div>
              ) : searchedOnce && !searching && !trackError ? (
                <div className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] p-8 text-center space-y-2">
                  <h3 className="text-base font-bold text-[#111111]">No Matching Repair Found</h3>
                  <p className="text-xs sm:text-sm text-[#666666]">
                    Verify both your Service ID (e.g. CRS-SRV-0001) and the exact mobile number registered at drop-off, or contact {shopConfig.shopName} on WhatsApp.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] p-8 text-center text-sm text-[#666666]">
                  Enter your Service ID and registered mobile number to view your device repair status.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ShopLayout>
  );
}
