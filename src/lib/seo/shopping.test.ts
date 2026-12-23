import { describe, expect, it } from 'vitest';
import { shoppingFeed } from './shopping';

const photo = 'https://cdn.sanity.io/images/example.jpg';
const ring = { _id: 'r1', name: 'Ruby & Emerald Ring', slug: 'ruby-ring', price: 2000, images: [photo] };

describe('Google Shopping feed', () => {
  it('uses the reviewed close-up, preserves the gallery and falls back after removal', () => {
    const close = photo + '?detail=1';
    const product = { ...ring, shoppingPhotoUrl: close, images: [photo, close, photo] };
    const xml = shoppingFeed([product], null);
    expect(xml).toContain('<g:image_link>' + close + '</g:image_link>');
    expect(xml).toContain('<g:additional_image_link>' + photo + '</g:additional_image_link>');
    expect(shoppingFeed([{ ...product, images: [photo] }], null)).not.toContain(close);
  });

  it('exports visible colours, outline and design without claiming a stone cut or duplicating stock', () => {
    const xml = shoppingFeed([{ ...ring, category: 'Rings', productColour: 'Pink / Green / Silver',
      centreShape: 'Oval', designStyle: 'Halo' }], null);
    expect(xml).toContain('Ruby &amp; Emerald Halo Ring with Oval Centre in 925 Sterling Silver');
    expect(xml).toContain('<g:color>Pink/Green/Silver</g:color>');
    expect(xml).toContain('Centre stone shape');
    expect(xml).toContain('Silhouette');
    expect(xml).toContain('Indian ring sizes 5 to 20');
    expect(xml).not.toMatch(/\bcut\b|<g:item_group_id>/i);
  });

  it('uses recorded stones, metal and weight without inferring shade or inventing variants', () => {
    const xml = shoppingFeed([{ ...ring, name: 'Ruby Emerald Ring', category: 'Rings',
      mainStoneType: 'Ruby', secondaryStoneType: 'Emerald', grossWeight: 5, diamondWeight: 0.1 }], null);
    expect(xml).toContain('Ruby &amp; Emerald Ring in 925 Sterling Silver');
    expect(xml).toContain('combines ruby, emerald and diamond');
    expect(xml).toContain('Jewellery &gt; Rings &gt; Ruby Rings');
    expect(xml).toContain('<g:product_weight>5 g</g:product_weight>');
    expect(xml).not.toMatch(/<g:(?:color|size|item_group_id)>/);
    expect(xml.match(/<item>/g)).toHaveLength(1);
  });

  it('distinguishes sets and multiple named colours from inferred gemstone shades', () => {
    const xml = shoppingFeed([{ ...ring, name: 'Blue Sapphire Necklace & Earring', category: 'Necklaces',
      mainStoneType: 'Blue sapphire', secondaryStoneType: 'White opal' }], null);
    expect(xml).toContain('Necklace &amp; Earrings Set');
    expect(xml).toContain('<g:google_product_category>6463</g:google_product_category>');
    expect(xml).toContain('<g:color>Blue/White</g:color>');
    expect(xml).toContain('Jewellery &gt; Jewellery Sets &gt; Blue Sapphire Jewellery Sets');
  });

  it('preserves verified colour and omits carats that conflict with the silver and gross weights', () => {
    const xml = shoppingFeed([{ ...ring, name: 'Emerald Stud', category: 'Studs', mainStoneType: 'Emerald',
      stoneColour: 'Light Green / Silver', grossWeight: 2, silverWeight: 1.9, diamondWeight: 1, csWeight: 1 }], null);
    expect(xml).toContain('Light Green/Silver');
    expect(xml).toContain('Jewellery &gt; Earrings &gt; Emerald Stud Earrings');
    expect(xml).not.toMatch(/1 ct|Diamond/);
  });

  it('exports a canonical URL once, escaping XML and deduplicating images', () => {
    const xml = shoppingFeed([{ ...ring, images: [null, photo, photo, photo + '?a=1&b=2'] }, ring], null);
    expect(xml.match(/<item>/g)).toHaveLength(1);
    expect(xml).toContain('Ruby &amp; Emerald Ring');
    expect(xml).toContain('https://www.suryajewellers.com/products/ruby-ring</g:link>');
    expect(xml).toContain('?a=1&amp;b=2');
    expect(xml.match(/<g:additional_image_link>/g)).toHaveLength(1);
    expect(xml).not.toContain('gtin');
  });

  it('uses the storefront sale price and checkout shipping threshold', () => {
    expect(shoppingFeed([ring], null)).toContain('<g:price>0.00 INR</g:price></g:shipping>');
    const xml = shoppingFeed([ring], { saleEnabled: true, saleDiscountPercent: 10 });
    expect(xml).toContain('<g:price>1800.00 INR</g:price>');
    expect(xml).toContain('<g:price>150.00 INR</g:price></g:shipping>');
  });

  it('rejects empty feeds instead of replacing a good feed with unavailable items', () => {
    expect(() => shoppingFeed([{ ...ring, price: 19 }, { ...ring, price: 50 }, { ...ring, images: [] },
      { ...ring, inStock: false }, { ...ring, stockQuantity: 0 }], null)).toThrow(/No eligible/);
  });

  it('distinguishes pieces without changing IDs, prices or creating duplicate stock', () => {
    const item = { ...ring, category: 'Rings', grossWeight: 5.4, sku: 'RNG1', diamondWeight: 0.2 };
    const xml = shoppingFeed([item, { ...item, sku: 'RNG2', slug: 'second', _id: 'r2' }], null);
    expect(xml.match(/<item>/g)).toHaveLength(2);
    expect(xml).toContain('925 Sterling Silver - 5.4 g - RNG1</g:title>');
    expect(xml).toContain('5.4 g - RNG2</g:title>');
    expect(xml).toContain('<g:id>r1</g:id>');
    expect(xml).toContain('Indian ring sizes 5 to 20');
    expect(xml).toContain('Diamond Weight: 0.2 ct');
    expect(xml).toContain('<g:google_product_category>200</g:google_product_category>');
    expect(xml).not.toContain('<g:color>');
    expect(xml).not.toContain('<g:mpn>');
  });

  it('only exports verified identifiers and specific colours', () => {
    const item = { ...ring, category: 'Studs', name: 'Blue Sapphire Stud', mainStoneType: 'Blue sapphire' };
    const xml = shoppingFeed([{ ...item, gtin: '4006381333931', manufacturerPartNumber: 'A&B' }], null);
    expect(xml).toContain('Blue Sapphire Stud Earrings in 925 Sterling Silver');
    expect(xml).toContain('<g:color>Blue</g:color>');
    expect(xml).toContain('<g:google_product_category>194</g:google_product_category>');
    expect(xml).toContain('<g:gtin>4006381333931</g:gtin>');
    expect(xml).toContain('<g:mpn>A&amp;B</g:mpn>');
    expect(xml).not.toContain('ring sizes');
    expect(shoppingFeed([{ ...item, gtin: '4006381333932' }], null)).not.toContain('<g:gtin>');
    expect(shoppingFeed([{ ...item, grossWeight: 2, csWeight: 40 }], null)).not.toContain('40 ct');
  });

  it('uses checkout shipping in INR per destination including promotions', () => {
    const xml = shoppingFeed([ring], null);
    for (const country of ['US', 'CA', 'IT', 'AU', 'AE', 'NZ']) {
      expect(xml).toContain(`<g:country>${country}</g:country><g:price>2500.00 INR</g:price>`);
    }
    expect(xml).not.toContain('<g:country>GB');
    const promo = shoppingFeed([ring], { shippingPromotionEnabled: true, shippingPromotionStartDate: '2020-01-01',
      shippingPromotionEndDate: '2099-01-01', shippingPromotionMinOrder: 1500 });
    expect(promo.match(/<g:price>0.00 INR/g)).toHaveLength(7);
  });

  it('includes one NZ shipping rate and 10-14 business day estimate on every offer', () => {
    const xml = shoppingFeed([ring, { ...ring, _id: 'p2', slug: 'pendant', price: 28999 }], null);
    const items = xml.split('<item>').slice(1);
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item.match(/<g:country>NZ<\/g:country>/g)).toHaveLength(1);
      expect(item).toContain('<g:shipping><g:country>NZ</g:country><g:price>2500.00 INR</g:price>' +
        '<g:min_handling_time>1</g:min_handling_time><g:max_handling_time>2</g:max_handling_time>' +
        '<g:min_transit_time>9</g:min_transit_time><g:max_transit_time>12</g:max_transit_time></g:shipping>');
    }
  });
});
