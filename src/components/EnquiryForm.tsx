import { CheckCircle2, MessageCircle } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { BusinessSettings, Enquiry, Product } from '../types/store';
import { buildWhatsAppUrl, submitToFormspree } from '../utils/formatters';

interface EnquiryFormProps {
  products: Product[];
  settings: BusinessSettings;
  prefilledInterest?: string;
}

export function EnquiryForm({
  products,
  settings,
  prefilledInterest = '',
}: EnquiryFormProps) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [productInterest, setProductInterest] = useState(
    prefilledInterest || products[0]?.name || 'Bespoke Tailoring & Consultation'
  );
  const [quantity, setQuantity] = useState(1);
  const [preferredSize, setPreferredSize] = useState('L');
  const [preferredColor, setPreferredColor] = useState('Black / Gold');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedEnquiry, setSubmittedEnquiry] = useState<Enquiry | null>(null);

  useEffect(() => {
    if (prefilledInterest) {
      setProductInterest(prefilledInterest);
    }
  }, [prefilledInterest]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim() || !phone.trim()) {
      setErrorMsg('Please enter your full name and phone number.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please provide a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const trimmedFullName = fullName.trim();
      const trimmedPhone = phone.trim();
      const trimmedEmail = email.trim();
      const trimmedInterest = productInterest.trim() || 'Bespoke Tailoring & Consultation';
      const trimmedSize = preferredSize.trim();
      const trimmedColor = preferredColor.trim();
      const trimmedMessage = message.trim();

      let savedEnquiry: Enquiry | null = null;
      try {
        const res = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: trimmedFullName,
            phone: trimmedPhone,
            email: trimmedEmail,
            productInterest: trimmedInterest,
            quantity,
            preferredSize: trimmedSize,
            preferredColor: trimmedColor,
            message: trimmedMessage,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          savedEnquiry = data.enquiry ?? null;
        }
      } catch {
        // Continue so Formspree still receives the enquiry
      }

      const fallbackId = `enq-${Date.now().toString(36).slice(-6)}`;
      const enquiryRecord: Enquiry = savedEnquiry ?? {
        id: fallbackId,
        fullName: trimmedFullName,
        phone: trimmedPhone,
        email: trimmedEmail,
        productInterest: trimmedInterest,
        quantity,
        preferredSize: trimmedSize || 'Standard',
        preferredColor: trimmedColor || 'As Shown',
        message: trimmedMessage,
        status: 'New',
        adminNote: '',
        createdAt: new Date().toISOString(),
      };

      const formspreeResult = await submitToFormspree(settings.formspreeUrl, {
        _subject: `New Enquiry (${enquiryRecord.id}): ${trimmedInterest} — ${trimmedFullName}`,
        submissionType: 'Customer Enquiry',
        enquiryId: enquiryRecord.id,
        name: trimmedFullName,
        fullName: trimmedFullName,
        phone: trimmedPhone,
        email: trimmedEmail,
        productInterest: trimmedInterest,
        quantity,
        preferredSize: trimmedSize,
        preferredColor: trimmedColor,
        message: trimmedMessage,
      });

      if (!formspreeResult.ok) {
        throw new Error(formspreeResult.error || 'Unable to forward enquiry to Formspree.');
      }

      setSubmittedEnquiry(enquiryRecord);
      setFullName('');
      setPhone('');
      setEmail('');
      setQuantity(1);
      setMessage('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedEnquiry) {
    const waText = `Hello ${settings.brandName}, I submitted enquiry ${submittedEnquiry.id} for ${submittedEnquiry.quantity}x ${submittedEnquiry.productInterest} (Size: ${submittedEnquiry.preferredSize}, Colour: ${submittedEnquiry.preferredColor}).`;
    return (
      <div
        role="status"
        className="bg-white border border-zinc-200 rounded-lg p-8 text-center space-y-4"
      >
        <CheckCircle2 className="w-11 h-11 text-emerald-700 mx-auto" />
        <p className="font-mono text-xs text-zinc-500">
          ENQUIRY RECEIVED · {submittedEnquiry.id.toUpperCase()}
        </p>
        <h3 className="font-display text-2xl font-bold text-zinc-950">
          Thank you, {submittedEnquiry.fullName}
        </h3>
        <p className="text-sm text-zinc-600 max-w-md mx-auto">
          Your enquiry for <strong>{submittedEnquiry.productInterest}</strong> has been
          received and saved for our fashion concierge team. We will reply shortly via{' '}
          {submittedEnquiry.phone} or {submittedEnquiry.email}.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href={buildWhatsAppUrl(settings.whatsappNumber, waText)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#128C7E] hover:bg-[#0F766A] rounded transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Chat on WhatsApp Now
          </a>
          <button
            type="button"
            onClick={() => setSubmittedEnquiry(null)}
            className="px-5 py-2.5 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded transition-colors cursor-pointer"
          >
            Submit Another Enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-8 space-y-5"
    >
      <div>
        <h3 className="font-display text-2xl font-bold text-zinc-950">
          Make a Bespoke or Product Enquiry
        </h3>
        <p className="text-sm text-zinc-500 mt-1">
          Request pricing, custom tailoring measurements, bulk Aso-Oke fabric orders, or private styling.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="enq-fullname" className="block text-xs font-medium text-zinc-700 mb-1.5">
            Full Name *
          </label>
          <input
            id="enq-fullname"
            type="text"
            required
            placeholder="e.g. Chidinma Adeyemi"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded text-zinc-950 focus:outline-none focus:border-[#9A7209]"
          />
        </div>

        <div>
          <label htmlFor="enq-phone" className="block text-xs font-medium text-zinc-700 mb-1.5">
            Phone Number *
          </label>
          <input
            id="enq-phone"
            type="tel"
            required
            placeholder="+234 809 ..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded text-zinc-950 focus:outline-none focus:border-[#9A7209]"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="enq-email" className="block text-xs font-medium text-zinc-700 mb-1.5">
            Email Address *
          </label>
          <input
            id="enq-email"
            type="email"
            required
            placeholder="client@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded text-zinc-950 focus:outline-none focus:border-[#9A7209]"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="enq-interest" className="block text-xs font-medium text-zinc-700 mb-1.5">
            Product or Service Interested In *
          </label>
          <input
            id="enq-interest"
            list="lookunik-product-options"
            required
            value={productInterest}
            onChange={(e) => setProductInterest(e.target.value)}
            placeholder="Select or type a garment / fabric service"
            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded text-zinc-950 focus:outline-none focus:border-[#9A7209]"
          />
          <datalist id="lookunik-product-options">
            <option value="Bespoke Native & Agbada Tailoring" />
            <option value="Corporate & Bridal Group Outfits" />
            <option value="Wholesale Fabrics & Textiles (Aso-Oke / Lace)" />
            {products.map((p) => (
              <option key={p.id} value={p.name} />
            ))}
          </datalist>
        </div>

        <div>
          <label htmlFor="enq-qty" className="block text-xs font-medium text-zinc-700 mb-1.5">
            Quantity
          </label>
          <input
            id="enq-qty"
            type="number"
            min={1}
            max={10000}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number.parseInt(e.target.value || '1', 10) || 1))}
            className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-zinc-300 rounded text-zinc-950 focus:outline-none focus:border-[#9A7209]"
          />
        </div>

        <div>
          <label htmlFor="enq-size" className="block text-xs font-medium text-zinc-700 mb-1.5">
            Preferred Size
          </label>
          <select
            id="enq-size"
            value={preferredSize}
            onChange={(e) => setPreferredSize(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded text-zinc-950 bg-white focus:outline-none focus:border-[#9A7209]"
          >
            <option value="XS">XS</option>
            <option value="S">S</option>
            <option value="M">M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
            <option value="XXL">XXL</option>
            <option value="Bespoke Measurements">Bespoke Measurements</option>
            <option value="5 Yards / Textile Roll">5 Yards / Textile Roll</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="enq-color" className="block text-xs font-medium text-zinc-700 mb-1.5">
            Preferred Colour
          </label>
          <input
            id="enq-color"
            type="text"
            placeholder="e.g. Obsidian Black & Gold, Ivory White"
            value={preferredColor}
            onChange={(e) => setPreferredColor(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded text-zinc-950 focus:outline-none focus:border-[#9A7209]"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="enq-message" className="block text-xs font-medium text-zinc-700 mb-1.5">
            Message or Additional Information
          </label>
          <textarea
            id="enq-message"
            rows={4}
            placeholder="Share event date, custom fabric preferences, embroidery notes, or delivery city..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded text-zinc-950 focus:outline-none focus:border-[#9A7209]"
          />
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-3">
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3.5 px-6 text-xs font-semibold tracking-wider text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] disabled:opacity-50 rounded transition-colors cursor-pointer"
      >
        {submitting ? 'SENDING ENQUIRY...' : 'SUBMIT ENQUIRY'}
      </button>
    </form>
  );
}
