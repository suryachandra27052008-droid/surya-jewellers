export const COLLECTION_PRICE_MIN = 0;
export const COLLECTION_PRICE_MAX = 800000;
export const COLLECTION_PAGE_SIZE = 24;

export type CollectionState = {
  q: string; category: string; stone: string; sort: string;
  min: number; max: number; page: number; count: number; view: 'compact' | 'comfortable' | '';
};

function boundedNumber(value: string | null, fallback: number, min: number, max: number) {
  const number = value === null || value === '' ? NaN : Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.floor(number))) : fallback;
}

export function readCollectionState(params: Pick<URLSearchParams, 'get'>): CollectionState {
  const min = boundedNumber(params.get('min'), COLLECTION_PRICE_MIN, 0, COLLECTION_PRICE_MAX - 1000);
  return {
    q: params.get('q')?.slice(0, 100) || '',
    category: params.get('category')?.slice(0, 80) || 'All',
    stone: params.get('stone')?.slice(0, 80) || 'All',
    sort: ['price-asc', 'price-desc', 'newest'].includes(params.get('sort') || '') ? params.get('sort')! : 'featured',
    min, max: boundedNumber(params.get('max'), COLLECTION_PRICE_MAX, min + 1000, COLLECTION_PRICE_MAX),
    page: boundedNumber(params.get('page'), 1, 1, 10000),
    count: boundedNumber(params.get('count'), COLLECTION_PAGE_SIZE, COLLECTION_PAGE_SIZE, 10000),
    view: params.get('view') === 'comfortable' ? 'comfortable' : params.get('view') === 'compact' ? 'compact' : '',
  };
}

export function collectionHref(state: CollectionState) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.category !== 'All') params.set('category', state.category);
  if (state.stone !== 'All') params.set('stone', state.stone);
  if (state.sort !== 'featured') params.set('sort', state.sort);
  if (state.min !== COLLECTION_PRICE_MIN) params.set('min', String(state.min));
  if (state.max !== COLLECTION_PRICE_MAX) params.set('max', String(state.max));
  if (state.page > 1) params.set('page', String(state.page));
  if (state.count !== COLLECTION_PAGE_SIZE) params.set('count', String(state.count));
  if (state.view) params.set('view', state.view);
  return `/products${params.size ? `?${params}` : ''}`;
}

export function collectionPageHref(page: number) {
  return page > 1 ? `/products?page=${page}` : '/products';
}

export function collectionWindow(state: CollectionState, total: number) {
  const start = (state.page - 1) * COLLECTION_PAGE_SIZE;
  const end = start + state.count;
  const href = (page: number) => collectionHref({ ...state, page, count: COLLECTION_PAGE_SIZE });
  return {
    start, end,
    previous: start > 0 ? href(state.page - 1) : null,
    next: end < total ? href(Math.floor(end / COLLECTION_PAGE_SIZE) + 1) : null,
  };
}

export function safeCollectionReturn(value: string | null) {
  if (!value || value.length > 1800 || !/^\/products(?:\?|$)/.test(value)) return '/products';
  const url = new URL(value, 'https://collection.invalid');
  if (url.origin !== 'https://collection.invalid' || url.pathname !== '/products') return '/products';
  return collectionHref(readCollectionState(url.searchParams));
}
