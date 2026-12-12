import { ArrowRight } from 'lucide-react';
import { BusinessSettings, Product, ProductCategory } from '../types/store';
import { EnquiryForm } from './EnquiryForm';
import { HeroBanner } from './HeroBanner';
import { PageRoute } from './Navbar';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  products: Product[];
  settings: BusinessSettings;
  onNavigate: (page: PageRoute) => void;
  onSelectCategory: (category: ProductCategory) => void;
  onOrderNow: (product: Product) => void;
}

export function HomePage({
  products,
  settings,
  onNavigate,
  onSelectCategory,
  onOrderNow,
}: HomePageProps) {
  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);
  const displayProducts =
    featuredProducts.length > 0 ? featuredProducts : products.slice(0, 6);

  return (
    <div>
      <HeroBanner
        settings={settings}
        onShopNow={() => onNavigate('collections')}
        onContactUs={() => onNavigate('contact')}
      />

      {/* Featured & Popular Collections */}
      <section className="py-16 bg-white border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium tracking-[0.12em] text-[#856105] mb-2">
                CURATED COLLECTIONS
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-bold text-zinc-950"
                style={{ textWrap: 'balance' }}
              >
                Featured &amp; Popular Designs
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('collections')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-950 hover:text-[#856105] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View All Collections
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {displayProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOrderNow={onOrderNow}
              />
            ))}
          </div>

          {/* 7 Category Directory Strip */}
          <div className="mt-14 pt-10 border-t border-zinc-200">
            <p className="text-xs font-medium tracking-[0.12em] text-zinc-500 mb-4">
              EXPLORE BY DEPARTMENT
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {Object.values(ProductCategory).map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onSelectCategory(category)}
                  className="p-3.5 text-left border border-zinc-200 hover:border-[#9A7209] hover:bg-zinc-50 rounded transition-colors cursor-pointer"
                >
                  <span className="block text-xs font-semibold text-zinc-900 leading-snug">
                    {category}
                  </span>
                  <span className="block text-[11px] font-mono text-zinc-500 mt-1 tabular-nums">
                    {products.filter((p) => p.category === category).length} items
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Craftsmanship Story & Direct Enquiry */}
      <section className="py-16 bg-zinc-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-medium tracking-[0.12em] text-[#856105]">
              THE LOOKUNIK PROMISE
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Tailored elegance rooted in heritage textiles
            </h2>
            <p className="text-base text-zinc-600 leading-relaxed">
              From hand-loomed metallic Aso-Oke and Swiss voile lace to structured executive
              blazers and bespoke Agbada ensembles, LOOKUNIK unites master Nigerian tailoring
              with international finishing standards.
            </p>
            <div className="pt-2 space-y-3 border-t border-zinc-200 text-sm">
              <div>
                <p className="font-semibold text-zinc-900">01. Bespoke Fit Guarantee</p>
                <p className="text-zinc-600">
                  Complimentary measurement consultation and pre-delivery alterations.
                </p>
              </div>
              <div>
                <p className="font-semibold text-zinc-900">02. Verified Luxury Textiles</p>
                <p className="text-zinc-600">
                  Colourfast metallic embroidery, breathable silks, and premium Italian wool.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="inline-flex items-center gap-2 pt-2 text-sm font-semibold text-[#856105] hover:text-zinc-950 transition-colors cursor-pointer"
            >
              Read Our Story
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7">
            <EnquiryForm products={products} settings={settings} />
          </div>
        </div>
      </section>
    </div>
  );
}
