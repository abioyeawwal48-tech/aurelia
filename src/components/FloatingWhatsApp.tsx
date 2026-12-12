import { MessageCircle } from 'lucide-react';
import { BusinessSettings } from '../types/store';
import { buildWhatsAppUrl } from '../utils/formatters';

interface FloatingWhatsAppProps {
  settings: BusinessSettings;
}

export function FloatingWhatsApp({ settings }: FloatingWhatsAppProps) {
  const defaultMessage = `Hello ${settings.brandName}, I would like to make an enquiry about your clothing and textile collections.`;
  const href = buildWhatsAppUrl(settings.whatsappNumber, defaultMessage);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with LOOKUNIK on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#128C7E] hover:bg-[#0F766A] text-white shadow-lg border border-white/20 transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#128C7E]"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="text-xs font-semibold tracking-wide whitespace-nowrap hidden sm:inline">
        Chat on WhatsApp
      </span>
    </a>
  );
}
