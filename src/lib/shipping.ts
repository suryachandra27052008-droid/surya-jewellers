import { CURRENCIES } from '@/lib/currency';
import { countryCode } from '@/lib/countries';
import { getActiveShippingPromotion, qualifiesForShippingOffer, type ShippingPromotionSettings } from './shipping-promotion';

export const STANDARD_SHIPPING_FEE = 150;
export const FREE_SHIPPING_THRESHOLD = 2000;
export const INTERNATIONAL_SHIPPING_USD = 30;
export const INTERNATIONAL_SHIPPING_FEE = INTERNATIONAL_SHIPPING_USD / CURRENCIES.USD.rate;
export const INTERNATIONAL_CUSTOMS_NOTICE = 'For international orders and exchanges, you pay any customs duties, import taxes (including VAT or GST) and clearance fees charged to you under the destination country’s rules. Unless shown at checkout, these are separate from the order total and may be collected by customs or the carrier. We remain responsible for any taxes we must collect or pay by law.';

export function normalizeShippingCountry(value: unknown): string {
  const country = typeof value === 'string' ? value.trim().slice(0, 80) : '';
  return countryCode(country) || country;
}

export function isPromoActive(): boolean {
  return false;
}

/** Returns the shipping fee in INR given the order subtotal in INR */
export function getShipping(subtotalINR: number, country: string = 'IN', settings?: ShippingPromotionSettings | null, now = new Date()): number {
  const promotion = getActiveShippingPromotion(settings, now);
  if (promotion && qualifiesForShippingOffer(subtotalINR, promotion.minimum)) return 0;
  if (normalizeShippingCountry(country) !== 'IN') return INTERNATIONAL_SHIPPING_FEE;
  return subtotalINR >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
}
