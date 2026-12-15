import React, { useState } from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { PageHeadline, PrimaryButton } from '../../components/UiPrimitives';
import { usePublicStoreData } from '../../hooks/usePublicStoreData';
import { ShopLayout } from '../../layouts/ShopLayout';
import { submitPublicServiceRequest } from '../../services/crsService';
import { isFirebaseConfigured } from '../../services/firebase';
import { buildWhatsAppUrl, openWhatsAppChat } from '../../utils/whatsapp';

export function ContactPage() {
  const { shopConfig, categories } = usePublicStoreData();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || phone.trim().length < 6 || !message.trim()) {
      setError('Please enter your name, mobile number, and enquiry message.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      if (isFirebaseConfigured) {
        await submitPublicServiceRequest({
          customerName: name,
          customerPhone: phone,
          enquiryType: 'ProductEnquiry',
          deviceBrand: '',
          deviceModel: '',
          productName: 'General Store Enquiry',
          quantity: 1,
          issueDescription: message,
          notes: '',
          photoBase64: ''
        });
      }
      setSent(true);
      openWhatsAppChat(
        shopConfig.whatsappNumber,
        `Hello ${shopConfig.shopName},\nName: ${name.trim()}\nMobile: ${phone.trim()}\nEnquiry: ${message.trim()}`
      );
      setName('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ShopLayout shopConfig={shopConfig} categories={categories}>
      <div className="space-y-8">
        <PageHeadline
          title={`Contact ${shopConfig.shopName}`}
          subtitle="Visit our showroom in Gudalur, The Nilgiris or message us directly on WhatsApp."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#111111]">Store Information</h2>
              <div className="space-y-3 text-sm text-[#666666]">
                <p className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 mt-1 shrink-0 text-[#111111]" />
                  <span>{shopConfig.address}</span>
                </p>
                <p className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-[#111111]" />
                  <a href={`tel:${shopConfig.phone.replace(/\s+/g, '')}`} className="hover:text-[#111111]">
                    {shopConfig.phone}
                  </a>
                </p>
                <p className="flex items-center gap-3">
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#111111]" />
                  <span>WhatsApp: +{shopConfig.whatsappNumber}</span>
                </p>
                {shopConfig.email && (
                  <p className="flex items-center gap-3">
                    <Mail className="h-4 w-4 shrink-0 text-[#111111]" />
                    <span>{shopConfig.email}</span>
                  </p>
                )}
                {shopConfig.businessHours && (
                  <p className="flex items-start gap-3">
                    <Clock className="h-4 w-4 mt-1 shrink-0 text-[#111111]" />
                    <span>{shopConfig.businessHours}</span>
                  </p>
                )}
              </div>

              <a
                href={buildWhatsAppUrl(
                  shopConfig.whatsappNumber,
                  `Hello ${shopConfig.shopName}, I have a question.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white hover:bg-black/85"
              >
                <MessageCircle className="h-4 w-4" />
                Open WhatsApp Chat
              </a>
            </div>
          </div>

          <form
            onSubmit={handleEnquiry}
            className="lg:col-span-7 rounded-2xl border border-[#E5E5E5] bg-white p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#111111]">Send a Product or Store Enquiry</h2>
            {sent && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                Your enquiry has been recorded and WhatsApp opened so you can chat directly with our team.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Your Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Enquiry Message *</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask about mobile availability, custom computer setup quotes, furniture delivery, or repair charges..."
                className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
              />
            </div>
            {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
            <PrimaryButton type="submit" disabled={submitting} className="w-full sm:w-auto">
              <MessageCircle className="h-4 w-4" />
              {submitting ? 'Sending...' : 'Send Enquiry & Open WhatsApp'}
            </PrimaryButton>
          </form>
        </div>
      </div>
    </ShopLayout>
  );
}
