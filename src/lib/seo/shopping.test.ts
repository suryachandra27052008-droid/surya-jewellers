import { describe, expect, it } from 'vitest';
import { shoppingFeed } from './shopping';

const photo = 'https://cdn.sanity.io/images/example.jpg';
const ring = { _id: 'r1', name: 'Ruby & Emerald Ring', slug: 'ruby-ring', price: 2000, images: [photo] };

describe('Google Shopping feed', () => {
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
});
