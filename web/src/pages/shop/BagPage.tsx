import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, MessageCircle, Minus, Plus, Smartphone, Trash2 } from 'lucide-react';
import { PageHeadline, PrimaryButton, SecondaryButton } from '../../components/UiPrimitives';
import { useCart } from '../../contexts/CartContext';
import { usePublicStoreData } from '../../hooks/usePublicStoreData';
import { ShopLayout } from '../../layouts/ShopLayout';
import { submitPublicOrder } from '../../services/crsService';
import { isFirebaseConfigured } from '../../services/firebase';
import type { FulfillmentType } from '../../types/crs';
import {
  formatCurrencyExact,
  generateRefCode,
  getEffectivePrice,
  getProductPrimaryImage
} from '../../utils/formatters';
import { buildBagOrderMessage, buildWhatsAppUrl, openWhatsAppChat } from '../../utils/whatsapp';

export function BagPage() {
  const { shopConfig, categories } = usePublicStoreData();
  const { items, totalAmount, updateQuantity, removeFromCart, clearCart } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('Store Collection');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderRef: string;
    whatsappUrl: string;
    total: number;
    customerName: string;
    customerPhone: string;
    fulfillmentType: FulfillmentType;
  } | null>(null);

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!customerName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (customerPhone.trim().length < 6) {
      setError('Please enter a valid mobile number.');
      return;
    }
    if (fulfillmentType === 'Local Delivery' && !deliveryAddress.trim()) {
      setError('Please enter your delivery address.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      let orderRef = generateRefCode('CRS-ORD');
      if (isFirebaseConfigured) {
        const res = await submitPublicOrder({
          customerName,
          customerPhone,
          fulfillmentType,
          deliveryAddress,
          customerMessage: enquiryMessage,
          items: items.map((item) => {
            const unitPrice = getEffectivePrice(item.product);
            return {
              productId: item.product.id,
              productName: item.product.name,
              brand: item.product.brand,
              model: item.product.model,
              quantity: item.quantity,
              unitPrice,
              lineTotal: unitPrice * item.quantity
            };
          })
        });
        orderRef = res.orderRef;
      }

      const msg = buildBagOrderMessage({
        shop: shopConfig,
        orderRef,
        items,
        customerName,
        customerPhone,
        fulfillmentType,
        deliveryAddress,
        enquiryMessage
      });
      const whatsappUrl = buildWhatsAppUrl(shopConfig.whatsappNumber, msg);

      setConfirmedOrder({
        orderRef,
        whatsappUrl,
        total: totalAmount,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        fulfillmentType
      });
      clearCart();
      openWhatsAppChat(shopConfig.whatsappNumber, msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ShopLayout shopConfig={shopConfig} categories={categories}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <PageHeadline
            title="Shopping Cart & WhatsApp Order"
            subtitle="Review your items, enter your contact & collection details, and send your order to CRS Shopping Centre."
          />
          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
          >
            <ArrowLeft className="h-4 w-4" />
            Continue Shopping
          </Link>
        </div>

        {confirmedOrder ? (
          <div className="rounded-2xl border border-[#111111] bg-[#F7F7F7] p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-7 w-7 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#666666]">
                  Order Saved in Store Database
                </p>
                <h2 className="text-2xl font-bold text-[#111111]">
                  Order Reference: {confirmedOrder.orderRef}
                </h2>
                <p className="text-sm text-[#666666]">
                  Customer: <strong>{confirmedOrder.customerName}</strong> ({confirmedOrder.customerPhone}) •{' '}
                  {confirmedOrder.fulfillmentType} • Total:{' '}
                  <strong className="font-mono">
                    {formatCurrencyExact(confirmedOrder.total, shopConfig.currencySymbol)}
                  </strong>
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E5E5] bg-white p-4 text-xs sm:text-sm text-[#666666] space-y-1.5">
              <p className="font-bold text-[#111111]">Next Step: Complete WhatsApp Message</p>
              <p>
                WhatsApp click-to-chat opens with your pre-filled order message addressed to +{shopConfig.whatsappNumber}. Please press <strong>Send</strong> inside WhatsApp if it has not been sent yet.
              </p>
              <p>
                No online payment is collected on this website. Payment and final invoice are handled directly with {shopConfig.shopName}.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={confirmedOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-5 py-3 text-sm font-semibold text-white hover:bg-black/85"
              >
                <MessageCircle className="h-4 w-4" />
                Open / Send on WhatsApp
              </a>
              <Link
                to="/catalog"
                className="inline-flex items-center rounded-lg border border-[#E5E5E5] bg-white px-5 py-3 text-sm font-semibold text-[#111111] hover:bg-[#F7F7F7]"
              >
                Browse More Products
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-10 text-center space-y-3">
            <h3 className="text-lg font-bold">Your shopping cart is empty</h3>
            <p className="text-sm text-[#666666]">
              Browse mobile phones, accessories, electronics, furniture, and computer setups to add items.
            </p>
            <Link
              to="/catalog"
              className="inline-flex items-center rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Browse Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-3">
              {items.map((item) => {
                const img = getProductPrimaryImage(item.product);
                const unitPrice = getEffectivePrice(item.product);
                return (
                  <div
                    key={item.product.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#E5E5E5] bg-white p-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] flex items-center justify-center">
                        {img ? (
                          <img src={img} alt={item.product.name} className="h-full w-full object-contain p-1" />
                        ) : (
                          <Smartphone className="h-6 w-6 text-[#666666]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#666666]">
                          {item.product.brand} {item.product.model}
                        </p>
                        <Link
                          to={`/product/${item.product.id}`}
                          className="block truncate text-base font-bold text-[#111111] hover:underline"
                        >
                          {item.product.name}
                        </Link>
                        <p className="font-mono text-sm font-bold text-[#111111] mt-0.5">
                          {formatCurrencyExact(unitPrice, shopConfig.currencySymbol)} × {item.quantity} ={' '}
                          {formatCurrencyExact(unitPrice * item.quantity, shopConfig.currencySymbol)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <div className="flex items-center gap-1 rounded-lg border border-[#E5E5E5] px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, -1)}
                          className="p-1 hover:bg-[#F7F7F7] rounded"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="font-mono text-sm font-bold w-6 text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.product.id, 1)}
                          className="p-1 hover:bg-[#F7F7F7] rounded"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        className="rounded-lg border border-[#E5E5E5] p-2 text-red-600 hover:bg-red-50"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}

              <SecondaryButton type="button" onClick={clearCart}>
                <Trash2 className="h-4 w-4" />
                Clear Cart
              </SecondaryButton>
            </div>

            <form
              onSubmit={handleConfirmOrder}
              className="lg:col-span-5 rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4 h-fit"
            >
              <h3 className="text-lg font-bold text-[#111111]">Customer & Order Details</h3>
              <div className="flex items-center justify-between border-y border-[#E5E5E5] py-3">
                <span className="text-sm font-semibold text-[#666666]">Order Total</span>
                <span className="font-mono text-xl font-bold text-[#111111]">
                  {formatCurrencyExact(totalAmount, shopConfig.currencySymbol)}
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Customer Name *</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your full name"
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

                <div>
                  <label className="block text-xs font-semibold mb-1">Collection / Delivery Preference *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Store Collection', 'Local Delivery'] as FulfillmentType[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setFulfillmentType(mode)}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                          fulfillmentType === mode
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-[#E5E5E5] bg-white text-[#111111]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {fulfillmentType === 'Local Delivery' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1">Delivery Address *</label>
                    <textarea
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House/Shop address, landmark, Gudalur..."
                      className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1">Additional Order Instructions</label>
                  <textarea
                    rows={2}
                    value={enquiryMessage}
                    onChange={(e) => setEnquiryMessage(e.target.value)}
                    placeholder="Color preference, pickup time, or delivery note..."
                    className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <p className="rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] p-3 text-xs text-[#666666]">
                No online payment gateway is used. Confirming saves your order reference and opens WhatsApp so you can send the order details to {shopConfig.shopName}.
              </p>

              {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

              <PrimaryButton type="submit" disabled={submitting} className="w-full">
                <MessageCircle className="h-4 w-4" />
                {submitting ? 'Confirming Order...' : 'Confirm Order & Send via WhatsApp'}
              </PrimaryButton>
            </form>
          </div>
        )}
      </div>
    </ShopLayout>
  );
}
