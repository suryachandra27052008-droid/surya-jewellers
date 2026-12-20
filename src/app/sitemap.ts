import type { MetadataRoute } from 'next';
import { client } from '@/lib/sanity/client';
import { posts } from '@/app/blog/data';
import { collections } from '@/lib/seo/collections';
import { getProductCanonicalSlug, SITE_URL } from '@/lib/seo/product';

const BASE_URL = SITE_URL;
export const revalidate = 3600;

type SitemapProduct = {
  _id: string;
  name?: string;
  slug?: string;
  mainStoneType?: string;
  category?: string;
  sku?: string;
  _updatedAt?: string;
  images?: (string | null)[];
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Let Next keep the last successful sitemap if Sanity fails during revalidation.
  const products = await client.fetch<SitemapProduct[]>(
    `*[_type == "product" && price >= 1000]{
      _id, name, "slug": slug.current, mainStoneType, "category": category->name, sku, _updatedAt,
      "images": images[].asset->url
    }`,
    {},
    { next: { revalidate: 3600, tags: ['product-catalog'] } }
  );

  const staticRoutes = [
    BASE_URL,
    `${BASE_URL}/products`,
    ...collections.map(({ slug }) => `${BASE_URL}/shop/${slug}`),
    `${BASE_URL}/about`,
    `${BASE_URL}/blog`,
    `${BASE_URL}/contact`,
    `${BASE_URL}/faqs`,
    `${BASE_URL}/wholesale`,
    `${BASE_URL}/shipping`,
    `${BASE_URL}/terms`,
    `${BASE_URL}/privacy`,
    `${BASE_URL}/jaipur-jewellery`,
    `${BASE_URL}/silver-rings-jaipur`,
    `${BASE_URL}/925-silver-rings`,
    `${BASE_URL}/emerald-silver-rings`,
    `${BASE_URL}/ruby-silver-earrings`,
    `${BASE_URL}/silver-necklaces-jaipur`,
    `${BASE_URL}/silver-bracelets-jaipur`,
    `${BASE_URL}/silver-pendants-jaipur`,
    `${BASE_URL}/wholesale-silver-jewellery-jaipur`,
  ].map(url => ({ url }));

  const productRoutes: MetadataRoute.Sitemap = products.map(product => ({
    url: `${BASE_URL}/products/${getProductCanonicalSlug(product)}`,
    lastModified: product._updatedAt || undefined,
    images: [...new Set(product.images?.filter((image): image is string => !!image))],
  }));
  const blogRoutes = posts.map(post => ({ url: `${BASE_URL}/blog/${post.slug}` }));

  const all = [...staticRoutes, ...productRoutes, ...blogRoutes];
  const seen = new Set<string>();
  return all.filter(({ url }) => {
    if (seen.has(url)) return false;
    seen.add(url);
    return true;
  });
}
