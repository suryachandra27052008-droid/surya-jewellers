'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isRingCategory } from '@/lib/ring-size';
import Image from 'next/image';
import { catalogImageLoader } from '@/lib/sanity/catalog-image-loader';
import { Heart } from 'lucide-react';
import { getSalePrice, useSeasonalSale } from '@/hooks/use-seasonal-sale';
import { useCartStore } from '@/stores/cart-store';
import { formatPrice, useCurrencyStore } from '@/stores/currency-store';
import { useWishlistStore } from '@/stores/wishlist-store';
import {
  getProductCanonicalSlug,
  getProductDisplayName,
  getProductImageAlt,
} from '@/lib/seo/product';
import type { LandingProduct } from './CategoryLanding';

export default function CategoryProductCard({ p, priority = false }: { p: LandingProduct; priority?: boolean }) {
  const router = useRouter();
  const { addItem, items: cartItems } = useCartStore();
  const { sale } = useSeasonalSale();
  const currency = useCurrencyStore(state => state.currency);
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const wishlistItems = useWishlistStore((s) => s.items);

  const slug = getProductCanonicalSlug(p);
  const img = p.images[0];
  const name = getProductDisplayName(p);
  const altText = getProductImageAlt(p);
  const salePrice = getSalePrice(p.price, sale);
  const wished = wishlistItems.some((item) => item._id === p._id);

  const cartItem = cartItems.find((i) => i._id === p._id);
  const atMax = !!cartItem;

  return (
    <div className="group relative h-full flex flex-col">
      <Link href={`/products/${slug}`} className="block">
        <div className="aspect-square relative overflow-hidden rounded-sm bg-gray-100">
          {img ? (
            <Image
              src={img}
              loader={catalogImageLoader}
              alt={altText}
              fill
              priority={priority}
              fetchPriority={priority ? 'high' : 'auto'}
              loading={priority ? 'eager' : 'lazy'}
              sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 24vw"
              quality={60}
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-charcoal-muted text-xs text-center px-2">
              {name}
            </div>
          )}
          {sale && p.price > 0 && (
            <span className="absolute bottom-2 left-2 rounded bg-gold px-2 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.12em] text-white shadow-sm">
              {sale.percent}% off
            </span>
          )}
        </div>
      </Link>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleWishlist({
            _id: p._id,
            name,
            price: p.price,
            image: img || '',
            slug,
            category: p.category,
            mainStoneType: p.mainStoneType,
            stockQuantity: 1,
          });
        }}
        aria-label={wished ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
        className={`absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/70 shadow-sm backdrop-blur transition-colors sm:h-9 sm:w-9 ${
          wished ? 'bg-gold text-white' : 'bg-white/90 text-charcoal hover:text-gold'
        }`}
      >
        <Heart className="h-4 w-4" fill={wished ? 'currentColor' : 'none'} strokeWidth={1.8} />
      </button>

      <div className="pt-2 pb-1 flex flex-col flex-1">
        <Link href={`/products/${slug}`} className="block min-h-[2.25rem] sm:min-h-[2.75rem]">
          <p className="text-charcoal text-xs sm:text-sm font-medium line-clamp-2 leading-snug">
            {name}
          </p>
        </Link>
        <div className="mt-0.5 mb-2 min-h-[2rem]">
          {salePrice ? (
            <>
              <p className="text-gold-ink text-xs sm:text-sm font-semibold">
                {formatPrice(salePrice, currency)}
              </p>
              <p className="text-[0.65rem] text-charcoal-muted line-through">
                {formatPrice(p.price, currency)}
              </p>
            </>
          ) : (
            <p className="text-gold-ink text-xs sm:text-sm font-semibold">
              {formatPrice(p.price, currency)}
            </p>
          )}
        </div>
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (atMax) return;
            if (isRingCategory(p.category)) { router.push(`/products/${slug}`); return; }
            addItem({
              _id: p._id,
              name: p.name,
              price: p.price,
              image: img || '',
              slug,
              mainStoneType: p.mainStoneType,
              stockQuantity: 1,
            });
          }}
          disabled={atMax}
          aria-label={atMax ? `In bag — ${name}` : isRingCategory(p.category) ? `Choose size for ${name}` : `Add to bag — ${name}`}
          className={`w-full text-center text-[0.65rem] sm:text-xs py-2.5 min-h-[44px] uppercase font-semibold tracking-wider rounded transition-all mt-auto ${
            atMax
              ? 'bg-charcoal/10 text-charcoal/40 cursor-not-allowed'
              : 'btn-gold'
          }`}
        >
          {atMax ? '✓ In Bag' : isRingCategory(p.category) ? 'Choose Size' : 'Add to Bag'}
        </button>
      </div>
    </div>
  );
}
