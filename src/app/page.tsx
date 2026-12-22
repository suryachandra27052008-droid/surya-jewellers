import type { Metadata } from 'next';
import Link from 'next/link';
import Hero from '@/components/home/Hero';
import FeaturedCollections from '@/components/home/FeaturedCollections';
import Testimonials from '@/components/home/Testimonials';
import TrustSection from '@/components/home/TrustSection';
import IntroAnimation from '@/components/IntroAnimation';

export const metadata: Metadata = {
  alternates: {
    canonical: 'https://www.suryajewellers.com/',
  },
};

const aggregateRatingSchema = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  '@id': 'https://www.suryajewellers.com/#business',
  name: 'Surya Jewellers',
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '5.0',
    reviewCount: '6',
    bestRating: '5',
    worstRating: '1',
  },
};

export default function HomePage() {
  return (
    <>
      <IntroAnimation />
      <Hero />
      <FeaturedCollections />
      <Testimonials />
      <TrustSection />

      {/* About Surya Jewellers — keyword-rich server-rendered text block */}
      <section className="py-20 bg-cream">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-gold-ink text-xs tracking-[0.4em] uppercase">Our Story</span>
          <h2 className="font-serif text-3xl sm:text-4xl mt-4 text-charcoal mb-6">
            About Surya Jewellers
          </h2>
          <div className="h-[1px] w-24 bg-gradient-to-r from-transparent via-gold to-transparent mx-auto mb-8" />
          <div className="text-charcoal-muted text-sm sm:text-base leading-relaxed space-y-4 text-left sm:text-center">
            <p>
              Founded in 2003 by Sanjay Chandra and Pooja Chandra, Surya Jewellers is a family-owned
              jewellery manufacturer based in Jaipur, Rajasthan — the gemstone capital of the world.
              For over two decades we have specialised in handcrafted <strong>92.5 sterling silver jewellery</strong>{' '}
              set with certified natural gemstones including diamonds, rubies, emeralds, sapphires,
              opals, moonstones, tanzanite, and more.
            </p>
            <p>
              Every piece that leaves our Jaipur workshop is crafted by skilled artisans who carry
              forward generations of traditional silversmithing technique. We source only natural,
              ethically obtained gemstones and pair them with hallmarked 925 silver to create rings,
              necklaces, earrings, bracelets, pendants, and studs that stand the test of time.
            </p>
            <p>
              Each creation from Surya Jewellers is accompanied by a <strong>Certificate of Authenticity</strong>{' '}
              that details the silver purity, gemstone type, and carat weight — giving you complete
              confidence in what you wear. Our transparent approach to craftsmanship and materials has
              earned us a loyal customer base spanning India, the United States, the United Kingdom,
              Australia, and the Middle East.
            </p>
            <p>
              Whether you are looking for a diamond solitaire ring, a ruby pendant in sterling silver,
              a natural emerald necklace, or a sapphire bracelet, our collections offer something for
              every occasion. We also cater to wholesale buyers and international exporters, providing
              bulk 92.5 sterling silver jewellery at competitive manufacturer prices from Jaipur.
            </p>
            <p>
              Visit our showroom at B-169 Anandpuri, Moti Doongri Rd, Jaipur, Monday to Saturday
              between 10 AM and 8 PM, or shop online with worldwide shipping and exchanges for eligible items.
              Surya Jewellers — fine silver jewellery, crafted with heart, certified with integrity.
            </p>
          </div>
        </div>
      </section>

      <section className="py-12 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="text-gold-ink text-xs tracking-[0.4em] uppercase">Help & Information</span>
          <h2 className="font-serif text-2xl sm:text-3xl mt-3 text-charcoal">
            Have Questions Before You Order?
          </h2>
          <p className="text-charcoal-muted text-sm mt-3 mb-6">
            Find answers about silver purity, certificates, shipping, exchanges, wholesale and showroom visits.
          </p>
          <Link href="/faqs" className="inline-flex items-center justify-center btn-gold min-h-[44px] px-6 rounded">
            View FAQs
          </Link>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aggregateRatingSchema) }}
      />
    </>
  );
}
