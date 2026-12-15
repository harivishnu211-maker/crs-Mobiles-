import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Smartphone } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import type { ProductItem } from '../types/crs';
import {
  formatCurrency,
  getDiscountPercent,
  getEffectivePrice,
  getProductPrimaryImage
} from '../utils/formatters';
import { SecondaryButton, StatusBadge } from './UiPrimitives';

export function ProductCard({
  product,
  currencySymbol = '₹'
}: {
  product: ProductItem;
  currencySymbol?: string;
}) {
  const { items, addToCart, updateQuantity } = useCart();
  const inBag = items.find((i) => i.product.id === product.id)?.quantity || 0;
  const primaryImage = getProductPrimaryImage(product);
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const isAvailable =
    product.availabilityStatus !== 'Unavailable' &&
    product.availabilityStatus !== 'Out of Stock' &&
    product.stockQty > 0;

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-[#E5E5E5] bg-white p-4 transition hover:border-[#111111]">
      <Link to={`/product/${product.id}`} className="block space-y-3">
        <div className="relative flex h-48 w-full items-center justify-center overflow-hidden rounded-lg border border-[#E5E5E5] bg-[#F7F7F7]">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-contain p-3 transition duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <Smartphone className="h-12 w-12 text-[#666666]" />
          )}

          {discountPct > 0 && (
            <span className="absolute left-2.5 top-2.5 rounded bg-[#111111] px-2 py-0.5 text-[11px] font-bold text-white">
              {discountPct}% OFF
            </span>
          )}
          {product.featured && (
            <span className="absolute right-2.5 top-2.5 rounded border border-[#E5E5E5] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#111111]">
              Featured
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold uppercase tracking-wide text-[#666666]">
            {product.brand} {product.model}
          </span>
          <StatusBadge
            label={
              product.availabilityStatus === 'Unavailable'
                ? 'Unavailable'
                : isAvailable
                  ? `${product.stockQty} in stock`
                  : product.availabilityStatus || 'Out of Stock'
            }
            tone={isAvailable ? 'success' : 'warning'}
          />
        </div>

        <div>
          <p className="text-[11px] font-medium text-[#666666]">
            {product.category}
            {product.subcategory ? ` • ${product.subcategory}` : ''}
          </p>
          <h3 className="mt-0.5 line-clamp-2 text-base font-bold text-[#111111]">{product.name}</h3>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-lg font-bold text-[#111111]">
              {formatCurrency(effectivePrice, currencySymbol)}
            </span>
            {discountPct > 0 && (
              <span className="font-mono text-xs text-[#666666] line-through">
                {formatCurrency(product.sellPrice, currencySymbol)}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="mt-4 flex items-center gap-2 border-t border-[#E5E5E5] pt-3">
        {inBag > 0 ? (
          <div className="flex flex-1 items-center justify-between rounded-lg border border-[#111111] px-2 py-1.5">
            <button
              type="button"
              onClick={() => updateQuantity(product.id, -1)}
              className="rounded p-1 text-[#111111] hover:bg-[#F7F7F7]"
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs font-bold">{inBag} in cart</span>
            <button
              type="button"
              onClick={() => updateQuantity(product.id, 1)}
              className="rounded p-1 text-[#111111] hover:bg-[#F7F7F7]"
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <SecondaryButton
            type="button"
            disabled={product.availabilityStatus === 'Unavailable'}
            onClick={() => addToCart(product, 1)}
            className="flex-1 py-2 text-xs"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Add to Cart
          </SecondaryButton>
        )}
        <Link
          to={`/product/${product.id}`}
          className="inline-flex items-center justify-center rounded-lg bg-[#111111] px-3.5 py-2 text-xs font-semibold text-white hover:bg-black/85"
        >
          Details
        </Link>
      </div>
    </article>
  );
}
