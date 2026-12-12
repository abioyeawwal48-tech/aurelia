import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { GalleryCategory, GalleryItem } from '../types/store';
import { isSafeDisplayUrl } from '../utils/formatters';
import { FashionImage } from './FashionImage';

interface GalleryPageProps {
  gallery: GalleryItem[];
  onEnquireStyle: (styleTitle: string) => void;
}

const GALLERY_TABS: Array<'All' | GalleryCategory> = [
  'All',
  'Couture & Native',
  'Corporate & Casual',
  'Textiles & Fabrics',
  'Client Styles',
];

export function GalleryPage({ gallery, onEnquireStyle }: GalleryPageProps) {
  const [activeCat, setActiveCat] = useState<'All' | GalleryCategory>('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const visibleItems =
    activeCat === 'All' ? gallery : gallery.filter((g) => g.category === activeCat);

  return (
    <section className="py-12 lg:py-16 bg-white min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-zinc-200 pb-8 mb-8">
          <div>
            <p className="text-xs font-medium tracking-[0.12em] text-[#856105] mb-2">
              LOOKBOOK &amp; CLIENT SHOWCASE
            </p>
            <h1
              className="font-display text-3xl sm:text-5xl font-bold text-zinc-950"
              style={{ textWrap: 'balance' }}
            >
              The LOOKUNIK Fashion Gallery
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 max-w-2xl mt-3">
              Signature bespoke silhouettes, metallic-woven textiles, and distinguished
              looks worn by our clients across weddings, executive galas, and daily elegance.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter gallery by lookbook category"
            className="flex flex-wrap gap-1.5"
          >
            {GALLERY_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeCat === tab}
                onClick={() => setActiveCat(tab)}
                className={`px-3.5 py-2 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCat === tab
                    ? 'bg-zinc-950 text-[#D4AF37] border-zinc-950'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {visibleItems.map((item) => {
            const safeUrl = isSafeDisplayUrl(item.imageUrl) ? item.imageUrl : '';
            return (
              <article
                key={item.id}
                className="group border border-zinc-200 rounded-lg overflow-hidden bg-white flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="aspect-[4/3] w-full bg-zinc-100 overflow-hidden relative text-left cursor-pointer"
                >
                  {safeUrl ? (
                    <FashionImage
                      src={safeUrl}
                      alt={item.title}
                      crop={item.imageCrop}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-900">
                      <Sparkles className="w-8 h-8 text-[#D4AF37]" />
                    </div>
                  )}
                </button>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#856105] font-medium mb-1">
                      {item.category}
                    </p>
                    <h2 className="font-display text-xl font-semibold text-zinc-950">
                      {item.title}
                    </h2>
                    <p className="text-sm text-zinc-600 mt-1.5 leading-relaxed">
                      {item.caption}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEnquireStyle(item.title)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-950 hover:text-[#856105] transition-colors cursor-pointer"
                  >
                    Enquire About This Design
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-title"
          className="fixed inset-0 z-50 bg-zinc-950/85 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-lg max-w-3xl w-full overflow-hidden border border-zinc-800 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200">
              <div>
                <p className="text-xs text-[#856105] font-medium">
                  {lightboxItem.category}
                </p>
                <h3 id="lightbox-title" className="font-display text-xl font-bold text-zinc-950">
                  {lightboxItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close gallery preview"
                className="p-2 text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-[4/3] w-full bg-zinc-900 relative overflow-hidden">
              {isSafeDisplayUrl(lightboxItem.imageUrl) && (
                <FashionImage
                  src={lightboxItem.imageUrl}
                  alt={lightboxItem.title}
                  crop={lightboxItem.imageCrop}
                />
              )}
            </div>
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-zinc-600">{lightboxItem.caption}</p>
              <button
                type="button"
                onClick={() => {
                  const title = lightboxItem.title;
                  setLightboxItem(null);
                  onEnquireStyle(title);
                }}
                className="px-4 py-2.5 text-xs font-semibold text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] rounded whitespace-nowrap shrink-0 cursor-pointer"
              >
                ENQUIRE ABOUT STYLE
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
