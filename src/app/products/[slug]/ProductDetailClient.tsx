'use client';

import { useEffect, useRef, useState } from 'react';
import { productDetails } from '@/lib/product-details';
import { useSearchParams } from 'next/navigation';
import { safeCollectionReturn } from '@/lib/collection-state';
import { isRingCategory, RING_SIZES } from '@/lib/ring-size';
import Image from 'next/image';
import { catalogImageLoader } from '@/lib/sanity/catalog-image-loader';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Heart } from 'lucide-react';
import { getSalePrice, useSeasonalSale } from '@/hooks/use-seasonal-sale';
import { useCartStore } from '@/stores/cart-store';
import { useCurrencyStore, formatPrice } from '@/stores/currency-store';
import { useWishlistStore } from '@/stores/wishlist-store';
import RecentlyViewed from '@/components/catalog/RecentlyViewed';
import ShippingOffer from '@/components/ui/ShippingOffer';
import { useRecentlyViewedStore } from '@/stores/recently-viewed-store';

export interface RelatedProduct {
  _id: string;
  name: string;
  slug: string;
  price: number;
  images: string[];
  mainStoneType: string;
  category: string;
}

const categoryEmojis: Record<string, string> = {
  Rings: '💍',
  Necklaces: '📿',
  Earrings: '✨',
  Bracelets: '⭐',
  Brooches: '⭐',
};

const stoneColors: Record<string, string> = {
  Diamond: '#E8E8E8',
  Ruby: '#E0115F',
  Emerald: '#50C878',
  Sapphire: '#0F52BA',
};

export interface ProductData {
  heading: string;
  colour: string;
  style?: string;
  centreShape?: string;
  collection?: { slug: string; title: string };
  _id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  category: string;
  silverWeight: number;
  grossWeight?: number;
  mainStoneType: string;
  diamondColorClarity: string;
  secondaryStoneType?: string;
  csWeight?: number;
  diamondWeight?: number;
  barcode?: string;
  description: string;
  inStock: boolean;
  stockQuantity: number;
  images: string[];
}

export default function ProductDetailClient({
  product,
  relatedProducts = [],
}: {
  product: ProductData;
  relatedProducts?: RelatedProduct[];
}) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const searchParams = useSearchParams();
  const returnTo = safeCollectionReturn(searchParams.get('returnTo'));
  const [addedToCart, setAddedToCart] = useState(false);
  const [selectedSize, setSelectedSize] = useState<number | null>(() => {
    const requested = searchParams.get('sizeIN');
    return isRingCategory(product.category) ? RING_SIZES.find(size => String(size) === requested) ?? null : null;
  });
  const [sizeError, setSizeError] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const sizePicker = useRef<HTMLDivElement>(null);

  const { addItem, items, isOpen, openCart } = useCartStore();
  const currency = useCurrencyStore((s) => s.currency);
  const { sale } = useSeasonalSale();
  const toggleWishlist = useWishlistStore((s) => s.toggleItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const wished = wishlistItems.some((item) => item._id === product._id);
  const salePrice = getSalePrice(product.price, sale);
  const recordViewed = useRecentlyViewedStore(state => state.record);
  useEffect(() => { recordViewed(product._id); }, [product._id, recordViewed]);

  const cartQuantity = items.filter(i => i._id === product._id).reduce((sum, item) => sum + item.quantity, 0);
  const hasUnsizedRing = isRingCategory(product.category) && items.some(i => i._id === product._id && i.ringSize === undefined);
  const atMaxQty = !hasUnsizedRing && cartQuantity >= (product.stockQuantity ?? 1);
  const unavailable = !product.inStock || product.stockQuantity <= 0 || !product.price;
  const needsSize = isRingCategory(product.category) && !selectedSize;

  const handleAddToCart = () => {
    if (unavailable) return;
    if (atMaxQty) return openCart();
    if (needsSize) {
      setSizeError(true);
      sizePicker.current?.focus({ preventScroll: true });
      sizePicker.current?.scrollIntoView({ block: 'center' });
      return;
    }
    setSizeError(false);
    addItem({
      _id: product._id,
      name: product.name,
      price: product.price,
      image: product.images?.[0] || '',
      slug: product.slug,
      silverWeight: product.silverWeight,
      mainStoneType: product.mainStoneType,
      stockQuantity: product.stockQuantity ?? 1,
      category: product.category,
      ...(isRingCategory(product.category) && selectedSize ? { ringSize: selectedSize } : {}),
    });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  };

  const details = productDetails(product);
  const purchaseButton = (
    <motion.button
      type="button"
      onClick={handleAddToCart}
      whileTap={unavailable ? {} : { scale: 0.97 }}
      disabled={unavailable}
      className={`w-full min-h-11 rounded-sm text-sm font-semibold uppercase ${
        unavailable ? 'bg-cream-dark text-charcoal-muted' : 'btn-gold'
      }`}
      style={{ paddingInline: '0.5rem', letterSpacing: 0 }}
    >
      {unavailable ? 'Unavailable' : atMaxQty ? 'View Bag' : needsSize ? 'Choose Size' : addedToCart ? 'Added to Bag' : 'Add to Bag'}
    </motion.button>
  );
  const specs = [
    { label: 'SKU', value: product.sku },
    { label: 'Silver Purity', value: '92.5% Sterling Silver' },
    ...details.specs,
    ...(product.colour ? [{ label: 'Colour', value: product.colour }] : []),
    ...(product.style ? [{ label: 'Design', value: product.style }] : []),
    ...(product.centreShape ? [{ label: 'Centre stone shape', value: product.centreShape }] : []),
    { label: 'Category', value: product.category },
    ...(product.barcode ? [{ label: 'Barcode', value: product.barcode }] : []),
  ];

  return (
    <div className="pt-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-charcoal-muted mb-8" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-gold transition-colors">Home</Link>
          <span>/</span>
          <Link href={returnTo} className="hover:text-gold transition-colors">Collections</Link>
          <span>/</span>
          <span className="text-charcoal">{product.name || product.category}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-6">
          {/* Image Gallery */}
          <div className="min-w-0">
            <div className="space-y-4">
              <div className="aspect-square bg-gradient-to-br from-cream-dark to-cream rounded overflow-hidden relative border border-cream-dark shadow-inner">
                {product.images && product.images.length > 0 ? (
                  <Image
                    key={product.images[selectedImageIndex]}
                    src={product.images[selectedImageIndex]}
                    loader={catalogImageLoader}
                    alt={product.heading}
                    fill
                    className="object-cover transition-transform duration-700 hover:scale-105"
                    sizes="(min-width: 1280px) 584px, (min-width: 1024px) calc(50vw - 56px), calc(100vw - 32px)"
                    loading="eager"
                    fetchPriority="high"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="text-8xl opacity-20">
                      {categoryEmojis[product.category] || '💎'}
                    </span>
                  </div>
                )}
                {product.mainStoneType && product.mainStoneType !== 'None' && (
                  <div className="absolute bottom-4 right-4 flex items-center gap-2 bg-white/90 px-3 py-1.5 rounded shadow-sm">
                    <span
                      className="w-3 h-3 rounded-full border border-black/10"
                      style={{ backgroundColor: stoneColors[product.mainStoneType] || '#ccc' }}
                    />
                    <span className="text-xs text-charcoal font-medium">{product.mainStoneType}</span>
                  </div>
                )}
                {sale && product.price > 0 && (
                  <div className="absolute top-4 left-4 rounded bg-gold px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-sm">
                    {sale.percent}% off
                  </div>
                )}
              </div>

              {product.images && product.images.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                  {product.images.map((img: string, i: number) => (
                    <button
                      key={i}
                      onClick={() => setSelectedImageIndex(i)}
                      className={`relative w-20 h-20 rounded overflow-hidden border-2 flex-shrink-0 transition-all ${
                        selectedImageIndex === i
                          ? 'border-gold ring-2 ring-gold/10'
                          : 'border-cream-dark hover:border-gold/40'
                      }`}
                    >
                      <Image
                        key={img}
                        src={img}
                        loader={catalogImageLoader}
                        alt={product.heading + ', view ' + (i + 1)}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Product Details */}
          <div className="min-w-0">
            <div className="space-y-6">
              <span className="text-gold-ink text-xs tracking-[0.3em] uppercase">
                {product.category}
              </span>

              <div className="flex items-start gap-4">
                <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-charcoal flex-1 min-w-0 break-words">
                  {product.heading}
                </h1>
                <button
                  type="button"
                  onClick={() =>
                    toggleWishlist({
                      _id: product._id,
                      name: product.name,
                      price: product.price,
                      image: product.images?.[0] || '',
                      slug: product.slug,
                      category: product.category,
                      mainStoneType: product.mainStoneType,
                      silverWeight: product.silverWeight,
                      stockQuantity: product.stockQuantity ?? 1,
                    })
                  }
                  aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                  className={`mt-1 rounded-full border p-3 transition-colors ${
                    wished
                      ? 'border-gold bg-gold/10 text-gold'
                      : 'border-charcoal/15 text-charcoal-muted hover:border-gold/40 hover:text-gold'
                  }`}
                >
                  <Heart className="h-5 w-5" fill={wished ? 'currentColor' : 'none'} strokeWidth={1.8} />
                </button>
              </div>

              <div className="flex items-baseline gap-3">
                {product.price ? (
                  <>
                    {salePrice ? (
                      <span className="flex items-baseline gap-3">
                        <span className="text-2xl font-semibold text-gold">
                          {formatPrice(salePrice, currency)}
                        </span>
                        <span className="text-base text-charcoal-muted line-through">
                          {formatPrice(product.price, currency)}
                        </span>
                      </span>
                    ) : (
                      <span className="text-2xl font-semibold text-charcoal">
                        {formatPrice(product.price, currency)}
                      </span>
                    )}
                    <span className="text-xs text-charcoal-muted">Includes Indian taxes. International duties and taxes may apply.</span>
                  </>
                ) : (
                  <span className="text-2xl font-semibold text-charcoal">Contact for Price</span>
                )}
              </div>

              <div className="h-[1px] bg-gradient-to-r from-gold/40 via-gold/20 to-transparent" />

              {/* Ring Size Selector — shown for all Ring/Rings category products */}
              {isRingCategory(product.category) && (
                <div ref={sizePicker} tabIndex={-1} role="group" aria-label="Ring size (India)">
                  <p
                    className="mb-3"
                    style={{
                      fontFamily: 'var(--font-cinzel), serif',
                      color: 'var(--gold-ink)',
                      fontSize: '0.7rem',
                      letterSpacing: '3px',
                      textTransform: 'uppercase',
                    }}
                  >
                    Ring Size (India)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {RING_SIZES.map((size) => (
                      <button
                        key={size}
                        type="button"
                        aria-label={`Ring size ${size}`}
                        aria-pressed={selectedSize === size}
                        onClick={() => {
                          setSelectedSize(size);
                          setSizeError(false);
                          const url = new URL(window.location.href);
                          url.searchParams.set('sizeIN', String(size));
                          window.history.replaceState(null, '', url);
                        }}
                        style={{
                          width: '40px',
                          height: '40px',
                          fontSize: '0.8rem',
                          fontWeight: 500,
                          border: '1.5px solid #c9a84c',
                          backgroundColor: selectedSize === size ? '#c9a84c' : 'transparent',
                          color: selectedSize === size ? '#111' : 'var(--gold-ink)',
                          cursor: 'pointer',
                          transition: 'all 0.18s',
                          boxShadow: selectedSize === size ? '0 0 8px rgba(201,168,76,0.45)' : 'none',
                        }}
                        onMouseEnter={(e) => {
                          if (selectedSize !== size) {
                            e.currentTarget.style.boxShadow = '0 0 8px rgba(201,168,76,0.35)';
                            e.currentTarget.style.backgroundColor = 'rgba(201,168,76,0.12)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (selectedSize !== size) {
                            e.currentTarget.style.boxShadow = 'none';
                            e.currentTarget.style.backgroundColor = 'transparent';
                          }
                        }}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide(true)}
                    className="mt-2 text-xs hover:underline transition-all"
                    style={{ color: 'var(--gold-ink)' }}
                  >
                    Not sure of your size? View Size Guide
                  </button>
                  {sizeError && (
                    <p role="alert" className="mt-2 text-xs font-medium text-gold-ink">
                      ⚠ Please select a ring size to continue
                    </p>
                  )}
                </div>
              )}

              <ShippingOffer />
              <Link className="text-xs underline underline-offset-4" href="/shipping#exchanges">
                Exchanges only within 7 days for eligible pieces. Statutory rights apply.
              </Link>
              <div className="hidden md:block">{purchaseButton}</div>
              <div className="text-sm text-charcoal-muted leading-relaxed space-y-3">
                {details.description.split('\n\n').map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
                {product.collection && (
                  <Link href={'/shop/' + product.collection.slug} className="inline-block underline underline-offset-4">
                    Explore {product.collection.title}
                  </Link>
                )}
              </div>

              {/* Specifications Table */}
              <div className="bg-cream rounded p-6">
                <h2 className="text-xs tracking-[0.2em] uppercase text-charcoal-muted mb-4 font-semibold">
                  Specifications
                </h2>
                <div className="space-y-3">
                  {specs.map((spec) => (
                    <div key={spec.label} className="flex items-center justify-between gap-3 text-sm [&>*:last-child]:text-right [&>*:last-child]:break-words">
                      <span className="text-charcoal-muted">{spec.label}</span>
                      <span className="text-charcoal font-medium">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>

        {!isOpen && !showSizeGuide && (
          <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-[minmax(0,1fr)_minmax(8rem,1fr)] items-center gap-3 border-t border-cream-dark bg-white px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-[0_-3px_12px_rgba(0,0,0,0.06)] md:hidden">
            <div className="min-w-0 text-charcoal">
              <p className="truncate text-xs text-charcoal-muted">{product.name}</p>
              <p className="text-sm font-semibold break-words">{product.price ? formatPrice(salePrice ?? product.price, currency) : 'Contact for price'}</p>
              {selectedSize && !atMaxQty && <p className="text-xs text-charcoal-muted">Size {selectedSize} (India)</p>}
            </div>
            {purchaseButton}
          </div>
        )}

        {/* You may also like */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 pt-16 border-t border-cream-dark">
            <div className="text-center mb-10">
              <span className="text-gold-ink text-xs tracking-[0.4em] uppercase">From Our Collection</span>
              <h2 className="font-serif text-2xl sm:text-3xl mt-3 text-charcoal">You May Also Like</h2>
              <div className="h-[1px] w-16 bg-gradient-to-r from-transparent via-gold to-transparent mx-auto mt-4" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedProducts.map((rp) => (
                <Link key={rp._id} href={`/products/${rp.slug}?${new URLSearchParams({ returnTo })}`} className="group block">
                  <div className="aspect-square bg-gradient-to-br from-cream-dark to-cream rounded overflow-hidden relative border border-cream-dark mb-3">
                    {rp.images[0] ? (
                      <Image
                        src={rp.images[0]}
                        loader={catalogImageLoader}
                        alt={`${rp.name} — 92.5 Sterling Silver`}
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 640px) 100vw, 33vw"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-6xl opacity-20">💎</div>
                    )}
                  </div>
                  <p className="text-xs text-charcoal-muted tracking-wide uppercase">{rp.category}</p>
                  <p className="font-serif text-charcoal text-sm mt-0.5 group-hover:text-gold transition-colors">{rp.name}</p>
                  <p className="text-sm font-medium text-charcoal mt-1">
                    {rp.price ? formatPrice(rp.price, currency) : 'Contact for Price'}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"><RecentlyViewed currentId={product._id} returnTo={returnTo} /></div>

      {/* Size Guide Modal */}
      {showSizeGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}
          onClick={() => setShowSizeGuide(false)}
        >
          <div
            className="bg-white rounded-lg max-w-md w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-serif text-xl text-charcoal">Ring Size Guide</h3>
              <button
                onClick={() => setShowSizeGuide(false)}
                className="text-charcoal-muted hover:text-charcoal text-lg leading-none"
              >
                ✕
              </button>
            </div>

            <div className="mb-6">
              <h4 className="text-sm font-semibold text-charcoal mb-3">How to Measure at Home</h4>
              <ol className="text-sm text-charcoal-muted space-y-2 list-decimal list-inside leading-relaxed">
                <li>Cut a thin strip of paper or use a string.</li>
                <li>Wrap it snugly around the base of your finger.</li>
                <li>Mark where the strip meets or overlaps.</li>
                <li>Measure that length in millimetres — this is your finger circumference.</li>
                <li>Match to the table below to find your Indian ring size.</li>
              </ol>
              <p className="text-xs text-charcoal-muted mt-3 italic">
                Tip: Measure in the evening when fingers are slightly larger.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-charcoal mb-3">Indian Size Conversion</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr style={{ background: '#f5f0e8' }}>
                      <th className="border border-cream-dark px-3 py-2 text-left text-charcoal font-semibold">Indian Size</th>
                      <th className="border border-cream-dark px-3 py-2 text-left text-charcoal font-semibold">Circumference (mm)</th>
                      <th className="border border-cream-dark px-3 py-2 text-left text-charcoal font-semibold">Diameter (mm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {([
                      [5, 49.3, 15.7], [6, 51.9, 16.5], [7, 54.4, 17.3], [8, 57.0, 18.1],
                      [9, 59.5, 18.9], [10, 62.1, 19.8], [11, 64.6, 20.6], [12, 67.2, 21.4],
                      [13, 69.7, 22.2], [14, 72.3, 23.0], [15, 74.8, 23.8], [16, 77.4, 24.6],
                      [17, 79.9, 25.4], [18, 82.5, 26.3], [19, 85.0, 27.0], [20, 87.6, 27.9],
                    ] as [number, number, number][]).map(([indian, circ, diam]) => (
                      <tr
                        key={indian}
                        style={{
                          background: selectedSize === indian ? 'rgba(201,168,76,0.12)' : 'transparent',
                        }}
                      >
                        <td className="border border-cream-dark px-3 py-2 font-medium text-charcoal">
                          {indian}
                          {selectedSize === indian && (
                            <span className="ml-1.5 text-[0.6rem] font-normal" style={{ color: '#c9a84c' }}>← your size</span>
                          )}
                        </td>
                        <td className="border border-cream-dark px-3 py-2 text-charcoal-muted">{circ}</td>
                        <td className="border border-cream-dark px-3 py-2 text-charcoal-muted">{diam}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
