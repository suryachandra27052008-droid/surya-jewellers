import Link from 'next/link';
import Image from 'next/image';

const collections = [
  { name: 'Rings', href: '/silver-rings-jaipur', description: 'Elegant bands & statement pieces', image: '/categories/rings.webp' },
  { name: 'Necklaces', href: '/silver-necklaces-jaipur', description: 'Graceful chains & pendants', image: '/categories/necklaces.webp' },
  { name: 'Earrings', href: '/products?category=Earrings', description: 'Drops, hoops & statement pieces', image: '/categories/earrings.webp' },
  { name: 'Bracelets', href: '/silver-bracelets-jaipur', description: 'Delicate cuffs & bangles', image: '/categories/bracelets.webp' },
  { name: 'Pendants', href: '/silver-pendants-jaipur', description: 'Delicate drops & statement charms', image: '/categories/pendants.webp' },
  { name: 'Studs', href: '/products?category=Studs', description: 'Classic & gemstone ear tops', image: '/categories/studs.webp' },
];

export default function FeaturedCollections() {
  return (
    <section className="py-24 px-4 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <span className="text-gold-ink text-xs tracking-[0.4em] uppercase">Our Collections</span>
          <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl mt-4 mb-4 text-charcoal gold-underline">
            Curated for You
          </h2>
          <p className="text-charcoal-muted text-sm sm:text-base max-w-lg mx-auto mt-6">
            Explore our handpicked categories of sterling silver jewelry,
            each piece crafted with meticulous attention to detail.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {collections.map((collection) => (
            <Link key={collection.name} href={collection.href} className="group cursor-pointer">
              <div className="aspect-[4/5] relative overflow-hidden rounded-sm">
                <picture>
                  <source
                    type="image/webp"
                    sizes="(min-width: 1312px) 411px, (min-width: 1024px) calc((100vw - 80px) / 3), (min-width: 640px) calc(50vw - 28px), calc(50vw - 24px)"
                    srcSet={[240, 416, 640, 832].map(width =>
                      `${collection.image.replace('.webp', `-${width}.webp`)} ${width}w`
                    ).join(', ')}
                  />
                  <Image
                    src={collection.image}
                    alt={collection.name}
                    fill
                    unoptimized
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </picture>
                <div className="absolute inset-0 bg-black/25 transition-colors duration-300 group-hover:bg-black/10" />
                <div className="absolute inset-0 flex items-end justify-center pb-5">
                  <p
                    className="font-serif text-white text-xl sm:text-2xl tracking-[0.06em]"
                    style={{ textShadow: '0 2px 8px rgba(0,0,0,0.8)' }}
                  >
                    {collection.name}
                  </p>
                </div>
              </div>
              <div className="pt-2.5 text-center">
                <p className="text-xs text-charcoal-muted tracking-wide">{collection.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
