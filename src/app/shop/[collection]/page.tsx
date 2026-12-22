import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import CategoryLanding, { type LandingProduct } from '@/components/seo/CategoryLanding';
import { client } from '@/lib/sanity/client';
import { collections } from '@/lib/seo/collections';
import { SITE_URL } from '@/lib/seo/product';
import { SHOPPING_FILTER } from '@/lib/seo/shopping';
import { INTERNATIONAL_CUSTOMS_NOTICE, INTERNATIONAL_SHIPPING_USD } from '@/lib/shipping';
import { INTERNATIONAL_EXCHANGE } from '@/lib/exchanges';

export const revalidate = 300;
export const dynamicParams = false;
export function generateStaticParams() {
  return collections.map(({ slug }) => ({ collection: slug }));
}

type Props = { params: Promise<{ collection: string }> };

const getCollection = cache(async (slug: string) => {
  const entry = collections.find(item => item.slug === slug);
  if (!entry) notFound();
  const products = await client.withConfig({ useCdn: false }).fetch<LandingProduct[]>(
    `*[${SHOPPING_FILTER} && defined(images[0].asset->url) && (
      $stone == "" || mainStoneType match $stone || secondaryStoneType match $stone
    )] | order(_createdAt desc, _id asc)[0..11] {
      _id, name, "slug": slug.current, sku, price, mainStoneType,
      "category": category->name, "images": images[0..0][].asset->url
    }`,
    { stone: entry.stone },
    { next: { revalidate: 300, tags: ['product-catalog'] } }
  );
  return { ...entry, products, url: SITE_URL + '/shop/' + slug };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getCollection((await params).collection);
  const title = page.title + ' | Surya Jewellers';
  const images = page.products[0]?.images ?? [];
  return {
    title: { absolute: title }, description: page.intro, alternates: { canonical: page.url },
    ...(!page.products.length && { robots: { index: false, follow: true } }),
    openGraph: { title, description: page.intro, type: 'website', url: page.url, images },
    twitter: { title, description: page.intro, card: 'summary_large_image', images },
  };
}

export default async function ShoppingPage({ params }: Props) {
  const page = await getCollection((await params).collection);
  const breadcrumbSchema = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Collections', item: SITE_URL + '/products' },
      { '@type': 'ListItem', position: 3, name: page.title, item: page.url },
    ],
  };
  return (
    <CategoryLanding h1={page.title} intro={page.intro} products={page.products}
      breadcrumbSchema={breadcrumbSchema}
      allProductsLink={page.stone ? '/products?q=' + encodeURIComponent(page.stone) : '/products'}
      bodyContent={<>
        <h2 className="font-serif text-2xl text-charcoal">{page.heading}</h2>
        <p>{page.copy}</p>
        {!page.stone && <>
          <h2 className="font-serif text-2xl text-charcoal">International shipping and customs</h2>
          <p>Standard international shipping is US${INTERNATIONAL_SHIPPING_USD} per order before any qualifying shipping promotion. {INTERNATIONAL_CUSTOMS_NOTICE}</p>
          <p>{INTERNATIONAL_EXCHANGE} Check the <Link className="underline" href="/shipping">shipping and exchange policy</Link> and
            our <Link className="underline" href="/terms">terms for international purchases</Link> before ordering.</p>
        </>}
        <p><Link href="/blog/size-guide" className="underline">Size guide</Link> &middot; <Link className="underline" href="/contact">Ask about a piece</Link></p>
      </>}
    />
  );
}
