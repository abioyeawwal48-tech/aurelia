import { ShoppingBag } from 'lucide-react';
import { Product } from '../types/store';
import { formatNaira, isSafeDisplayUrl } from '../utils/formatters';
import { FashionImage } from './FashionImage';

interface ProductCardProps {
  product: Product;
  onOrderNow: (product: Product) => void;
}

export function ProductCard({ product, onOrderNow }: ProductCardProps) {
  const safeUrl = isSafeDisplayUrl(product.imageUrl) ? product.imageUrl : '';

  return (
    <article className="group flex flex-col bg-white border border-zinc-200 rounded-lg overflow-hidden transition-transform duration-150 hover:-translate-y-0.5 hover:border-zinc-400">
      <div className="aspect-[4/3] w-full bg-zinc-100 border-b border-zinc-200 overflow-hidden relative">
        {safeUrl ? (
          <FashionImage
            src={safeUrl}
            alt={product.name}
            crop={product.imageCrop}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-zinc-900 text-white">
            <ShoppingBag className="w-8 h-8 text-[#D4AF37] mb-2" />
            <p className="font-display text-lg">{product.name}</p>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <p className="text-xs text-zinc-500 mb-1">
            {product.category} · {product.inStock ? 'Available' : 'Made to Order'}
          </p>

          <h3 className="font-display text-xl font-semibold text-zinc-950 leading-snug mb-1.5">
            {product.name}
          </h3>

          <p className="font-mono text-base font-semibold text-[#856105] tabular-nums mb-3">
            {formatNaira(product.priceNgn)}
          </p>

          <p className="text-sm text-zinc-600 leading-relaxed line-clamp-2 mb-4">
            {product.description}
          </p>

          <dl className="space-y-1.5 pt-3 border-t border-zinc-100 text-xs">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-zinc-500 shrink-0">Sizes</dt>
              <dd className="text-zinc-800 text-right font-mono">
                {product.sizes.join(', ')}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-zinc-500 shrink-0">Colours</dt>
              <dd className="text-zinc-800 text-right">
                {product.colors.join(' · ')}
              </dd>
            </div>
          </dl>
        </div>

        <button
          type="button"
          onClick={() => onOrderNow(product)}
          className="w-full py-2.5 px-4 text-xs font-semibold tracking-wider text-white bg-zinc-950 hover:bg-[#9A7209] rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
        >
          ORDER NOW
        </button>
      </div>
    </article>
  );
}
