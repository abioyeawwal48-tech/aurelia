import { ArrowRight, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { IMAGE_ASSETS } from '../data/seedStore';
import { BusinessSettings } from '../types/store';

interface HeroBannerProps {
  settings: BusinessSettings;
  onShopNow: () => void;
  onContactUs: () => void;
}

export function HeroBanner({ settings, onShopNow, onContactUs }: HeroBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="bg-zinc-950 text-white border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Brand Crest, Headline & CTAs */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              {/* Brand Emblem & Full Enterprise Name */}
              <div className="flex items-center gap-3 mb-6">
                <svg
                  width="36"
                  height="36"
                  viewBox="0 0 36 36"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <rect
                    x="1"
                    y="1"
                    width="34"
                    height="34"
                    rx="4"
                    stroke="#D4AF37"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M11 10V26H22M16 10V21H25"
                    stroke="#D4AF37"
                    strokeWidth="1.75"
                    strokeLinecap="square"
                  />
                </svg>
                <span className="text-xs sm:text-sm font-medium tracking-[0.14em] text-[#D4AF37]">
                  {settings.brandName}
                </span>
              </div>

              <h1
                className="font-display font-bold text-white leading-[1.05] tracking-tight mb-6"
                style={{ fontSize: 'clamp(2.5rem, 4.5vw, 4rem)', textWrap: 'balance' }}
              >
                {settings.tagline}
              </h1>

              <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-xl mb-9">
                Crafting distinguished Nigerian native couture, crisp corporate tailoring,
                occasion wear, and loom-woven luxury textiles. Every garment is cut for
                unmistakable presence, fine drape, and lasting quality.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onShopNow}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold tracking-wide text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
                >
                  SHOP NOW
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onContactUs}
                  className="inline-flex items-center px-7 py-3.5 text-sm font-semibold tracking-wide text-white border border-zinc-600 hover:border-[#D4AF37] hover:text-[#D4AF37] rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  CONTACT US
                </button>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-zinc-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
              <span>Bespoke &amp; Ready-to-Wear</span>
              <span aria-hidden="true">·</span>
              <span>Nationwide &amp; Worldwide Delivery</span>
              <span aria-hidden="true">·</span>
              <span>Lekki Atelier, Lagos</span>
            </div>
          </div>

          {/* Right Column: High-Fashion Campaign Visual */}
          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] sm:min-h-[420px] rounded-lg overflow-hidden border border-zinc-800 bg-zinc-900 relative">
              {!imgFailed ? (
                <img
                  src={IMAGE_ASSETS.hero}
                  alt="LOOKUNIK black and metallic gold bespoke luxury fashion editorial"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-zinc-900">
                  <Sparkles className="w-10 h-10 text-[#D4AF37] mb-3" />
                  <p className="font-display text-xl text-white">
                    {settings.brandName}
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-zinc-950/85 via-zinc-950/35 to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-zinc-200">
                <span>Heritage Couture &amp; Modern Tailoring</span>
                <span className="font-mono text-[#D4AF37]">NGN ₦</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
