import { BusinessSettings } from '../types/store';
import { buildWhatsAppUrl, isSafeDisplayUrl } from '../utils/formatters';
import { PageRoute } from './Navbar';

interface SiteFooterProps {
  settings: BusinessSettings;
  onNavigate: (page: PageRoute) => void;
}

export function SiteFooter({ settings, onNavigate }: SiteFooterProps) {
  const safeIg = isSafeDisplayUrl(settings.instagramUrl) ? settings.instagramUrl : '';
  const safeFb = isSafeDisplayUrl(settings.facebookUrl) ? settings.facebookUrl : '';
  const safeTw = isSafeDisplayUrl(settings.twitterUrl) ? settings.twitterUrl : '';

  return (
    <footer className="bg-zinc-950 text-zinc-300 border-t border-zinc-800 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-800">
          <div className="md:col-span-5 space-y-3">
            <p className="font-display text-2xl font-bold tracking-[0.12em] text-white">
              LOOKUNIK
            </p>
            <p className="text-xs tracking-wider text-[#D4AF37]">{settings.brandName}</p>
            <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
              {settings.tagline} Luxury bespoke tailoring, native couture, corporate wear,
              and fine African &amp; international textiles.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="text-xs font-semibold tracking-wider text-white mb-3">
              NAVIGATION
            </p>
            <ul className="space-y-2 text-zinc-400">
              {(
                [
                  ['home', 'Home'],
                  ['collections', 'Collections & Shop'],
                  ['gallery', 'Fashion Gallery'],
                  ['about', 'About Us'],
                  ['contact', 'Contact & Enquiries'],
                  ['admin', 'Admin Portal'],
                ] as [PageRoute, string][]
              ).map(([route, label]) => (
                <li key={route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(route)}
                    className="hover:text-[#D4AF37] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <p className="text-xs font-semibold tracking-wider text-white mb-3">
              ATELIER CONTACT
            </p>
            <p className="text-zinc-400">{settings.location}</p>
            <p className="font-mono text-zinc-300">{settings.phone}</p>
            <p>
              <a
                href={`mailto:${settings.email}`}
                className="text-zinc-300 hover:text-[#D4AF37] transition-colors"
              >
                {settings.email}
              </a>
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-xs">
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappNumber,
                  `Hello ${settings.brandName}, I am visiting your website.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D4AF37] hover:underline"
              >
                WhatsApp Chat
              </a>
              {safeIg && (
                <a
                  href={safeIg}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-400 hover:text-white"
                >
                  Instagram
                </a>
              )}
              {safeFb && (
                <a
                  href={safeFb}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-400 hover:text-white"
                >
                  Facebook
                </a>
              )}
              {safeTw && (
                <a
                  href={safeTw}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-400 hover:text-white"
                >
                  X / Twitter
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <p>
            &copy; {new Date().getFullYear()} {settings.brandName}. All rights reserved.
          </p>
          <p>Prices shown in Nigerian Naira (₦)</p>
        </div>
      </div>
    </footer>
  );
}
