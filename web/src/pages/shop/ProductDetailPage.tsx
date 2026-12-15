import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone
} from 'lucide-react';
import { PrimaryButton, SecondaryButton, StatusBadge } from '../../components/UiPrimitives';
import { useCart } from '../../contexts/CartContext';
import { usePublicStoreData } from '../../hooks/usePublicStoreData';
import { ShopLayout } from '../../layouts/ShopLayout';
import { submitPublicOrder } from '../../services/crsService';
import { isFirebaseConfigured } from '../../services/firebase';
import type { FulfillmentType } from '../../types/crs';
import {
  formatCurrencyExact,
  generateRefCode,
  getDiscountPercent,
  getEffectivePrice,
  getProductAllImages
} from '../../utils/formatters';
import { buildSingleProductOrderMessage, openWhatsAppChat } from '../../utils/whatsapp';

export function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const { products, categories, shopConfig, loading } = usePublicStoreData();
  const { addToCart } = useCart();

  const product = useMemo(
    () => products.find((p) => p.id === productId),
    [products, productId]
  );

  const images = useMemo(() => (product ? getProductAllImages(product) : []), [product]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [qty, setQty] = useState(1);

  // Quick WhatsApp order form
  const [showOrderBox, setShowOrderBox] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('Store Collection');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrderRef, setConfirmedOrderRef] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState('');

  if (loading) {
    return (
      <ShopLayout shopConfig={shopConfig} categories={categories}>
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-12 text-center text-sm text-[#666666]">
          Loading product details...
        </div>
      </ShopLayout>
    );
  }

  if (!product) {
    return (
      <ShopLayout shopConfig={shopConfig} categories={categories}>
        <div className="rounded-xl border border-[#E5E5E5] bg-[#F7F7F7] p-12 text-center space-y-4">
          <h2 className="text-xl font-bold text-[#111111]">Product Not Found</h2>
          <p className="text-sm text-[#666666]">
            This product may have been hidden or removed from the storefront.
          </p>
          <Link
            to="/catalog"
            className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Catalog
          </Link>
        </div>
      </ShopLayout>
    );
  }

  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const isAvailable =
    product.availabilityStatus !== 'Unavailable' &&
    product.availabilityStatus !== 'Out of Stock' &&
    product.stockQty > 0;
  const activeImg = images[activeImageIdx] || images[0] || '';

  const handleDirectOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (customerPhone.trim().length < 6) {
      setError('Please enter a valid 10-digit mobile number.');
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
          customerMessage: instructions,
          items: [
            {
              productId: product.id,
              productName: product.name,
              brand: product.brand,
              model: product.model,
              quantity: qty,
              unitPrice: effectivePrice,
              lineTotal: effectivePrice * qty
            }
          ]
        });
        orderRef = res.orderRef;
      }

      setConfirmedOrderRef(orderRef);
      const waMsg = buildSingleProductOrderMessage({
        shop: shopConfig,
        orderRef,
        product,
        quantity: qty,
        customerName,
        customerPhone,
        fulfillmentType,
        deliveryAddress,
        enquiryMessage: instructions
      });
      openWhatsAppChat(shopConfig.whatsappNumber, waMsg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ShopLayout shopConfig={shopConfig} categories={categories}>
      <div className="space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#111111] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Catalog
          </Link>
          <span className="text-xs font-mono text-[#666666]">SKU: {product.sku}</span>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex h-80 sm:h-[420px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7]">
              {activeImg ? (
                <img src={activeImg} alt={product.name} className="h-full w-full object-contain p-4" />
              ) : (
                <Smartphone className="h-20 w-20 text-[#666666]" />
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-[#F7F7F7] p-1 ${
                      activeImageIdx === idx ? 'border-[#111111] ring-1 ring-[#111111]' : 'border-[#E5E5E5]'
                    }`}
                  >
                    <img src={imgUrl} alt={`${product.name} view ${idx + 1}`} className="h-full w-full object-contain" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info & Actions */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-[#E5E5E5] bg-[#F7F7F7] px-2.5 py-0.5 text-xs font-semibold text-[#111111]">
                  {product.category}
                </span>
                {product.subcategory && (
                  <span className="rounded border border-[#E5E5E5] px-2.5 py-0.5 text-xs font-semibold text-[#666666]">
                    {product.subcategory}
                  </span>
                )}
                <StatusBadge
                  label={
                    product.availabilityStatus === 'Unavailable'
                      ? 'Unavailable'
                      : isAvailable
                        ? `In Stock (${product.stockQty})`
                        : product.availabilityStatus || 'Out of Stock'
                  }
                  tone={isAvailable ? 'success' : 'warning'}
                />
              </div>

              <p className="text-xs font-bold uppercase tracking-wider text-[#666666]">
                {product.brand} {product.model}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#111111]">{product.name}</h1>

              <div className="flex items-baseline gap-3 pt-1">
                <span className="font-mono text-3xl font-bold text-[#111111]">
                  {formatCurrencyExact(effectivePrice, shopConfig.currencySymbol)}
                </span>
                {discountPct > 0 && (
                  <>
                    <span className="font-mono text-base text-[#666666] line-through">
                      {formatCurrencyExact(product.sellPrice, shopConfig.currencySymbol)}
                    </span>
                    <span className="rounded bg-[#111111] px-2 py-0.5 text-xs font-bold text-white">
                      Save {discountPct}%
                    </span>
                  </>
                )}
              </div>
            </div>

            {product.description && (
              <p className="text-sm leading-relaxed text-[#666666]">{product.description}</p>
            )}

            {product.warrantyInfo && (
              <div className="flex items-center gap-2 rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] px-3.5 py-2.5 text-xs font-semibold text-[#111111]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>Warranty: {product.warrantyInfo}</span>
              </div>
            )}

            {/* Quantity & Action Buttons */}
            <div className="space-y-3 border-t border-[#E5E5E5] pt-4">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold uppercase tracking-wider text-[#666666]">
                  Quantity
                </span>
                <div className="flex items-center gap-2 rounded-lg border border-[#E5E5E5] px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="rounded p-1 hover:bg-[#F7F7F7]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-mono text-sm font-bold">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    className="rounded p-1 hover:bg-[#F7F7F7]"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <SecondaryButton
                  type="button"
                  disabled={product.availabilityStatus === 'Unavailable'}
                  onClick={() => {
                    addToCart(product, qty);
                    setCartNotice(`Added ${qty} × ${product.name} to your cart.`);
                  }}
                  className="flex-1"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Cart
                </SecondaryButton>

                <PrimaryButton
                  type="button"
                  disabled={product.availabilityStatus === 'Unavailable'}
                  onClick={() => setShowOrderBox((v) => !v)}
                  className="flex-1"
                >
                  <MessageCircle className="h-4 w-4" />
                  Order via WhatsApp
                </PrimaryButton>
              </div>

              {cartNotice && (
                <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  <span>{cartNotice}</span>
                  <Link to="/bag" className="underline font-bold">
                    Go to Cart
                  </Link>
                </div>
              )}
            </div>

            {/* Direct Order Form */}
            {showOrderBox && (
              <div className="rounded-xl border border-[#111111] bg-[#F7F7F7] p-4 sm:p-5 space-y-3">
                {confirmedOrderRef ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-emerald-800">
                      <CheckCircle2 className="h-5 w-5" />
                      <h3 className="text-base font-bold">Order Recorded: {confirmedOrderRef}</h3>
                    </div>
                    <p className="text-xs text-[#666666]">
                      Your order has been saved with reference <strong>{confirmedOrderRef}</strong>. WhatsApp should open with your pre-filled order message — please tap Send in WhatsApp to notify {shopConfig.shopName}.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleDirectOrder} className="space-y-3">
                    <h3 className="text-sm font-bold text-[#111111]">
                      Confirm Order & Send on WhatsApp
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Your Full Name *"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
                      />
                      <input
                        type="tel"
                        placeholder="Mobile Number *"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
                      />
                    </div>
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
                    {fulfillmentType === 'Local Delivery' && (
                      <input
                        type="text"
                        placeholder="Delivery Address in Gudalur / Nilgiris *"
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
                      />
                    )}
                    <input
                      type="text"
                      placeholder="Additional order instructions (color, variant, timing)"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
                    />
                    {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
                    <PrimaryButton type="submit" disabled={submitting} className="w-full">
                      <MessageCircle className="h-4 w-4" />
                      {submitting ? 'Saving Order...' : 'Confirm & Open WhatsApp'}
                    </PrimaryButton>
                  </form>
                )}
              </div>
            )}

            {/* Specifications Table */}
            {product.specifications && product.specifications.length > 0 && (
              <div className="space-y-2 border-t border-[#E5E5E5] pt-4">
                <h2 className="text-base font-bold text-[#111111]">Specifications</h2>
                <div className="overflow-hidden rounded-xl border border-[#E5E5E5]">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <tbody className="divide-y divide-[#E5E5E5]">
                      {product.specifications.map((spec, idx) => (
                        <tr key={idx} className={idx % 2 === 0 ? 'bg-[#F7F7F7]' : 'bg-white'}>
                          <th className="w-2/5 px-3.5 py-2.5 font-semibold text-[#666666]">
                            {spec.key}
                          </th>
                          <td className="px-3.5 py-2.5 font-medium text-[#111111]">{spec.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ShopLayout>
  );
}
