import { productDetails } from '@/lib/product-details';
import { isRingCategory, RING_SIZES } from '@/lib/ring-size';

export type ProductSeoInput = {
  _id?: string;
  name?: string;
  slug?: string | { current?: string };
  sku?: string | number;
  mainStoneType?: string;
  secondaryStoneType?: string;
  stoneColour?: string;
  productColour?: string;
  designStyle?: string;
  centreShape?: string;
  shoppingPhotoUrl?: string;
  grossWeight?: number;
  diamondWeight?: number;
  csWeight?: number;
  silverWeight?: number;
  category?: string;
  description?: string;
};

const TYPO_PATTERNS = [
  { pattern: /\bEmrald\b/g, replacement: 'Emerald' },
  { pattern: /\bemrald\b/g, replacement: 'emerald' },
  { pattern: /\bAmethist\b/g, replacement: 'Amethyst' },
  { pattern: /\bamethist\b/g, replacement: 'amethyst' },
  { pattern: /\bShaphire\b/g, replacement: 'Sapphire' },
  { pattern: /\bshaphire\b/g, replacement: 'sapphire' },
  { pattern: /\bSaphire\b/g, replacement: 'Sapphire' },
  { pattern: /\bsaphire\b/g, replacement: 'sapphire' },
  { pattern: /\bKynite\b/g, replacement: 'Kyanite' },
  { pattern: /\bkynite\b/g, replacement: 'kyanite' },
  { pattern: /\bMalti\b/g, replacement: 'Multi' },
  { pattern: /\bmalti\b/g, replacement: 'multi' },
  { pattern: /\bCristal\b/g, replacement: 'Crystal' },
  { pattern: /\bcristal\b/g, replacement: 'crystal' },
  { pattern: /\bApppatide\b/g, replacement: 'Apatite' },
  { pattern: /\bapppatide\b/g, replacement: 'apatite' },
  { pattern: /\bKunzait\b/g, replacement: 'Kunzite' },
  { pattern: /\bkunzait\b/g, replacement: 'kunzite' },
  { pattern: /\bearringss\b/gi, replacement: 'Earrings' },
  { pattern: /\bearring\b/gi, replacement: 'Earrings' },
];

const TYPO_DETECTOR = /\b(emrald|amethist|shaphire|saphire|kynite|malti|cristal|apppatide|kunzait|earringss)\b/i;

export const SITE_URL = 'https://www.suryajewellers.com';

export function correctSpelling(text = '') {
  return TYPO_PATTERNS.reduce(
    (value, { pattern, replacement }) => value.replace(pattern, replacement),
    text
  ).replace(/\s+/g, ' ').trim();
}

export function hasSeoTypo(text = '') {
  return TYPO_DETECTOR.test(text);
}

export function slugify(text = '') {
  return correctSpelling(text)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getRawSlug(product: ProductSeoInput) {
  if (typeof product.slug === 'string') return product.slug;
  return product.slug?.current || '';
}

function getSku(product: ProductSeoInput) {
  return String(product.sku || '').trim();
}

export function getProductCanonicalSlug(product: ProductSeoInput) {
  const rawSlug = getRawSlug(product);
  if (rawSlug && !hasSeoTypo(rawSlug)) return rawSlug;

  const sku = slugify(getSku(product));
  const baseName = product.name
    ? correctSpelling(product.name)
    : correctSpelling(
        [product.mainStoneType, product.category].filter(Boolean).join(' ') || 'silver jewellery'
      );
  const baseSlug = slugify(baseName) || 'silver-jewellery';

  return [baseSlug, sku || product._id?.slice(-6)]
    .filter(Boolean)
    .join('-')
    .replace(/-+/g, '-');
}

function truncateDescription(text: string, maxLength = 158) {
  const clean = correctSpelling(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;

  const truncated = clean.slice(0, maxLength - 1);
  const lastSpace = truncated.lastIndexOf(' ');
  return `${truncated.slice(0, lastSpace > 120 ? lastSpace : maxLength - 1).replace(/[\s.,;:|!?-]+$/, '')}.`;
}

const TITLE_CASE_MINORS = new Set(['a', 'an', 'and', 'the', 'of', 'in', 'on', 'at', 'for', 'with', 'by', 'to']);

function toTitleCase(text: string): string {
  return text
    .split(' ')
    .map((word, i) => {
      if (!word) return word;
      if (i === 0 || !TITLE_CASE_MINORS.has(word.toLowerCase())) {
        return word.charAt(0).toUpperCase() + word.slice(1);
      }
      return word.toLowerCase();
    })
    .join(' ');
}

export function getProductDisplayName(product: ProductSeoInput) {
  // Keep display corrections separate from legacy canonical slug generation.
  const cleanName = correctSpelling(product.name || '').replace(/\bbrooche\b/gi, 'Brooch');
  if (cleanName) return toTitleCase(cleanName);

  return toTitleCase(
    correctSpelling(
      [product.mainStoneType, product.category || 'Jewellery'].filter(Boolean).join(' ')
    )
  );
}

function stoneLabel(value?: string) {
  const name = correctSpelling(value || '').replace(/\brosequartz\b/gi, 'Rose Quartz')
    .replace(/\bmorganite stone\b/gi, 'Morganite');
  return /^(?:none|n\/a|-|unknown)$/i.test(name) || /\d/.test(name) ? '' : toTitleCase(name);
}

// A photo selected for Shopping must still belong to this product's current gallery.
export function listingImages(product: ProductSeoInput & { images?: (string | null)[] }) {
  const gallery = [...new Set(product.images?.filter((url): url is string => !!url))];
  const preferred = product.shoppingPhotoUrl;
  return preferred && gallery.includes(preferred)
    ? [preferred, ...gallery.filter(url => url !== preferred)] : gallery;
}

export function listingFacts(product: ProductSeoInput) {
  const main = stoneLabel(product.mainStoneType);
  const secondary = [...new Set((product.secondaryStoneType || '').split(',').map(stoneLabel))]
    .filter(stone => stone && stone.toLowerCase() !== main.toLowerCase());
  const name = getProductDisplayName(product).replace(/\bStuds?$/i, 'Stud Earrings')
    .replace(/\bMorganite Stone\b/gi, 'Morganite');
  // Use explicit colour words only. A gemstone species alone does not establish its shade.
  const namedColours = [main, ...secondary, name].flatMap(value =>
    value.match(/\b(?:black|white|blue|pink|yellow|green|red|purple|orange|brown|grey)\b/gi) || []);
  const recorded = product.productColour?.trim() || product.stoneColour?.trim();
  const colours = recorded
    ? recorded.split('/').map(c => c.trim()).filter(Boolean)
    : [...new Set(namedColours.map(c => toTitleCase(c.toLowerCase())))];
  const colour = colours.slice(0, 3).join('/');
  const gross = Number(product.grossWeight);
  const silver = Number(product.silverWeight) || 0;
  const diamond = Number(product.diamondWeight) || 0;
  const coloured = Number(product.csWeight) || 0;
  // One carat is 0.2 g. Allow for catalogue rounding, not impossible stone totals.
  const validWeight = Number.isFinite(gross) && gross > 0;
  const stoneGrams = (Math.max(diamond, 0) + Math.max(coloured, 0)) / 5;
  const plausible = !validWeight || Math.max(silver, 0) + stoneGrams <= gross + 0.05;
  return {
    name, main, secondary, colour: colour.length <= 100 ? colour : '',
    style: product.designStyle?.trim() || '',
    shape: product.centreShape?.trim() || '',
    gross: validWeight ? gross : undefined,
    diamond: plausible && diamond > 0 && Number.isFinite(diamond) ? diamond : undefined,
    coloured: plausible && coloured > 0 && coloured <= 500 && (main || secondary.length) ? coloured : undefined,
    set: /\bnecklace\s*(?:&|and)\s*earrings?\b/i.test(name),
  };
}

export function productType(product: ProductSeoInput) {
  const { main, diamond, set } = listingFacts(product);
  const category = set ? 'Jewellery Sets' : product.category?.trim();
  if (!category) return '';
  const kind = category === 'Studs' ? 'Stud Earrings' : category;
  const stone = main || (diamond || /\bdiamond\b/i.test(product.name || '') ? 'Diamond' : 'Sterling Silver');
  return ['Jewellery', category === 'Studs' ? 'Earrings' : category, stone + ' ' + kind].join(' > ');
}

export function productHeading(product: ProductSeoInput) {
  const { name, main, secondary, diamond, set, style, shape } = listingFacts(product);
  let heading = set && !/\bset\b/i.test(name) ? name + ' Set' : name;
  if (main && !heading.toLowerCase().includes(main.toLowerCase())) heading = main + ' ' + heading;
  if (main && secondary[0] && heading.startsWith(main + ' ' + secondary[0] + ' ')) {
    heading = main + ' & ' + heading.slice(main.length + 1);
  } else if (diamond && !/\bdiamonds?\b|&/i.test(heading)) {
    heading = heading.replace(/\b((?:Silver )?(?:Stud Earrings|Earrings|Ring|Pendant|Bracelet|Brooch|Necklace(?: & Earrings Set)?))$/i,
      (suffix, kind, offset) => (offset ? '& Diamond ' : 'Diamond ') + kind);
  }
  heading = heading.replace(/^Diamond Silver /i, 'Diamond ')
    .replace(/^(.+?) (Black|Blue) Diamond /i, '$1 & $2 Diamond ');
  const kind = /\b(Stud Earrings|Earrings|Ring|Pendant|Bracelet|Brooch|Necklace(?: & Earrings Set)?)$/i;
  if (style && !heading.toLowerCase().includes(style.toLowerCase())) {
    heading = heading.replace(kind, match => style + ' ' + match);
  }
  heading = heading.replace(/\bBand Ring$/i, 'Band');
  if (shape && !heading.toLowerCase().includes(shape.toLowerCase()) && !/\b(?:round|square) halo/i.test(style)) {
    // Describe the centre without assigning its outline to the wrong gem in a mixed design.
    heading += ' with ' + (shape === 'Pear' ? 'Pear-Shaped' : shape) + ' Centre';
  }
  return /\bsilver\b/i.test(heading)
    ? heading.replace(/\b(?:(?:925|92\.5%?) )?(?:sterling )?silver\b/i, '925 Sterling Silver')
    : heading + ' in 925 Sterling Silver';
}

export function productListingTitle(product: ProductSeoInput) {
  const { gross } = listingFacts(product);
  const weight = gross ? gross + ' g' : '';
  const suffix = [weight, getSku(product)].filter(Boolean).join(' - ');
  const heading = productHeading(product);
  return [heading.slice(0, Math.max(70, 147 - suffix.length)).trim(), suffix].filter(Boolean).join(' - ').slice(0, 150);
}

function baseOverview(product: ProductSeoInput) {
  if (product.description?.trim()) return correctSpelling(product.description);
  const { name, main, secondary, diamond, set, gross } = listingFacts(product);
  const stones = [main, ...secondary].filter(Boolean);
  if (diamond && !stones.some(s => /\bdiamond\b/i.test(s))) {
    stones.push(name.match(/\b(?:(?:Blue|Black) )?Diamond\b/i)?.[0] || 'Diamond');
  }
  const design = set ? 'jewellery set' : name.match(/\b(stud earrings|earrings|ring|brooch|pendant|bracelet|necklace)$/i)?.[1].toLowerCase();
  if (!design || !stones.length) return productDetails({ ...product, name }).description;
  const plural = design.endsWith('earrings');
  const gems = new Intl.ListFormat('en-GB').format(stones).toLowerCase();
  const piece = (plural ? 'These' : 'This') + ' 925 sterling silver ' + design;
  const setting = stones.length > 1 ? (plural ? ' combine ' : ' combines ') : (plural ? ' are set with ' : ' is set with ');
  const copy = [piece + setting + gems + '.'];
  if (set) copy.push('It includes a necklace and earrings.');
  const silver = Number(product.silverWeight);
  if (gross) {
    const metal = silver > 0 && silver <= gross ? ', including ' + silver + ' g of silver' : '';
    copy.push((plural ? 'They weigh ' : 'It weighs ') + gross + ' g in total' + metal + '.');
  } else if (silver > 0) {
    copy.push('The silver weighs ' + silver + ' g.');
  }
  return copy.join(' ');
}

export function productOverview(product: ProductSeoInput) {
  const { style, shape, colour } = listingFacts(product);
  const parts = [baseOverview(product)];
  if (style || shape) {
    const design = style ? style.toLowerCase() + ' design' : 'design';
    const centre = shape === 'Pear' ? 'pear-shaped' : shape.toLowerCase();
    const palette = new Intl.ListFormat('en-GB').format(colour.toLowerCase().split('/'));
    if (centre) parts.push('The ' + design + ' features ' + (/^[aeiou]/.test(centre) ? 'an ' : 'a ') + centre + ' centre stone.');
    else if (palette) parts.push('The ' + design + ' features ' + palette + ' tones.');
  }
  return parts.join(' ');
}

export function productListingDescription(product: ProductSeoInput) {
  const { diamond, coloured, colour } = listingFacts(product);
  const parts = [productOverview(product)];
  if (product.designStyle) parts.push('Silhouette: ' + product.designStyle + '.');
  if (colour) parts.push('Color: ' + colour + '.');
  if (diamond) parts.push('Diamond Weight: ' + diamond + ' ct.');
  if (coloured) parts.push('Coloured Stone Weight: ' + coloured + ' ct.');
  if (isRingCategory(product.category)) {
    parts.push('Size: Indian ring sizes ' + RING_SIZES[0] + ' to ' + RING_SIZES.at(-1) + '. Select your size on the product page.');
  }
  if (getSku(product)) parts.push('Design reference: ' + getSku(product) + '.');
  return parts.join(' ');
}

export function getProductSeoTitle(product: ProductSeoInput) {
  return [productHeading(product), getSku(product), 'Surya Jewellers'].filter(Boolean).join(' | ');
}

export function getProductMetaDescription(product: ProductSeoInput) {
  if (product.description?.trim()) {
    return truncateDescription(product.description);
  }

  const sku = getSku(product);
  const description = productOverview(product);
  const full = `${description} Surya Jewellers, Jaipur${sku ? ' | ' + sku : ''}.`;
  if (full.length <= 140) return full;
  if (description.length <= 158) return description;
  const end = description.slice(0, 159).lastIndexOf('. ');
  return end > 0 ? description.slice(0, end + 1) : truncateDescription(description);
}

export function getProductImageAlt(product: ProductSeoInput) {
  return productHeading(product) + ' by Surya Jewellers';
}
