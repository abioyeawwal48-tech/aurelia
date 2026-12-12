import { ArrowRight } from 'lucide-react';
import { IMAGE_ASSETS } from '../data/seedStore';
import { BusinessSettings } from '../types/store';

interface AboutPageProps {
  settings: BusinessSettings;
  onShopNow: () => void;
  onContactUs: () => void;
}

const BRAND_PILLARS = [
  {
    number: '01.',
    title: 'Who We Are',
    copy: 'LOOKUNIK TEXTILES AND CLOTHING ENTERPRISE is a Nigerian luxury fashion house and textile curator headquartered in Lagos. Founded to elevate everyday and ceremonial dressing, we dress discerning men, women, and families with poise and originality.',
  },
  {
    number: '02.',
    title: 'What We Do',
    copy: 'We design and manufacture bespoke traditional native attire (Agbada, Senator kaftans, Iro & Buba), tailored corporate and casual wear, children’s celebration clothing, and luxury accessories—alongside supplying rare Aso-Oke, brocade, and Swiss cotton textiles.',
  },
  {
    number: '03.',
    title: 'Our Passion for Fashion & Quality',
    copy: 'Every garment starts with hand-inspected fabrics, reinforced inner linings, balanced shoulder drape, and fine metallic or silk embroidery. We reject shortcuts so every stitch holds its structure years after purchase.',
  },
  {
    number: '04.',
    title: 'Commitment to Customer Satisfaction',
    copy: 'Whether ordering a single bespoke outfit or outfitting an entire bridal party or corporate team, our stylists provide dedicated fitting guidance, transparent Naira pricing, and timely dispatch across Nigeria and internationally.',
  },
];

export function AboutPage({ settings, onShopNow, onContactUs }: AboutPageProps) {
  return (
    <div className="bg-white">
      {/* Editorial Intro */}
      <section className="bg-zinc-950 text-white py-16 lg:py-20 border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-[0.14em] text-[#D4AF37] mb-3">
                ABOUT {settings.brandName}
              </p>
              <h1
                className="font-display text-4xl sm:text-5xl font-bold text-white leading-tight mb-6"
                style={{ textWrap: 'balance' }}
              >
                Define Your Style. Express Your Uniqueness.
              </h1>
              <p className="text-base text-zinc-300 leading-relaxed max-w-xl mb-8">
                At LOOKUNIK, clothing is more than attire—it is personal architecture. We
                combine timeless African textile artistry with crisp contemporary tailoring
                so every client steps out with quiet confidence.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={onShopNow}
                className="inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold tracking-wider text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] rounded transition-colors cursor-pointer"
              >
                EXPLORE COLLECTIONS
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onContactUs}
                className="px-6 py-3 text-xs font-semibold tracking-wider text-white border border-zinc-600 hover:border-[#D4AF37] rounded transition-colors cursor-pointer"
              >
                BOOK A CONSULTATION
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-lg overflow-hidden border border-zinc-800">
              <img
                src={IMAGE_ASSETS.fabricsGold}
                alt="Handwoven black, ivory, and metallic gold Aso-Oke and Swiss voile textiles at LOOKUNIK"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4 Brand Pillars */}
      <section className="py-16 border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
            {BRAND_PILLARS.map((pillar) => (
              <div key={pillar.number} className="pt-6 border-t border-zinc-200">
                <h2 className="font-display text-2xl font-bold text-zinc-950 mb-3">
                  {pillar.number} {pillar.title}
                </h2>
                <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
                  {pillar.copy}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose LOOKUNIK */}
      <section className="py-16 bg-zinc-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="aspect-[4/3] rounded-lg overflow-hidden border border-zinc-200">
              <img
                src={IMAGE_ASSETS.womensGown}
                alt="LOOKUNIK custom silk-crepe and gold beaded gown"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-medium tracking-[0.12em] text-[#856105]">
              WHY CHOOSE LOOKUNIK
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-bold text-zinc-950"
              style={{ textWrap: 'balance' }}
            >
              Craftsmanship you can feel in every weave and seam
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="border-t border-zinc-200 pt-4">
                <dt className="font-semibold text-zinc-950 mb-1">
                  Authentic Sourcing
                </dt>
                <dd className="text-sm text-zinc-600">
                  Direct partnerships with heritage weavers and premium European mills.
                </dd>
              </div>
              <div className="border-t border-zinc-200 pt-4">
                <dt className="font-semibold text-zinc-950 mb-1">
                  Tailored &amp; Ready-to-Wear
                </dt>
                <dd className="text-sm text-zinc-600">
                  Standard sizes XS–XXL plus full custom measurement tailoring.
                </dd>
              </div>
              <div className="border-t border-zinc-200 pt-4">
                <dt className="font-semibold text-zinc-950 mb-1">
                  Direct WhatsApp Concierge
                </dt>
                <dd className="text-sm text-zinc-600">
                  Instant styling advice, fabric swatches, and order updates on WhatsApp.
                </dd>
              </div>
              <div className="border-t border-zinc-200 pt-4">
                <dt className="font-semibold text-zinc-950 mb-1">
                  Group &amp; Corporate Orders
                </dt>
                <dd className="text-sm text-zinc-600">
                  Dedicated capacity for Aso-Ebi celebrations and corporate uniforms.
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
