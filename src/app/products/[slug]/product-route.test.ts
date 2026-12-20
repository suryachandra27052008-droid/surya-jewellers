import { beforeEach, describe, expect, it, vi } from 'vitest';

const { fetchProducts } = vi.hoisted(() => ({ fetchProducts: vi.fn() }));
vi.mock('@/lib/sanity/client', () => ({ writeClient: { fetch: fetchProducts } }));
vi.mock('./ProductDetailClient', () => ({ default: () => null }));
vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('NEXT_HTTP_ERROR_FALLBACK;404'); } }));

import ProductPage, { generateMetadata } from './page';

describe('product route missing-page handling', () => {
  beforeEach(() => { fetchProducts.mockReset(); });

  it('uses the same product data for canonical, social and search previews', async () => {
    const image = 'https://cdn.sanity.io/ring.jpg';
    fetchProducts.mockResolvedValueOnce([{
      name: 'Amethyst Ring', slug: 'amethyst-ring-rng12508', sku: 'RNG12508', price: 8999,
      mainStoneType: 'Amethyst', grossWeight: 6.8, silverWeight: 4.86, images: [image],
    }]);
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'RNG12508' }) });
    expect(meta.alternates?.canonical).toBe('https://www.suryajewellers.com/products/amethyst-ring-rng12508');
    expect(meta.description).toContain('6.8 g in total, including 4.86 g of silver');
    expect(meta.description).not.toContain('hallmarked');
    expect(meta.twitter?.images).toEqual([image]);
    expect(meta.openGraph?.description).toBe(meta.description);
  });

  it('keeps a short merchant description and does not substitute the logo as a product photo', async () => {
    fetchProducts.mockResolvedValueOnce([{ name: 'Ring', slug: 'ring', price: 8999, description: 'A slim silver band.' }]);
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'ring' }) });
    expect(meta.description).toBe('A slim silver band.');
    expect(meta.twitter?.images).toEqual([]);
  });

  it('omits the entire attribution when it would be truncated', async () => {
    fetchProducts.mockResolvedValueOnce([{
      name: 'Coral Emerald Ring', slug: 'ring', price: 12999, sku: 'RNG18210',
      mainStoneType: 'Coral', secondaryStoneType: 'Emerald', grossWeight: 6.9, silverWeight: 5.27,
    }]);
    const meta = await generateMetadata({ params: Promise.resolve({ slug: 'ring' }) });
    expect(meta.description).toMatch(/5\.27 g of silver\.$/);
  });

  it('does not turn unclassified carats into diamond weight on legacy products', async () => {
    fetchProducts.mockResolvedValueOnce([{
      _id: 'ring', name: 'Emerald Ring', slug: 'ring', price: 12999, mainStoneType: 'Emerald',
      csWeight: 1.66, totalCaratWeight: 0.35,
    }]).mockResolvedValueOnce(null);
    const result = await ProductPage({ params: Promise.resolve({ slug: 'ring' }) });
    const detail = result.props.children.find((child: { props: { product?: unknown } }) => child.props.product);
    expect(detail.props.product).toMatchObject({ csWeight: 1.66, diamondWeight: 0, price: 12999 });
  });

  it('uses a real not-found response for missing product metadata', async () => {
    fetchProducts.mockResolvedValue([]);
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'missing' }) }))
      .rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });

  it('uses the same not-found result for the page', async () => {
    fetchProducts.mockResolvedValue([]);
    await expect(ProductPage({ params: Promise.resolve({ slug: 'missing' }) }))
      .rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });

  it('keeps merchant-review prices unavailable without changing source data', async () => {
    const product = { _id: 'review', name: 'Earrings', slug: 'review', sku: '20', price: 19 };
    fetchProducts.mockResolvedValue([product]);
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'review' }) }))
      .rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(product.price).toBe(19);
  });

  it('does not turn CMS outages into missing-product responses', async () => {
    fetchProducts.mockRejectedValue(new Error('CMS unavailable'));
    await expect(generateMetadata({ params: Promise.resolve({ slug: 'existing' }) }))
      .rejects.toThrow('CMS unavailable');
  });
});
