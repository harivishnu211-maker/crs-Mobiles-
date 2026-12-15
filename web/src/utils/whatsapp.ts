import type {
  CartItem,
  FulfillmentType,
  InvoiceItem,
  ProductItem,
  PublicShopConfig,
  RepairTicketItem,
  WhatsAppOrderItem
} from '../types/crs';
import { formatCurrencyExact, getEffectivePrice } from './formatters';

export const DEFAULT_WHATSAPP_NUMBER = '919943293140';

export function sanitizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits.length >= 8 ? digits : DEFAULT_WHATSAPP_NUMBER;
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const cleanNumber = sanitizeWhatsAppNumber(phoneNumber);
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

export function openWhatsAppChat(phoneNumber: string, message: string): void {
  const url = buildWhatsAppUrl(phoneNumber, message);
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function buildSingleProductOrderMessage(params: {
  shop: PublicShopConfig;
  orderRef: string;
  product: ProductItem;
  quantity: number;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  enquiryMessage: string;
}): string {
  const {
    shop,
    orderRef,
    product,
    quantity,
    customerName,
    customerPhone,
    fulfillmentType,
    deliveryAddress,
    enquiryMessage
  } = params;
  const unitPrice = getEffectivePrice(product);
  const total = unitPrice * quantity;
  const orderDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  return [
    `*${shop.shopName} – New Order*`,
    `Order Reference: ${orderRef}`,
    `Order Date: ${orderDate}`,
    '',
    `Customer Name: ${customerName.trim()}`,
    `Customer Mobile: ${customerPhone.trim()}`,
    `Preference: ${fulfillmentType}`,
    fulfillmentType === 'Local Delivery' && deliveryAddress.trim()
      ? `Delivery Address: ${deliveryAddress.trim()}`
      : '',
    '',
    `Product: ${product.name}`,
    `Brand & Model: ${product.brand} ${product.model}`.trim(),
    `Quantity: ${quantity}`,
    `Unit Price: ${formatCurrencyExact(unitPrice, shop.currencySymbol)}`,
    `Total Amount: ${formatCurrencyExact(total, shop.currencySymbol)}`,
    enquiryMessage.trim() ? `Instructions: ${enquiryMessage.trim()}` : '',
    '',
    `Please confirm availability and order status.`
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildBagOrderMessage(params: {
  shop: PublicShopConfig;
  orderRef: string;
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  enquiryMessage: string;
}): string {
  const {
    shop,
    orderRef,
    items,
    customerName,
    customerPhone,
    fulfillmentType,
    deliveryAddress,
    enquiryMessage
  } = params;
  const total = items.reduce((sum, item) => sum + getEffectivePrice(item.product) * item.quantity, 0);
  const orderDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const lines = items.map((item, idx) => {
    const unit = getEffectivePrice(item.product);
    return `${idx + 1}. ${item.product.name} (${item.product.brand} ${item.product.model}) × ${item.quantity} @ ${formatCurrencyExact(unit, shop.currencySymbol)} = ${formatCurrencyExact(unit * item.quantity, shop.currencySymbol)}`;
  });

  return [
    `*${shop.shopName} – New Order*`,
    `Order Reference: ${orderRef}`,
    `Order Date: ${orderDate}`,
    '',
    `Customer Name: ${customerName.trim()}`,
    `Customer Mobile: ${customerPhone.trim()}`,
    `Preference: ${fulfillmentType}`,
    fulfillmentType === 'Local Delivery' && deliveryAddress.trim()
      ? `Delivery Address: ${deliveryAddress.trim()}`
      : '',
    '',
    'Order Items:',
    ...lines,
    '',
    `Total Amount: ${formatCurrencyExact(total, shop.currencySymbol)}`,
    enquiryMessage.trim() ? `Instructions: ${enquiryMessage.trim()}` : '',
    '',
    `Please confirm availability and order status.`
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildOrderStatusUpdateMessage(
  shop: PublicShopConfig,
  order: WhatsAppOrderItem
): string {
  return [
    `*${shop.shopName} – Order Update*`,
    `Order Reference: ${order.orderRef}`,
    `Customer: ${order.customerName}`,
    `Item(s): ${order.productName}`,
    `Total Amount: ${formatCurrencyExact(order.totalAmount, shop.currencySymbol)}`,
    `Current Status: *${order.status}*`,
    order.invoiceNumber ? `Invoice No: ${order.invoiceNumber}` : '',
    '',
    `Thank you for shopping with ${shop.shopName}, Gudalur.`
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildServiceRequestMessage(params: {
  shop: PublicShopConfig;
  customerName: string;
  customerPhone: string;
  brand: string;
  model: string;
  issue: string;
}): string {
  return [
    `*${params.shop.shopName} – Mobile Service Request*`,
    `Customer Name: ${params.customerName.trim()}`,
    `Customer Mobile: ${params.customerPhone.trim()}`,
    `Device: ${params.brand.trim()} ${params.model.trim()}`.trim(),
    `Issue: ${params.issue.trim()}`
  ].join('\n');
}

export function buildRepairStatusMessage(
  shop: PublicShopConfig,
  ticket: RepairTicketItem
): string {
  const statusNote =
    ticket.status === 'Completed' || ticket.status === 'Ready for Delivery'
      ? `Your mobile repair is ${ticket.status.toLowerCase()}. Please contact or visit ${shop.shopName} for collection.`
      : `Your mobile repair status is now: ${ticket.status}.`;

  return [
    `${shop.shopName} – Service Update`,
    '',
    `Service ID: ${ticket.ticketNumber}`,
    `Brand: ${ticket.deviceBrand}`,
    `Model: ${ticket.deviceModel}`,
    `Current Status: ${ticket.status}`,
    ticket.showEstimateToCustomer && ticket.estimatedCost > 0
      ? `Estimated Charges: ${formatCurrencyExact(ticket.estimatedCost, shop.currencySymbol)}`
      : '',
    ticket.expectedDeliveryDate ? `Expected Delivery: ${ticket.expectedDeliveryDate}` : '',
    '',
    statusNote
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildInvoiceShareMessage(shop: PublicShopConfig, invoice: InvoiceItem): string {
  return [
    `*${shop.shopName}* – Digital Invoice`,
    `Invoice No: ${invoice.invoiceNumber}`,
    invoice.orderRef ? `Order Ref: ${invoice.orderRef}` : '',
    `Customer: ${invoice.customerName}${invoice.customerPhone ? ` (${invoice.customerPhone})` : ''}`,
    `Total Amount: ${formatCurrencyExact(invoice.grandTotal, shop.currencySymbol)}`,
    `Amount Received: ${formatCurrencyExact(invoice.amountReceived, shop.currencySymbol)}`,
    `Balance Due: ${formatCurrencyExact(invoice.outstandingBalance, shop.currencySymbol)}`,
    `Payment Status: ${invoice.paymentStatus}`,
    invoice.warrantyDetails ? `Warranty: ${invoice.warrantyDetails}` : '',
    '',
    shop.invoiceFooter
  ]
    .filter(Boolean)
    .join('\n');
}
