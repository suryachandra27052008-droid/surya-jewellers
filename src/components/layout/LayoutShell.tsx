'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import CartDrawer from './CartDrawer';
import ShippingBanner from '@/components/ui/ShippingBanner';
import { useCurrencyStore, formatPrice } from '@/stores/currency-store';
import { INTERNATIONAL_SHIPPING_FEE } from '@/lib/shipping';
import ShoppingAnalytics from '@/components/analytics/ShoppingAnalytics';
import { useStorefrontSettings } from '@/hooks/use-storefront-settings';
import { useCartStore } from '@/stores/cart-store';

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const currency = useCurrencyStore(state => state.currency);
  const { promotion } = useStorefrontSettings();
  const cartOpen = useCartStore(state => state.isOpen);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const isAdmin = pathname.startsWith('/admin');
  const isStudio = pathname.startsWith('/studio');
  const isAuth = pathname.startsWith('/sign-in') || pathname.startsWith('/sign-up') || pathname.startsWith('/sso-callback');

  // Admin, Studio, and Auth routes get no storefront chrome
  if (isAdmin || isStudio || isAuth) {
    return <>{children}</>;
  }

  // The footer still offers WhatsApp where a floating link would cover purchase controls.
  const showWhatsApp = !cartOpen && !['/terms', '/privacy', '/checkout', '/products', '/wishlist'].includes(pathname)
    && !pathname.startsWith('/products/');

  // Storefront pages get the full navbar + footer
  return (
    <>
      {/* Shipping banner: in normal document flow — scrolls away on mobile */}
      <ShippingBanner />

      {/* Sticky navbar — sticks to top after banner scrolls away.
          padding-top: env(safe-area-inset-top) keeps content below the device notch. */}
      <div
        className="sticky top-0 z-50 w-full bg-white"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <Navbar />
      </div>

      <main className="flex-1">{children}</main>
      <Footer />
      <ShoppingAnalytics />
      {/* Payment & Trust Marquee Banner */}
      <div className={`relative z-10 overflow-hidden md:fixed md:bottom-0 md:left-0 md:right-0 md:z-40 ${pathname.startsWith('/products/') ? 'max-md:mb-[calc(6rem+env(safe-area-inset-bottom))]' : ''}`} style={{ backgroundColor: '#1a1a1a', borderTop: '1px solid #2d2a1e' }}>
        <div className="flex whitespace-nowrap animate-marquee py-2">
          {[0, 1].map((copy) => (
            <span key={copy} className="flex items-center gap-0 text-[11px] tracking-wide" style={{ color: '#c9a84c' }}>
              {[
                '🔒 Secure Payments',
                '💳 Visa',
                '💳 Mastercard',
                '📱 UPI',
                '👛 Paytm',
                '📱 GPay',
                '📱 PhonePe',
                '🏦 NetBanking',
                '💼 Wallets',
                '🔐 SSL Secured',
                '✦ 92.5 Sterling Silver',
                '✦ Certified Gemstones',
                '✦ Free Shipping in India over ₹2,000',
                '✦ Lifetime Maintenance',
                promotion ? `Worldwide shipping free above ${formatPrice(promotion.minimum, mounted ? currency : 'INR')} after discounts; customs extra`
                  : `🌍 International Shipping ${formatPrice(INTERNATIONAL_SHIPPING_FEE, mounted ? currency : 'USD')}`,
              ].map((item, i) => (
                <span key={i} className="flex items-center">
                  <span className="px-5">{item}</span>
                  <span style={{ color: '#3d3520' }}>|</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
      <CartDrawer />
      {showWhatsApp && <a
        href="https://wa.me/919983939306"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-lg md:bottom-28"
        style={{ backgroundColor: '#25D366' }}
        aria-label="Chat on WhatsApp"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" width="28" height="28" fill="white">
          <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/>
        </svg>
      </a>}
    </>
  );
}
