import { useCallback, useEffect, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { AdminDashboard } from './components/AdminDashboard';
import { BagDrawer } from './components/BagDrawer';
import { CollectionsPage } from './components/CollectionsPage';
import { ContactPage } from './components/ContactPage';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { GalleryPage } from './components/GalleryPage';
import { HomePage } from './components/HomePage';
import { Navbar, PageRoute } from './components/Navbar';
import { OrderModal } from './components/OrderModal';
import { SiteFooter } from './components/SiteFooter';
import { DEFAULT_SETTINGS, SEED_GALLERY, SEED_PRODUCTS } from './data/seedStore';
import {
  BusinessSettings,
  GalleryItem,
  OrderItem,
  Product,
  ProductCategory,
} from './types/store';

function parseHashRoute(): PageRoute {
  const hash = window.location.hash.replace('#', '').trim().toLowerCase();
  const valid: PageRoute[] = ['home', 'collections', 'gallery', 'about', 'contact', 'admin'];
  return valid.includes(hash as PageRoute) ? (hash as PageRoute) : 'home';
}

export default function App() {
  const [activePage, setActivePage] = useState<PageRoute>(() => parseHashRoute());
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [gallery, setGallery] = useState<GalleryItem[]>(SEED_GALLERY);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [prefilledEnquiryInterest, setPrefilledEnquiryInterest] = useState('');

  const [orderProduct, setOrderProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<OrderItem[]>([]);

  // Auth token strictly held in React state memory
  const [authToken, setAuthToken] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      try {
        const res = await fetch('/api/bootstrap');
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        if (Array.isArray(data.products)) setProducts(data.products);
        if (Array.isArray(data.gallery)) setGallery(data.gallery);
        if (data.settings) setSettings(data.settings);
      } catch {
        // Fallback to bundled seed data if offline
      }
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(parseHashRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((page: PageRoute) => {
    setActivePage(page);
    window.location.hash = page;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectCategory = (category: ProductCategory) => {
    setSelectedCategory(category);
    navigate('collections');
  };

  const handleEnquireStyle = (styleTitle: string) => {
    setPrefilledEnquiryInterest(styleTitle);
    navigate('contact');
  };

  const handleAddToBag = (item: OrderItem) => {
    setBagItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) =>
          i.productId === item.productId &&
          i.size === item.size &&
          i.color === item.color
      );
      if (existingIndex >= 0) {
        return prev.map((entry, idx) =>
          idx === existingIndex
            ? { ...entry, quantity: entry.quantity + item.quantity }
            : entry
        );
      }
      return [...prev, item];
    });
  };

  const totalBagCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-zinc-950">
      <Navbar
        activePage={activePage}
        bagCount={totalBagCount}
        onNavigate={navigate}
        onPrimaryCta={() => {
          if (totalBagCount > 0) {
            setBagOpen(true);
          } else {
            navigate('collections');
          }
        }}
      />

      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage
            products={products}
            settings={settings}
            onNavigate={navigate}
            onSelectCategory={handleSelectCategory}
            onOrderNow={setOrderProduct}
          />
        )}

        {activePage === 'collections' && (
          <CollectionsPage
            products={products}
            initialCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onOrderNow={setOrderProduct}
          />
        )}

        {activePage === 'gallery' && (
          <GalleryPage gallery={gallery} onEnquireStyle={handleEnquireStyle} />
        )}

        {activePage === 'about' && (
          <AboutPage
            settings={settings}
            onShopNow={() => navigate('collections')}
            onContactUs={() => navigate('contact')}
          />
        )}

        {activePage === 'contact' && (
          <ContactPage
            settings={settings}
            products={products}
            prefilledInterest={prefilledEnquiryInterest}
          />
        )}

        {activePage === 'admin' && (
          <AdminDashboard
            authToken={authToken}
            onAuthChange={setAuthToken}
            products={products}
            gallery={gallery}
            settings={settings}
            onProductsUpdated={setProducts}
            onGalleryUpdated={setGallery}
            onSettingsUpdated={setSettings}
          />
        )}
      </main>

      <SiteFooter settings={settings} onNavigate={navigate} />
      <FloatingWhatsApp settings={settings} />

      {orderProduct && (
        <OrderModal
          product={orderProduct}
          settings={settings}
          onClose={() => setOrderProduct(null)}
          onAddToBag={handleAddToBag}
          onOrderPlaced={() => {}}
        />
      )}

      {bagOpen && (
        <BagDrawer
          items={bagItems}
          settings={settings}
          onClose={() => setBagOpen(false)}
          onUpdateQty={(index, qty) =>
            setBagItems((prev) =>
              prev.map((item, idx) => (idx === index ? { ...item, quantity: qty } : item))
            )
          }
          onRemoveItem={(index) =>
            setBagItems((prev) => prev.filter((_, idx) => idx !== index))
          }
          onClearBag={() => setBagItems([])}
          onOrderPlaced={() => {}}
        />
      )}
    </div>
  );
}
