import { client } from '@/lib/sanity/client';
import { SHOPPING_FILTER, shoppingFeed, type ShoppingProduct } from '@/lib/seo/shopping';
import type { SeasonalSaleSettings } from '@/lib/sale';
import type { ShippingPromotionSettings } from '@/lib/shipping-promotion';

export const revalidate = 300;
export const dynamic = 'force-static';

export async function GET() {
  const data = await client.withConfig({ useCdn: false }).fetch<{
    products: ShoppingProduct[];
    settings: (SeasonalSaleSettings & ShippingPromotionSettings) | null;
  }>(`{
    "products": *[${SHOPPING_FILTER}] | order(_id asc) {
      _id, name, "slug": slug.current, sku, price, description, "category": category->name,
      mainStoneType, secondaryStoneType, grossWeight, silverWeight, csWeight, diamondWeight,
      stoneColour, productColour, designStyle, centreShape, shoppingPhotoUrl,
      manufacturerPartNumber, gtin, "images": images[].asset->url
    },
    "settings": *[_type == "siteSettings" && _id == "siteSettings"][0] {
      saleEnabled, saleDiscountPercent, saleStartDate, saleEndDate,
      shippingPromotionEnabled, shippingPromotionStartDate, shippingPromotionEndDate, shippingPromotionMinOrder
    }
  }`, {}, { next: { revalidate: 300, tags: ['product-catalog'] } });
  return new Response(shoppingFeed(data.products, data.settings), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'X-Robots-Tag': 'noindex' },
  });
}
