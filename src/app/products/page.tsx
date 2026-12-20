import type { Metadata } from 'next';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { client } from '@/lib/sanity/client';
import ProductsClient, { type InitialProduct } from './ProductsClient';
import { SITE_URL } from '@/lib/seo/product';
import { notFound } from 'next/navigation';
import { collectionPageHref, COLLECTION_PAGE_SIZE, COLLECTION_PRICE_MAX, readCollectionState } from '@/lib/collection-state';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = await searchParams;
  const state = readCollectionState({ get(key) {
    const value = query[key];
    return (Array.isArray(value) ? value[0] : value) ?? null;
  } });
  const filtered = state.q || state.stone !== 'All' || state.category !== 'All' ||
    state.min > 0 || state.max < COLLECTION_PRICE_MAX || state.sort !== 'featured';
  const page = filtered ? 1 : state.page;
  const url = SITE_URL + collectionPageHref(page);
  const title = `925 Sterling Silver Jewellery${page > 1 ? ' | Page ' + page : ' Collections'} | Surya Jewellers`;
  const description = 'Shop handcrafted 925 sterling silver jewellery from Jaipur. Browse gemstone rings, earrings, bracelets, pendants, necklaces, studs and brooches.';
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    ...(filtered && { robots: { index: false, follow: true } }),
    openGraph: { title, description, url, type: 'website', images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
  };
}

// Fetch the full product list server-side so the initial HTML includes real
// product cards and images — LCP element is discoverable from byte 1.
async function getInitialProducts(): Promise<InitialProduct[]> {
  try {
    return await client.withConfig({ useCdn: false }).fetch<InitialProduct[]>(
      `*[_type == "product" && inStock != false && price >= 1000] | order(_createdAt desc, _id asc) {
        _id, name,
        "slug": slug.current,
        sku, price,
        "category": category->name,
        silverWeight,
        mainStoneType,
        secondaryStoneType,
        "images": images[0..0][].asset->url,
        inStock,
        stockQuantity,
        _createdAt
      }`,
      {},
      { next: { revalidate: 300, tags: ['product-catalog'] } }
    );
  } catch {
    return [];
  }
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded overflow-hidden border border-[#F5F0E8] flex flex-col">
      <div className="aspect-square bg-[#F5F0E8] animate-pulse" />
      <div className="p-2 sm:p-4 flex flex-col flex-1">
        <div className="h-3 bg-[#F5F0E8] rounded animate-pulse w-4/5 mb-1" />
        <div className="h-3 bg-[#F5F0E8] rounded animate-pulse w-3/5 mb-auto" />
        <div className="h-3 bg-[#F5F0E8] rounded animate-pulse w-2/5 mt-1.5 mb-2 sm:mb-3" />
        <div className="h-[40px] bg-[#F5F0E8] rounded animate-pulse w-full" />
      </div>
    </div>
  );
}

function ProductsGridSkeleton() {
  return (
    <div className="pb-20">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-12">
        <div className="flex flex-col lg:flex-row gap-7 xl:gap-8">
          {/* Desktop sidebar placeholder — same width as real sidebar */}
          <div className="hidden lg:block lg:w-64 flex-shrink-0">
            <div className="sticky top-20 p-5 rounded min-h-[420px] bg-[#161616]/5" />
          </div>
          {/* Product grid */}
          <div className="flex-1 min-w-0">
            <div className="h-5 w-20 bg-[#F5F0E8] rounded animate-pulse mb-4" />
            <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-2.5 sm:gap-4 xl:gap-5">
              {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function ProductsPage({ searchParams }: Props) {
  await connection();
  const [initialProducts, query] = await Promise.all([getInitialProducts(), searchParams]);
  if (query.page !== undefined) {
    const total = initialProducts.filter(p => p.price <= COLLECTION_PRICE_MAX).length;
    if (typeof query.page !== 'string' || !/^[1-9]\d{0,3}$/.test(query.page) ||
        (initialProducts.length > 0 && (Number(query.page) - 1) * COLLECTION_PAGE_SIZE >= total)) {
      notFound();
    }
  }

  return (
    <>
      {/* Page title */}
      <div className="pt-5 sm:pt-6 pb-0">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-12">
          <div className="text-center mb-6">
            <span className="text-gold-ink text-xs tracking-[0.4em] uppercase">Our Catalog</span>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl mt-3 text-charcoal">
              Collections — 92.5 Sterling Silver Jewellery
            </h1>
            <p className="text-charcoal-muted text-sm mt-4 max-w-2xl mx-auto leading-relaxed">
              Discover Surya Jewellers&rsquo; complete range of handcrafted <strong>92.5 sterling silver jewellery</strong> made in
              Jaipur, India. Explore rings, earrings, necklaces, pendants, bracelets, studs and brooches by gemstone and price.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive client component — Suspense fallback reserves stable height so the
          footer never jumps when the client hydrates (CLS fix). */}
      <Suspense fallback={<ProductsGridSkeleton />}>
        <ProductsClient initialProducts={initialProducts} />
      </Suspense>
    </>
  );
}
