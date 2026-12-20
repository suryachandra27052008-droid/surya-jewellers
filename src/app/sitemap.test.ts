import { describe, expect, it, vi } from 'vitest';
import sitemap from './sitemap';

const { fetchProducts } = vi.hoisted(() => ({ fetchProducts: vi.fn() }));
vi.mock('@/lib/sanity/client', () => ({ client: { fetch: fetchProducts } }));

describe('catalogue sitemap', () => {
  it('includes generated canonical URLs and unique real photos without placeholder dates', async () => {
    const image = 'https://cdn.sanity.io/ring.jpg';
    const product = { name: 'Amethyst Ring', sku: 'RNG12508', images: [image, null, image], _updatedAt: '2026-10-04T08:00:00Z' };
    fetchProducts.mockResolvedValueOnce([product, product]);
    const routes = await sitemap();
    expect(routes.filter(r => r.url.includes('/products/'))).toEqual([{
      url: 'https://www.suryajewellers.com/products/amethyst-ring-rng12508',
      lastModified: product._updatedAt, images: [image],
    }]);
    expect(routes.find(r => r.url.endsWith('/products'))?.lastModified).toBeUndefined();
  });

  it('does not publish a partial sitemap during a CMS failure', async () => {
    fetchProducts.mockRejectedValueOnce(new Error('CMS unavailable'));
    await expect(sitemap()).rejects.toThrow('CMS unavailable');
  });
});
