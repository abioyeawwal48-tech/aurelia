import { CheckCircle2, MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { BusinessSettings, CustomerOrder, OrderItem } from '../types/store';
import { buildWhatsAppUrl, formatNaira, submitToFormspree } from '../utils/formatters';

interface BagDrawerProps {
  items: OrderItem[];
  settings: BusinessSettings;
  onClose: () => void;
  onUpdateQty: (index: number, qty: number) => void;
  onRemoveItem: (index: number) => void;
  onClearBag: () => void;
  onOrderPlaced: (order: CustomerOrder) => void;
}

export function BagDrawer({
  items,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearBag,
  onOrderPlaced,
}: BagDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<CustomerOrder | null>(null);

  const totalNgn = items.reduce((sum, item) => sum + item.priceNgn * item.quantity, 0);

  const whatsappSummary = `Hello ${settings.brandName}, I would like to order:\n${items
    .map(
      (i) =>
        `• ${i.quantity}x ${i.productName} (${i.size}, ${i.color}) - ${formatNaira(
          i.priceNgn * i.quantity
        )}`
    )
    .join('\n')}\nTotal: ${formatNaira(totalNgn)}`;

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim()) {
      setErrorMsg('Please fill in your name, phone number, and delivery address.');
      return;
    }

    if (customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const trimmedName = customerName.trim();
      const trimmedPhone = customerPhone.trim();
      const trimmedEmail = customerEmail.trim();
      const trimmedAddress = deliveryAddress.trim();
      const trimmedNotes = notes.trim();

      let savedOrder: CustomerOrder | null = null;
      try {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: trimmedName,
            customerPhone: trimmedPhone,
            customerEmail: trimmedEmail,
            deliveryAddress: trimmedAddress,
            notes: trimmedNotes,
            items: items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              size: i.size,
              color: i.color,
            })),
          }),
        });
        if (res.ok) {
          const data = await res.json();
          savedOrder = data.order ?? null;
        }
      } catch {
        // Continue so Formspree still receives the bag order
      }

      const fallbackOrder: CustomerOrder = savedOrder ?? {
        id: `ord-${Date.now().toString(36).slice(-6)}`,
        referenceCode: `LKN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        customerName: trimmedName,
        customerPhone: trimmedPhone,
        customerEmail: trimmedEmail,
        deliveryAddress: trimmedAddress,
        notes: trimmedNotes,
        items,
        totalNgn,
        status: 'Pending',
        createdAt: new Date().toISOString(),
      };

      const formspreeResult = await submitToFormspree(settings.formspreeUrl, {
        _subject: `New Bag Order ${fallbackOrder.referenceCode} (${formatNaira(fallbackOrder.totalNgn)})`,
        submissionType: 'Order Bag Checkout',
        referenceCode: fallbackOrder.referenceCode,
        name: trimmedName,
        customerName: trimmedName,
        phone: trimmedPhone,
        customerPhone: trimmedPhone,
        email: trimmedEmail,
        deliveryAddress: trimmedAddress,
        items: items
          .map(
            (i) =>
              `${i.quantity}x ${i.productName} (${i.size}, ${i.color}) - ${formatNaira(
                i.priceNgn * i.quantity
              )}`
          )
          .join(' | '),
        totalNgn: formatNaira(fallbackOrder.totalNgn),
        notes: trimmedNotes,
      });

      if (!formspreeResult.ok) {
        throw new Error(formspreeResult.error || 'Unable to forward order to Formspree.');
      }

      setConfirmedOrder(fallbackOrder);
      onOrderPlaced(fallbackOrder);
      onClearBag();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-drawer-title"
      className="fixed inset-0 z-50 bg-zinc-950/65 flex justify-end"
    >
      <div className="bg-white w-full max-w-lg h-full flex flex-col border-l border-zinc-200 shadow-2xl">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <h3 id="bag-drawer-title" className="font-display text-2xl font-bold text-zinc-950">
            Your Order Bag
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order bag"
            className="p-2 text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {confirmedOrder ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
              <p className="font-mono text-xs text-zinc-500">
                ORDER REFERENCE · {confirmedOrder.referenceCode}
              </p>
              <h4 className="font-display text-2xl font-bold text-zinc-950">
                Order Confirmed
              </h4>
              <p className="text-sm text-zinc-600">
                We have logged your order totalling{' '}
                <strong className="font-mono">{formatNaira(confirmedOrder.totalNgn)}</strong>. Our
                team will contact {confirmedOrder.customerPhone} shortly.
              </p>
              <a
                href={buildWhatsAppUrl(
                  settings.whatsappNumber,
                  `Hello ${settings.brandName}, I just submitted Order ${confirmedOrder.referenceCode} (${formatNaira(confirmedOrder.totalNgn)}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#128C7E] hover:bg-[#0F766A] rounded"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp
              </a>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="font-display text-xl font-semibold text-zinc-900">
                Your bag is empty
              </p>
              <p className="text-sm text-zinc-500">
                Select any garment, fabric, or accessory and click ORDER NOW to begin.
              </p>
            </div>
          ) : (
            <>
              <ul className="divide-y divide-zinc-200 border-b border-zinc-200">
                {items.map((item, idx) => (
                  <li
                    key={`${item.productId}-${item.size}-${item.color}`}
                    className="py-4 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm text-zinc-950 truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {item.size} · {item.color}
                      </p>
                      <p className="font-mono text-xs text-[#856105] mt-1 tabular-nums">
                        {formatNaira(item.priceNgn * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center border border-zinc-300 rounded">
                        <button
                          type="button"
                          aria-label="Decrease item quantity"
                          onClick={() => onUpdateQty(idx, Math.max(1, item.quantity - 1))}
                          className="p-1.5 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 font-mono text-xs tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase item quantity"
                          onClick={() => onUpdateQty(idx, Math.min(200, item.quantity + 1))}
                          className="p-1.5 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => onRemoveItem(idx)}
                        className="p-1.5 text-zinc-400 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between text-base font-semibold">
                <span>Subtotal</span>
                <span className="font-mono text-[#856105] tabular-nums">
                  {formatNaira(totalNgn)}
                </span>
              </div>

              <form onSubmit={handlePlaceOrder} className="space-y-3.5 pt-2">
                <h4 className="font-display text-lg font-semibold text-zinc-950">
                  Customer &amp; Delivery Details
                </h4>
                <input
                  type="text"
                  required
                  placeholder="Full Name *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number *"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                />
                <input
                  type="text"
                  required
                  placeholder="Delivery Address *"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                />
                <textarea
                  rows={2}
                  placeholder="Measurement or delivery notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                />

                {errorMsg && (
                  <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 text-xs font-semibold tracking-wider text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] disabled:opacity-50 rounded transition-colors cursor-pointer"
                >
                  {submitting ? 'PLACING ORDER...' : `PLACE ORDER (${formatNaira(totalNgn)})`}
                </button>

                <a
                  href={buildWhatsAppUrl(settings.whatsappNumber, whatsappSummary)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-[#128C7E] hover:bg-[#0F766A] rounded transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  SEND BAG ORDER ON WHATSAPP
                </a>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
