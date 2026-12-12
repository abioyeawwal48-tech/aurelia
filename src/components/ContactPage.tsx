import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BusinessSettings, Product } from '../types/store';
import { buildWhatsAppUrl, isSafeDisplayUrl } from '../utils/formatters';
import { EnquiryForm } from './EnquiryForm';

interface ContactPageProps {
  settings: BusinessSettings;
  products: Product[];
  prefilledInterest?: string;
}

export function ContactPage({
  settings,
  products,
  prefilledInterest,
}: ContactPageProps) {
  const safeIg = isSafeDisplayUrl(settings.instagramUrl) ? settings.instagramUrl : '';
  const safeFb = isSafeDisplayUrl(settings.facebookUrl) ? settings.facebookUrl : '';
  const safeTw = isSafeDisplayUrl(settings.twitterUrl) ? settings.twitterUrl : '';

  return (
    <section className="py-12 lg:py-16 bg-zinc-50 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-b border-zinc-200 pb-8 mb-10">
          <p className="text-xs font-medium tracking-[0.12em] text-[#856105] mb-2">
            ATELIER CONCIERGE &amp; ENQUIRIES
          </p>
          <h1
            className="font-display text-3xl sm:text-5xl font-bold text-zinc-950"
            style={{ textWrap: 'balance' }}
          >
            Contact {settings.brandName}
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 max-w-2xl mt-3">
            Reach our Lagos atelier for private fittings, wholesale textile orders, custom
            event attire, or direct WhatsApp assistance.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Contact Details Column */}
          <div className="lg:col-span-5 bg-zinc-950 text-white rounded-lg p-7 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-white mb-1">
                Direct Business Channels
              </h2>
              <p className="text-xs text-zinc-400">{settings.hours}</p>
            </div>

            <dl className="space-y-5 pt-4 border-t border-zinc-800 text-sm">
              <div className="flex items-start gap-3.5">
                <Phone className="w-4 h-4 text-[#D4AF37] mt-1 shrink-0" />
                <div>
                  <dt className="text-xs text-zinc-400">Business Phone</dt>
                  <dd className="font-mono text-white mt-0.5">{settings.phone}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MessageCircle className="w-4 h-4 text-[#D4AF37] mt-1 shrink-0" />
                <div>
                  <dt className="text-xs text-zinc-400">WhatsApp Business Line</dt>
                  <dd className="mt-0.5">
                    <a
                      href={buildWhatsAppUrl(
                        settings.whatsappNumber,
                        `Hello ${settings.brandName}, I would like to speak with your fashion desk.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-[#D4AF37] hover:underline"
                    >
                      +{settings.whatsappNumber} · Start WhatsApp Chat
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <Mail className="w-4 h-4 text-[#D4AF37] mt-1 shrink-0" />
                <div>
                  <dt className="text-xs text-zinc-400">Email Address</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`mailto:${settings.email}`}
                      className="text-white hover:text-[#D4AF37] transition-colors"
                    >
                      {settings.email}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <MapPin className="w-4 h-4 text-[#D4AF37] mt-1 shrink-0" />
                <div>
                  <dt className="text-xs text-zinc-400">Atelier &amp; Showroom</dt>
                  <dd className="text-zinc-200 mt-0.5 leading-relaxed">
                    {settings.location}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="pt-5 border-t border-zinc-800">
              <p className="text-xs text-zinc-400 mb-3">Follow Our Collections</p>
              <div className="flex flex-wrap gap-3 text-xs font-medium">
                {safeIg && (
                  <a
                    href={safeIg}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 border border-zinc-700 hover:border-[#D4AF37] text-zinc-200 hover:text-[#D4AF37] rounded transition-colors"
                  >
                    Instagram
                  </a>
                )}
                {safeFb && (
                  <a
                    href={safeFb}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 border border-zinc-700 hover:border-[#D4AF37] text-zinc-200 hover:text-[#D4AF37] rounded transition-colors"
                  >
                    Facebook
                  </a>
                )}
                {safeTw && (
                  <a
                    href={safeTw}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 border border-zinc-700 hover:border-[#D4AF37] text-zinc-200 hover:text-[#D4AF37] rounded transition-colors"
                  >
                    X / Twitter
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Enquiry Form Column */}
          <div className="lg:col-span-7">
            <EnquiryForm
              products={products}
              settings={settings}
              prefilledInterest={prefilledInterest}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
