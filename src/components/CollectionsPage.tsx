import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Product, ProductCategory } from '../types/store';
import { ProductCard } from './ProductCard';

interface CollectionsPageProps {
  products: Product[];
  initialCategory: 'All' | ProductCategory;
  onCategoryChange: (cat: 'All' | ProductCategory) => void;
  onOrderNow: (product: Product) => void;
}

const CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
  ProductCategory.MENS_FASHION,
  ProductCategory.WOMENS_FASHION,
  ProductCategory.CHILDRENS_CLOTHING,
  ProductCategory.TRADITIONAL_NATIVE,
  ProductCategory.CORPORATE_CASUAL,
  ProductCategory.FABRICS_TEXTILES,
  ProductCategory.FASHION_ACCESSORIES,
];

export function CollectionsPage({
  products,
  initialCategory,
  onCategoryChange,
  onOrderNow,
}: CollectionsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = products.filter((p) => {
      if (initialCategory !== 'All' && p.category !== initialCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      return [...matched].sort((a, b) => a.priceNgn - b.priceNgn);
    }
    if (sortBy === 'price-desc') {
      return [...matched].sort((a, b) => b.priceNgn - a.priceNgn);
    }
    return [...matched].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, initialCategory, searchQuery, sortBy]);

  return (
    <section className="py-12 lg:py-16 bg-white min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-b border-zinc-200 pb-8 mb-8">
          <p className="text-xs font-medium tracking-[0.12em] text-[#856105] mb-2">
            LOOKUNIK CATALOG
          </p>
          <h1
            className="font-display text-3xl sm:text-5xl font-bold text-zinc-950"
            style={{ textWrap: 'balance' }}
          >
            Products &amp; Luxury Collections
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 max-w-2xl mt-3">
            Explore ready-to-wear silhouettes, bespoke traditional attire, children’s
            occasion outfits, executive tailoring, fine textiles, and signature accessories.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <div
            role="tablist"
            aria-label="Filter products by category"
            className="flex flex-wrap gap-1.5"
          >
            {CATEGORIES.map((category) => {
              const active = initialCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onCategoryChange(category)}
                  className={`px-3.5 py-2 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-zinc-950 text-[#D4AF37] border-zinc-950'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search garments and textiles"
                placeholder="Search garments, fabrics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-56 pl-9 pr-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
              />
            </div>

            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')
              }
              className="px-3 py-2 text-sm border border-zinc-300 rounded bg-white text-zinc-800 focus:outline-none focus:border-[#9A7209]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="border border-zinc-200 rounded-lg p-12 text-center bg-zinc-50">
            <h2 className="font-display text-2xl font-semibold text-zinc-900 mb-2">
              No matching products found
            </h2>
            <p className="text-sm text-zinc-600 mb-5">
              Try selecting another category or clearing your search query.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                onCategoryChange('All');
              }}
              className="px-5 py-2.5 text-xs font-semibold text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] rounded cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onOrderNow={onOrderNow}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
