import { calculateSaleTotals, type SeasonalSaleSettings } from '@/lib/sale';
import { getShipping } from '@/lib/shipping';
import type { ShippingPromotionSettings } from '@/lib/shipping-promotion';
import { getProductCanonicalSlug, listingFacts, listingImages, productType, productListingTitle, productListingDescription, SITE_URL, type ProductSeoInput } from './product';
import { isRingCategory, RING_SIZES } from '@/lib/ring-size';

// Use product-level destination rates for Google's automatic currency conversion.
// Keep prices in the same currency as the default product and checkout pages.
export const SHOPPING_COUNTRIES = ['IN', 'US', 'CA', 'AU', 'AE', 'IT', 'NZ'] as const;
// An item-level shipping price overrides Merchant Center's service, including its delivery estimate.
const nzDelivery = '<g:min_handling_time>1</g:min_handling_time><g:max_handling_time>2</g:max_handling_time>' +
  '<g:min_transit_time>9</g:min_transit_time><g:max_transit_time>12</g:max_transit_time>';
const googleCategories = new Map([
  ['bracelets', 191], ['brooches', 197], ['earrings', 194], ['studs', 194],
  ['necklaces', 196], ['pendants', 192], ['rings', 200],
]);

export type ShoppingProduct = ProductSeoInput & {
  _id: string;
  price: number;
  images?: (string | null)[];
  inStock?: boolean;
  stockQuantity?: number;
  manufacturerPartNumber?: string;
  gtin?: string;
};

export const SHOPPING_FILTER = `_type == "product" && !(_id in path("drafts.**")) &&
  price >= 1000 && inStock != false && coalesce(stockQuantity, 1) > 0 && defined(images[0].asset)`;

function xml(value: string) {
  return value.replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function validGtin(value: string) {
  if (!/^(?:\d{8}|\d{12,14})$/.test(value) || /^0+$/.test(value)) return false;
  const prefix = value.length === 14 ? value.slice(1) : value.length === 12 ? '0' + value : value;
  if (/^(?:2|0[24]|9[89])/.test(prefix)) return false;
  return [...value].reverse().reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10 === 0;
}

function detail(section: string, name: string, value: string) {
  return '<g:product_detail><g:section_name>' + xml(section) + '</g:section_name><g:attribute_name>' +
    xml(name) + '</g:attribute_name><g:attribute_value>' + xml(value) + '</g:attribute_value></g:product_detail>';
}

function attributes(p: ShoppingProduct) {
  const { main, secondary, colour, gross, diamond, coloured, set, style, shape } = listingFacts(p);
  const category = set ? 6463 : googleCategories.get(p.category?.trim().toLowerCase() || '');
  const gtin = p.gtin?.trim();
  const mpn = p.manufacturerPartNumber?.trim();
  const fields: string[] = [];
  if (p.category) fields.push('<g:product_type>' + xml(productType(p)) + '</g:product_type>');
  if (gross) fields.push('<g:product_weight>' + gross + ' g</g:product_weight>');
  if (style) fields.push(detail('Design', 'Silhouette', style));
  if (shape) fields.push(detail('Design', 'Centre stone shape', shape));
  if (main) fields.push(detail('Gemstones', 'Main stone', main));
  if (secondary.length) fields.push(detail('Gemstones', 'Secondary stones', secondary.join(', ')));
  if (diamond) fields.push(detail('Gemstones', 'Diamond weight', diamond + ' ct'));
  if (coloured) fields.push(detail('Gemstones', 'Coloured stone weight', coloured + ' ct'));
  if (category) fields.push(`<g:google_product_category>${category}</g:google_product_category>`);
  if (colour && colour.length <= 100) fields.push(`<g:color>${xml(colour)}</g:color>`);
  if (gtin && validGtin(gtin)) fields.push(`<g:gtin>${gtin}</g:gtin>`);
  if (mpn && mpn.length <= 70) fields.push(`<g:mpn>${xml(mpn)}</g:mpn>`);
  // These are selectable sizing services on a single piece, not independently stocked variants.
  if (isRingCategory(p.category)) {
    fields.push(detail('Sizing', 'Indian ring sizes', RING_SIZES.join(', ')));
  }
  return fields.join('\n');
}

export function shoppingFeed(products: ShoppingProduct[], settings: (SeasonalSaleSettings & ShippingPromotionSettings) | null) {
  const seen = new Set<string>();
  const items: string[] = [];
  for (const p of products) {
    const images = listingImages(p).filter(url => url.startsWith('https://cdn.sanity.io/'));
    if (!images.length || !p.name?.trim() || !Number.isFinite(p.price) || p.price < 1000 ||
        p.inStock === false || (p.stockQuantity ?? 1) <= 0) continue;
    const url = SITE_URL + '/products/' + getProductCanonicalSlug(p);
    if (seen.has(url)) continue;
    seen.add(url);
    const { discountedSubtotal: price } = calculateSaleTotals(p.price, settings);
    const shipping = SHOPPING_COUNTRIES.map(country =>
      `<g:shipping><g:country>${country}</g:country><g:price>${getShipping(price, country, settings).toFixed(2)} INR</g:price>` +
      (country === 'NZ' ? nzDelivery : '') + '</g:shipping>'
    ).join('\n');
    items.push(`<item>
      <g:id>${xml(p._id)}</g:id>
      <g:title>${xml(productListingTitle(p).slice(0, 150))}</g:title>
      <g:description>${xml(productListingDescription(p).slice(0, 5000))}</g:description>
      <g:link>${xml(url)}</g:link>
      <g:image_link>${xml(images[0])}</g:image_link>
      ${images.slice(1, 11).map(image => '<g:additional_image_link>' + xml(image) + '</g:additional_image_link>').join('')}
      <g:availability>in_stock</g:availability>
      <g:price>${price.toFixed(2)} INR</g:price>
      <g:condition>new</g:condition>
      <g:brand>Surya Jewellers</g:brand>
      <g:material>925 sterling silver</g:material>
      ${attributes(p)}
      ${shipping}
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
