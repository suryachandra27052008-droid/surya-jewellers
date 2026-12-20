import { calculateSaleTotals, type SeasonalSaleSettings } from '@/lib/sale';
import { getShipping } from '@/lib/shipping';
import type { ShippingPromotionSettings } from '@/lib/shipping-promotion';
import { getProductCanonicalSlug, getProductDisplayName, getProductMetaDescription, SITE_URL, type ProductSeoInput } from './product';

export type ShoppingProduct = ProductSeoInput & {
  _id: string;
  price: number;
  images?: (string | null)[];
  inStock?: boolean;
  stockQuantity?: number;
};

export const SHOPPING_FILTER = `_type == "product" && !(_id in path("drafts.**")) &&
  price >= 1000 && inStock != false && coalesce(stockQuantity, 1) > 0 && defined(images[0].asset)`;

function xml(value: string) {
  return value.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function shoppingFeed(products: ShoppingProduct[], settings: (SeasonalSaleSettings & ShippingPromotionSettings) | null) {
  const seen = new Set<string>();
  const items: string[] = [];
  for (const p of products) {
    const images = [...new Set(p.images?.filter((url): url is string => !!url && url.startsWith('https://cdn.sanity.io/')))];
    if (!images.length || !p.name?.trim() || !Number.isFinite(p.price) || p.price < 1000 ||
        p.inStock === false || (p.stockQuantity ?? 1) <= 0) continue;
    const url = SITE_URL + '/products/' + getProductCanonicalSlug(p);
    if (seen.has(url)) continue;
    seen.add(url);
    const { discountedSubtotal: price } = calculateSaleTotals(p.price, settings);
    const shipping = getShipping(price, 'IN', settings);
    const name = getProductDisplayName(p);
    items.push(`<item>
      <g:id>${xml(p._id)}</g:id>
      <g:title>${xml(name.slice(0, 150))}</g:title>
      <g:description>${xml(getProductMetaDescription(p))}</g:description>
      <g:link>${xml(url)}</g:link>
      <g:image_link>${xml(images[0])}</g:image_link>
      ${images.slice(1, 11).map(image => '<g:additional_image_link>' + xml(image) + '</g:additional_image_link>').join('')}
      <g:availability>in_stock</g:availability>
      <g:price>${price.toFixed(2)} INR</g:price>
      <g:condition>new</g:condition>
      <g:brand>Surya Jewellers</g:brand>
      <g:material>925 sterling silver</g:material>
      ${p.category ? '<g:product_type>Jewellery &gt; ' + xml(p.category) + '</g:product_type>' : ''}
      <g:shipping><g:country>IN</g:country><g:price>${shipping.toFixed(2)} INR</g:price></g:shipping>
    </item>`);
  }
  if (!items.length) throw new Error('No eligible products for Google Shopping');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>
  <title>Surya Jewellers</title><link>${SITE_URL}</link>
  <description>925 sterling silver jewellery from Jaipur, India</description>
  ${items.join('\n')}
</channel></rss>`;
}
