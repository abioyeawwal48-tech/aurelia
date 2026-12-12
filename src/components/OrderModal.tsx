import { CheckCircle2, MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { BusinessSettings, CustomerOrder, OrderItem, Product } from '../types/store';
import { buildWhatsAppUrl, formatNaira, isSafeDisplayUrl, submitToFormspree } from '../utils/formatters';

import { FashionImage } from './FashionImage';

interface OrderModalProps {
  product: Product;
  settings: BusinessSettings;
  onClose: () => void;
  onAddToBag: (item: OrderItem) => void;
  onOrderPlaced: (order: CustomerOrder) => void;
}

export function OrderModal({
  product,
  settings,
  onClose,
  onAddToBag,
  onOrderPlaced,
}: OrderModalProps) {
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'Standard');
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Black / Gold');
  const [quantity, setQuantity] = useState(1);

  const [checkoutMode, setCheckoutMode] = useState<'select' | 'direct' | 'confirmed'>('select');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<CustomerOrder | null>(null);
  const [bagAddedMessage, setBagAddedMessage] = useState(false);

  const subtotal = product.priceNgn * quantity;

  const whatsappOrderText = `Hello ${settings.brandName}, I want to order:\n- Product: ${product.name}\n- Unit Price: ${formatNaira(product.priceNgn)}\n- Size: ${selectedSize}\n- Colour: ${selectedColor}\n- Quantity: ${quantity}\n- Total: ${formatNaira(subtotal)}${
    customerName.trim() ? `\n- Customer: ${customerName.trim()}` : ''
  }`;

  const handleAddToBag = () => {
    onAddToBag({
      productId: product.id,
      productName: product.name,
      priceNgn: product.priceNgn,
      quantity,
      size: selectedSize,
      color: selectedColor,
      imageUrl: product.imageUrl,
    });
    setBagAddedMessage(true);
  };

  const handleDirectOrder = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!customerName.trim() || !customerPhone.trim() || !deliveryAddress.trim()) {
      setErrorMsg('Please enter your full name, phone number, and delivery address.');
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
            items: [
              {
                productId: product.id,
                quantity,
                size: selectedSize,
                color: selectedColor,
              },
            ],
          }),
        });
        if (res.ok) {
          const data = await res.json();
          savedOrder = data.order ?? null;
        }
      } catch {
        // Continue so Formspree still receives the order
      }

      const fallbackOrder: CustomerOrder = savedOrder ?? {
        id: `ord-${Date.now().toString(36).slice(-6)}`,
        referenceCode: `LKN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        customerName: trimmedName,
        customerPhone: trimmedPhone,
        customerEmail: trimmedEmail,
        deliveryAddress: trimmedAddress,
        notes: trimmedNotes,
        items: [
          {
            productId: product.id,
            productName: product.name,
            priceNgn: product.priceNgn,
            quantity,
            size: selectedSize,
            color: selectedColor,
            imageUrl: product.imageUrl,
          },
        ],
        totalNgn: subtotal,
        status: 'Pending',
        createdAt: new Date().toISOString(),
      };

      const formspreeResult = await submitToFormspree(settings.formspreeUrl, {
        _subject: `New Order ${fallbackOrder.referenceCode}: ${product.name}`,
        submissionType: 'Direct Product Order',
        referenceCode: fallbackOrder.referenceCode,
        name: trimmedName,
        customerName: trimmedName,
        phone: trimmedPhone,
        customerPhone: trimmedPhone,
        email: trimmedEmail,
        deliveryAddress: trimmedAddress,
        product: product.name,
        size: selectedSize,
        color: selectedColor,
        quantity,
        totalNgn: formatNaira(fallbackOrder.totalNgn),
        notes: trimmedNotes,
      });

      if (!formspreeResult.ok) {
        throw new Error(formspreeResult.error || 'Unable to forward order to Formspree.');
      }

      setPlacedOrder(fallbackOrder);
      onOrderPlaced(fallbackOrder);
      setCheckoutMode('confirmed');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  const safeImg = isSafeDisplayUrl(product.imageUrl) ? product.imageUrl : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-heading"
      className="fixed inset-0 z-50 bg-zinc-950/70 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-zinc-200 rounded-lg w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-zinc-500">{product.category}</p>
            <h3
              id="order-modal-heading"
              className="font-display text-xl font-bold text-zinc-950 truncate"
            >
              {product.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order window"
            className="p-2 text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 rounded transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {checkoutMode === 'confirmed' && placedOrder ? (
            <div className="py-6 text-center space-y-5">
              <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
              <div>
                <p className="font-mono text-xs text-zinc-500 mb-1">
                  ORDER REFERENCE · {placedOrder.referenceCode}
                </p>
                <h4 className="font-display text-2xl font-bold text-zinc-950">
                  Your order has been received
                </h4>
                <p className="text-sm text-zinc-600 max-w-md mx-auto mt-2">
                  Thank you, {placedOrder.customerName}. Our atelier team will confirm sizing and
                  delivery timelines with you on {placedOrder.customerPhone}.
                </p>
              </div>

              <div className="bg-zinc-50 border border-zinc-200 rounded-md p-4 text-left text-sm max-w-md mx-auto space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Item</span>
                  <span className="font-medium text-zinc-900">{product.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Spec</span>
                  <span className="text-zinc-800">
                    {selectedSize} · {selectedColor} × {quantity}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-zinc-200">
                  <span className="font-medium text-zinc-900">Order Total</span>
                  <span className="font-mono font-semibold text-[#856105] tabular-nums">
                    {formatNaira(placedOrder.totalNgn)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappNumber,
                    `Hello ${settings.brandName}, I just placed Order ${placedOrder.referenceCode} for ${quantity}x ${product.name} (${selectedSize}, ${selectedColor}) totalling ${formatNaira(placedOrder.totalNgn)}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#128C7E] hover:bg-[#0F766A] rounded transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Confirm via WhatsApp
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded transition-colors cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Product Summary Header */}
              <div className="flex flex-col sm:flex-row gap-5">
                <div className="w-full sm:w-44 aspect-[4/3] rounded-md overflow-hidden border border-zinc-200 bg-zinc-100 shrink-0 relative">
                  {safeImg ? (
                    <FashionImage
                      src={safeImg}
                      alt={product.name}
                      crop={product.imageCrop}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-zinc-900">
                      <ShoppingBag className="w-7 h-7 text-[#D4AF37]" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-mono text-xl font-semibold text-[#856105] tabular-nums mb-2">
                    {formatNaira(product.priceNgn)}
                  </p>
                  <p className="text-sm text-zinc-600 leading-relaxed">{product.description}</p>
                </div>
              </div>

              {/* Variant Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-zinc-200">
                <div>
                  <p className="text-xs font-medium text-zinc-700 mb-2">Select Size</p>
                  <div className="flex flex-wrap gap-1.5">
                    {product.sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
                        className={`px-3 py-1.5 text-xs font-mono rounded border transition-colors cursor-pointer ${
                          selectedSize === size
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-500'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-zinc-700 mb-2">Select Colour</p>
                  <div className="flex flex-wrap gap-1.5">
                    {product.colors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setSelectedColor(color)}
                        className={`px-3 py-1.5 text-xs rounded border transition-colors cursor-pointer ${
                          selectedColor === color
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-500'
                        }`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quantity & Total */}
              <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-zinc-200">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-zinc-700">Quantity</span>
                  <div className="inline-flex items-center border border-zinc-300 rounded">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="p-2 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3.5 font-mono text-sm font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity((q) => Math.min(200, q + 1))}
                      className="p-2 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-xs text-zinc-500">Estimated Total</p>
                  <p className="font-mono text-lg font-bold text-zinc-950 tabular-nums">
                    {formatNaira(subtotal)}
                  </p>
                </div>
              </div>

              {bagAddedMessage && (
                <div
                  role="status"
                  className="p-3 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium"
                >
                  Added {quantity} × {product.name} ({selectedSize}, {selectedColor}) to your Order Bag.
                </div>
              )}

              {checkoutMode === 'select' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={handleAddToBag}
                    className="py-3 px-4 text-xs font-semibold tracking-wide text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded transition-colors cursor-pointer"
                  >
                    ADD TO BAG
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckoutMode('direct')}
                    className="py-3 px-4 text-xs font-semibold tracking-wide text-white bg-zinc-950 hover:bg-[#9A7209] rounded transition-colors cursor-pointer"
                  >
                    CHECKOUT NOW
                  </button>
                  <a
                    href={buildWhatsAppUrl(settings.whatsappNumber, whatsappOrderText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-3 px-4 text-xs font-semibold tracking-wide text-white bg-[#128C7E] hover:bg-[#0F766A] rounded transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WHATSAPP ORDER
                  </a>
                </div>
              ) : (
                <form onSubmit={handleDirectOrder} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-lg font-semibold text-zinc-950">
                      Delivery &amp; Contact Information
                    </h4>
                    <button
                      type="button"
                      onClick={() => setCheckoutMode('select')}
                      className="text-xs text-zinc-500 hover:text-zinc-900 cursor-pointer"
                    >
                      Back
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="ord-name" className="block text-xs font-medium text-zinc-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        id="ord-name"
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Adebayo Okonkwo"
                        className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ord-phone" className="block text-xs font-medium text-zinc-700 mb-1">
                        Phone Number *
                      </label>
                      <input
                        id="ord-phone"
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+234 803 ..."
                        className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ord-email" className="block text-xs font-medium text-zinc-700 mb-1">
                        Email Address
                      </label>
                      <input
                        id="ord-email"
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ord-address" className="block text-xs font-medium text-zinc-700 mb-1">
                        Delivery Address *
                      </label>
                      <input
                        id="ord-address"
                        type="text"
                        required
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="Street, City, State"
                        className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ord-notes" className="block text-xs font-medium text-zinc-700 mb-1">
                      Bespoke Measurements / Delivery Notes
                    </label>
                    <textarea
                      id="ord-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional chest, waist, sleeve measurements or delivery instructions..."
                      className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                    />
                  </div>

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
                    {submitting
                      ? 'SUBMITTING ORDER...'
                      : `CONFIRM ORDER (${formatNaira(subtotal)})`}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
