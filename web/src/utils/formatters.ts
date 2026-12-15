import type { Timestamp } from 'firebase/firestore';
import type { ProductItem } from '../types/crs';

export function formatCurrency(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString('en-IN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatCurrencyExact(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts) return new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  try {
    return ts.toDate().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return 'Just now';
  }
}

export function generateCode(prefix: string): string {
  const now = new Date();
  const stamp = `${now.getFullYear().toString().slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${stamp}-${rand}`;
}

export function generateRefCode(prefix: string, existingCount = 0): string {
  const nextNum = existingCount + 1;
  if (nextNum < 10000) {
    const rand = Math.floor(10 + Math.random() * 89);
    const padded = String(nextNum).padStart(3, '0');
    return `${prefix}-${padded}${rand}`;
  }
  return `${prefix}-${String(nextNum).padStart(4, '0')}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

export function normalizePhoneLast10(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function buildRepairTrackingId(serviceId: string, phone: string): string {
  const cleanId = serviceId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const cleanPhone = normalizePhoneLast10(phone);
  return `${cleanId}_${cleanPhone}`;
}

export function getEffectivePrice(product: ProductItem): number {
  const offer = Number(product.offerPrice || 0);
  const sell = Number(product.sellPrice || 0);
  if (offer > 0 && offer < sell) return offer;
  return sell;
}

export function getDiscountPercent(product: ProductItem): number {
  const offer = Number(product.offerPrice || 0);
  const sell = Number(product.sellPrice || 0);
  if (offer > 0 && sell > 0 && offer < sell) {
    return Math.round(((sell - offer) / sell) * 100);
  }
  return 0;
}

export function getProductPrimaryImage(product: ProductItem): string {
  if (product.images && product.images.length > 0 && product.images[0]) {
    return product.images[0];
  }
  return product.imageUri || '';
}

export function getProductAllImages(product: ProductItem): string[] {
  const list = [...(product.images || [])];
  if (product.imageUri && !list.includes(product.imageUri)) {
    list.unshift(product.imageUri);
  }
  return list.filter(Boolean);
}
