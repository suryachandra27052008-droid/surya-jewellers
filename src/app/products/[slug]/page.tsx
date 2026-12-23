import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { calculateSaleTotals } from '@/lib/sale';
import { isRingCategory, RING_SIZES } from '@/lib/ring-size';
import { collections } from '@/lib/seo/collections';
import { writeClient } from '@/lib/sanity/client';
import ProductDetailClient, { type ProductData, type RelatedProduct } from './ProductDetailClient';
import {
  correctSpelling,
  getProductCanonicalSlug,
  getProductDisplayName,
  getProductMetaDescription,
  getProductSeoTitle,
  getProductImageAlt,
  listingFacts,
  listingImages,
  productHeading,
  productOverview,
  productType,
  productListingTitle,
  productListingDescription,
  SITE_URL,
} from '@/lib/seo/product';

const PRODUCT_QUERY = `
  *[_type == "product"] {
    _id,
    name,
    "slug": slug.current,
    sku,
    price,
    "category": category->name,
    silverWeight,
    grossWeight,
    mainStoneType,
    stoneColour,
    productColour,
    designStyle,
    centreShape,
    shoppingPhotoUrl,
    diamondWeight,
    diamondColorClarity,
    secondaryStoneType,
    csWeight,
    barcode,
    "images": images[].asset->url,
    description,
    inStock,
    stockQuantity
  }
`;

type ProductDoc = {
  _id: string;
  name?: string;
  slug?: string;
  sku?: string;
  price?: number;
  category?: string;
  silverWeight?: number;
  grossWeight?: number;
  mainStoneType?: string;
  stoneColour?: string;
  productColour?: string;
  designStyle?: string;
  centreShape?: string;
  shoppingPhotoUrl?: string;
  diamondWeight?: number;
  diamondColorClarity?: string;
  secondaryStoneType?: string;
  csWeight?: number;
  barcode?: string;
  images?: string[];
  description?: string;
  inStock?: boolean;
  stockQuantity?: number;
};

const getProducts = cache(async (): Promise<ProductDoc[]> => {
  // Provider failures must remain server errors, not cached missing-product responses.
  return writeClient.fetch<ProductDoc[]>(PRODUCT_QUERY, {}, { cache: 'no-store' });
});

function findProduct(products: ProductDoc[], slug: string): ProductDoc | undefined {
  const slugLower = slug.toLowerCase();
  return products.find((product) => getProductCanonicalSlug(product) === slug)
    ?? products.find((product) => product.slug === slug)
    ?? products.find((product) => (product.sku || '').toLowerCase() === slugLower)
    ?? products.find((product) =>
      (product.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') === slug
    );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = findProduct(await getProducts(), slug);
  if (!product || !Number.isFinite(product.price) || Number(product.price) < 1000) {
    notFound();
  }
  const canonicalSlug = getProductCanonicalSlug(product);
  const title = getProductSeoTitle(product);
  const description = getProductMetaDescription(product);
  const image = listingImages(product)[0];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${SITE_URL}/products/${canonicalSlug}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/products/${canonicalSlug}`,
      type: 'website',
      images: image ? [{ url: image, alt: getProductImageAlt(product) }] : undefined,
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title, description, images: image ? [image] : [],
    },
  };
}

// Always fetch fresh product data so image updates from bulk upload are instant.
export const dynamic = 'force-dynamic';
export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const products = await writeClient.fetch<{ _id: string; name?: string; slug?: string; mainStoneType?: string; category?: string; sku?: string }[]>(
      `*[_type == "product" && price >= 1000]{ _id, name, "slug": slug.current, mainStoneType, "category": category->name, sku }`,
      {},
      { next: { revalidate: 3600 } }
    );
    // Generate canonical SEO slugs plus legacy raw slugs/SKUs as valid paths.
    const params: { slug: string }[] = [];
    for (const p of products) {
      params.push({ slug: getProductCanonicalSlug(p) });
      if (p.slug) params.push({ slug: p.slug });
      if (p.sku) params.push({ slug: p.sku });
    }
    return params;
  } catch {
    return [];
  }
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const [products, saleSettings] = await Promise.all([
    getProducts(),
    writeClient.fetch('*[_type == "siteSettings" && _id == "siteSettings"][0]{saleEnabled,saleName,saleDiscountPercent,saleStartDate,saleEndDate}', {}, { cache: 'no-store' }),
  ]);
  const raw = findProduct(products, slug);

  if (!raw || !Number.isFinite(raw.price) || Number(raw.price) < 1000) {
    notFound();
  }

  const facts = listingFacts(raw);
  const collection = collections.find(c => c.stone && c.stone === facts.main);
  const product: ProductData = {
    _id: raw._id,
    name: getProductDisplayName(raw),
    slug: getProductCanonicalSlug(raw),
    sku: raw.sku || '',
    price: raw.price || 0,
    category: raw.category || 'Rings',
    silverWeight: raw.silverWeight || 0,
    grossWeight: raw.grossWeight || 0,
    mainStoneType: facts.main || 'None',
    heading: productHeading(raw),
    colour: facts.colour,
    style: facts.style,
    centreShape: facts.shape,
    collection: collection && { slug: collection.slug, title: collection.title },
    diamondColorClarity: raw.diamondColorClarity || '',
    description: productOverview(raw),
    inStock: raw.inStock ?? true,
    stockQuantity: raw.stockQuantity ?? 1,
    images: listingImages(raw),
    secondaryStoneType: facts.secondary.join(', '),
    csWeight: facts.coloured || 0,
    diamondWeight: facts.diamond || 0,
    barcode: raw.barcode || '',
  };

  const offerPrice = calculateSaleTotals(product.price, saleSettings).discountedSubtotal;
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${SITE_URL}/products/${product.slug}#product`,
    url: `${SITE_URL}/products/${product.slug}`,
    name: productListingTitle(raw),
    description: productListingDescription(raw),
    image: product.images.length ? product.images : undefined,
    sku: product.sku || undefined,
    brand: {
      '@type': 'Brand',
      name: 'Surya Jewellers',
    },
    material: '925 sterling silver',
    category: productType(raw) || undefined,
    color: facts.colour || undefined,
    size: isRingCategory(raw.category) ? RING_SIZES.map(size => 'India ' + size) : undefined,
    additionalProperty: [
      { name: 'Silhouette', value: facts.style },
      { name: 'Centre stone shape', value: facts.shape },
      { name: 'Main stone', value: facts.main },
      { name: 'Secondary stones', value: facts.secondary.join(', ') },
      { name: 'Diamond weight', value: facts.diamond && facts.diamond + ' ct' },
      { name: 'Coloured stone weight', value: facts.coloured && facts.coloured + ' ct' },
      { name: 'Indian ring sizes', value: isRingCategory(raw.category) ? RING_SIZES.join(', ') : undefined },
    ].filter(prop => prop.value).map(prop => ({ '@type': 'PropertyValue', ...prop })),
    weight: product.grossWeight && product.grossWeight > 0
      ? { '@type': 'QuantitativeValue', value: product.grossWeight, unitCode: 'GRM' }
      : undefined,
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/products/${product.slug}`,
      priceCurrency: 'INR',
      price: offerPrice,
      availability: product.inStock && product.stockQuantity > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'Surya Jewellers',
      },
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Collections',
        item: `${SITE_URL}/products`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: `${SITE_URL}/products/${product.slug}`,
      },
    ],
  };

  const relatedProducts: RelatedProduct[] = products
    .filter((p) => p._id !== raw._id && Number(p.price) >= 1000 && (p.category || 'Rings') === (raw.category || 'Rings'))
    .slice(0, 3)
    .map((p) => ({
      _id: p._id,
      name: correctSpelling(p.name || ''),
      slug: getProductCanonicalSlug(p),
      price: p.price || 0,
      images: p.images || [],
      mainStoneType: correctSpelling(p.mainStoneType || 'None'),
      category: p.category || 'Rings',
    }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema).replace(/</g, '\\u003c') }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c') }}
      />
      <ProductDetailClient key={product._id} product={product} relatedProducts={relatedProducts} />
    </>
  );
}
