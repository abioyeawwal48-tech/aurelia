import {
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { IMAGE_ASSETS } from '../data/seedStore';
import {
  AuthStatusResponse,
  BusinessSettings,
  CustomerOrder,
  Enquiry,
  EnquiryStatus,
  GalleryCategory,
  GalleryItem,
  OrderStatus,
  Product,
  ProductCategory,
} from '../types/store';
import { buildWhatsAppUrl, formatNaira, isSafeDisplayUrl } from '../utils/formatters';
import { FashionImage } from './FashionImage';

interface AdminDashboardProps {
  authToken: string | null;
  onAuthChange: (token: string | null) => void;
  products: Product[];
  gallery: GalleryItem[];
  settings: BusinessSettings;
  onProductsUpdated: (products: Product[]) => void;
  onGalleryUpdated: (gallery: GalleryItem[]) => void;
  onSettingsUpdated: (settings: BusinessSettings) => void;
}

type AdminTab = 'products' | 'orders' | 'enquiries' | 'gallery' | 'settings';

export function AdminDashboard({
  authToken,
  onAuthChange,
  products,
  gallery,
  settings,
  onProductsUpdated,
  onGalleryUpdated,
  onSettingsUpdated,
}: AdminDashboardProps) {
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [adminBanner, setAdminBanner] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  // Product Form State (Create or Edit)
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>(
    ProductCategory.MENS_FASHION
  );
  const [prodPrice, setProdPrice] = useState('125000');
  const [prodDescription, setProdDescription] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState(IMAGE_ASSETS.mensAgbada);
  const [prodSizes, setProdSizes] = useState('S, M, L, XL, Bespoke');
  const [prodColors, setProdColors] = useState('Black / Gold, Ivory');
  const [prodFeatured, setProdFeatured] = useState(true);
  const [prodInStock, setProdInStock] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Gallery Form State
  const [galTitle, setGalTitle] = useState('');
  const [galCategory, setGalCategory] = useState<GalleryCategory>('Couture & Native');
  const [galCaption, setGalCaption] = useState('');
  const [galImageUrl, setGalImageUrl] = useState(IMAGE_ASSETS.hero);

  // Settings Form State
  const [settingsForm, setSettingsForm] = useState<BusinessSettings>(settings);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    let cancelled = false;
    async function checkAuth() {
      setAuthLoading(true);
      try {
        const res = await fetch('/api/auth/status', {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
        });
        const data = (await res.json()) as AuthStatusResponse;
        if (!cancelled) {
          setAuthStatus(data);
          if (!data.authenticated && authToken) {
            onAuthChange(null);
          }
        }
      } catch {
        if (!cancelled) {
          setAuthError('Unable to reach server authentication service.');
        }
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }
    checkAuth();
    return () => {
      cancelled = true;
    };
  }, [authToken, onAuthChange]);

  useEffect(() => {
    if (!authToken || !authStatus?.authenticated) return;

    async function loadProtectedData() {
      try {
        const [ordersRes, enquiriesRes] = await Promise.all([
          fetch('/api/orders', { headers: { Authorization: `Bearer ${authToken}` } }),
          fetch('/api/enquiries', { headers: { Authorization: `Bearer ${authToken}` } }),
        ]);
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          setOrders(ordersData.orders || []);
        }
        if (enquiriesRes.ok) {
          const enqData = await enquiriesRes.json();
          setEnquiries(enqData.enquiries || []);
        }
      } catch {
        // Ignore transient fetch errors
      }
    }
    loadProtectedData();
  }, [authToken, authStatus?.authenticated]);

  const handleFirstRunSetup = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 8) {
      setAuthError('Administrator password must be at least 8 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Setup failed.');
      setPasswordInput('');
      setConfirmPasswordInput('');
      onAuthChange(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to complete setup.');
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid password.');
      setPasswordInput('');
      onAuthChange(data.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    onAuthChange(null);
  };

  const handleFileUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    onUrlReady: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file || !authToken) return;
    if (file.size > 4 * 1024 * 1024) {
      setAdminError('Image file must be smaller than 4 MB.');
      return;
    }
    setAdminError(null);
    setUploadingImage(true);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ dataUrl: reader.result }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Upload failed.');
        onUrlReady(data.imageUrl);
        setAdminBanner('Image uploaded to server.');
      } catch (err) {
        setAdminError(err instanceof Error ? err.message : 'Image upload failed.');
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdCategory(ProductCategory.MENS_FASHION);
    setProdPrice('125000');
    setProdDescription('');
    setProdImageUrl(IMAGE_ASSETS.mensAgbada);
    setProdSizes('S, M, L, XL, Bespoke');
    setProdColors('Black / Gold, Ivory');
    setProdFeatured(true);
    setProdInStock(true);
  };

  const startEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setProdName(product.name);
    setProdCategory(product.category);
    setProdPrice(String(product.priceNgn));
    setProdDescription(product.description);
    setProdImageUrl(product.imageUrl);
    setProdSizes(product.sizes.join(', '));
    setProdColors(product.colors.join(', '));
    setProdFeatured(product.featured);
    setProdInStock(product.inStock);
    setAdminBanner(null);
    setAdminError(null);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setAdminBanner(null);
    setAdminError(null);

    const payload = {
      name: prodName.trim(),
      category: prodCategory,
      priceNgn: Number(prodPrice) || 0,
      description: prodDescription.trim(),
      imageUrl: prodImageUrl.trim(),
      sizes: prodSizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      colors: prodColors
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      featured: prodFeatured,
      inStock: prodInStock,
    };

    try {
      const url = editingProductId
        ? `/api/products/${editingProductId}`
        : '/api/products';
      const method = editingProductId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save product.');

      if (editingProductId) {
        onProductsUpdated(
          products.map((p) => (p.id === editingProductId ? data.product : p))
        );
        setAdminBanner(`Updated "${data.product.name}".`);
      } else {
        onProductsUpdated([data.product, ...products]);
        setAdminBanner(`Added "${data.product.name}" to catalog.`);
      }
      resetProductForm();
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to save product.');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!authToken) return;
    setAdminError(null);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) throw new Error('Delete failed.');
      onProductsUpdated(products.filter((p) => p.id !== id));
      setAdminBanner('Product removed from catalog.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleUpdateOrderStatus = async (id: string, status: OrderStatus) => {
    if (!authToken) return;
    const res = await fetch(`/api/orders/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
      setAdminBanner(`Order ${data.order.referenceCode} updated to ${status}.`);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/orders/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setOrders((prev) => prev.filter((o) => o.id !== id));
    }
  };

  const handleUpdateEnquiryStatus = async (id: string, status: EnquiryStatus) => {
    if (!authToken) return;
    const res = await fetch(`/api/enquiries/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      setEnquiries((prev) => prev.map((enq) => (enq.id === id ? data.enquiry : enq)));
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/enquiries/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      setEnquiries((prev) => prev.filter((enq) => enq.id !== id));
    }
  };

  const handleAddGalleryItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setAdminError(null);
    setAdminBanner(null);

    try {
      const res = await fetch('/api/gallery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: galTitle.trim(),
          category: galCategory,
          caption: galCaption.trim(),
          imageUrl: galImageUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not add gallery look.');
      onGalleryUpdated([data.item, ...gallery]);
      setGalTitle('');
      setGalCaption('');
      setAdminBanner(`Added "${data.item.title}" to fashion gallery.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to add gallery look.');
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/gallery/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      onGalleryUpdated(gallery.filter((g) => g.id !== id));
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setAdminBanner(null);
    setAdminError(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(settingsForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update settings.');
      onSettingsUpdated(data.settings);
      setAdminBanner('Business contact, WhatsApp number, and brand details updated.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Unable to update settings.');
    }
  };

  if (authLoading) {
    return (
      <section className="py-20 bg-zinc-50 min-h-[75vh] flex items-center justify-center">
        <p className="text-sm text-zinc-500">Verifying administrator session...</p>
      </section>
    );
  }

  // First-Run Setup or Sign-In Screen
  if (!authStatus?.authenticated || !authToken) {
    const needsSetup = authStatus && !authStatus.isConfigured && !authStatus.usesEnvPasscode;

    return (
      <section className="py-16 bg-zinc-50 min-h-[75vh] flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-white border border-zinc-200 rounded-lg p-7 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded bg-zinc-950 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#856105]">LOOKUNIK PORTAL</p>
              <h1 className="font-display text-2xl font-bold text-zinc-950">
                {needsSetup ? 'Set Administrator Password' : 'Administrator Sign-In'}
              </h1>
            </div>
          </div>

          <p className="text-sm text-zinc-600 leading-relaxed">
            {needsSetup
              ? 'Create the owner password to secure your product catalog, customer orders, enquiries, and business settings.'
              : 'Enter your administrator password to manage products, customer orders, enquiries, and contact settings.'}
          </p>

          <form
            onSubmit={needsSetup ? handleFirstRunSetup : handleLogin}
            className="space-y-4"
          >
            <div>
              <label htmlFor="admin-pass" className="block text-xs font-medium text-zinc-700 mb-1.5">
                {needsSetup ? 'New Administrator Password (8+ chars)' : 'Administrator Password'}
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
              />
            </div>

            {needsSetup && (
              <div>
                <label htmlFor="admin-pass-confirm" className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="admin-pass-confirm"
                  type="password"
                  required
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                />
              </div>
            )}

            {authError && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 text-xs font-semibold tracking-wider text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] rounded transition-colors cursor-pointer"
            >
              {needsSetup ? 'CREATE ADMIN PASSWORD & ENTER' : 'SIGN IN TO DASHBOARD'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 bg-zinc-50 min-h-[80vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-6">
          <div>
            <p className="text-xs font-medium tracking-[0.12em] text-[#856105] mb-1">
              ADMINISTRATOR CONSOLE
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950">
              {settings.brandName}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-800 bg-white border border-zinc-300 hover:bg-zinc-100 rounded transition-colors self-start sm:self-auto cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-zinc-200 rounded-lg bg-white divide-y lg:divide-y-0 lg:divide-x divide-zinc-200">
          <div className="p-5">
            <p className="text-xs text-zinc-500">Catalog Products</p>
            <p className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums mt-1">
              {products.length}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-zinc-500">Customer Orders</p>
            <p className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums mt-1">
              {orders.length}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-zinc-500">Customer Enquiries</p>
            <p className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums mt-1">
              {enquiries.length}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs text-zinc-500">Gallery Looks</p>
            <p className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums mt-1">
              {gallery.length}
            </p>
          </div>
        </div>

        {/* Tab Bar */}
        <div
          role="tablist"
          aria-label="Admin workspace sections"
          className="flex flex-wrap gap-1.5 p-1 bg-zinc-200/70 rounded-md w-fit"
        >
          {(
            [
              ['products', `Products (${products.length})`],
              ['orders', `Orders (${orders.length})`],
              ['enquiries', `Enquiries (${enquiries.length})`],
              ['gallery', `Gallery (${gallery.length})`],
              ['settings', 'Business Settings'],
            ] as [AdminTab, string][]
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => {
                setActiveTab(tab);
                setAdminBanner(null);
                setAdminError(null);
              }}
              className={`px-4 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab
                  ? 'bg-zinc-950 text-[#D4AF37]'
                  : 'text-zinc-700 hover:text-zinc-950'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {adminBanner && (
          <div role="status" className="p-3.5 rounded bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
            {adminBanner}
          </div>
        )}
        {adminError && (
          <div role="alert" className="p-3.5 rounded bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
            {adminError}
          </div>
        )}

        {/* TAB 1: PRODUCTS MANAGEMENT */}
        {activeTab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveProduct}
              className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-zinc-950">
                  {editingProductId ? 'Edit Product' : 'Add New Product'}
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-xs text-zinc-500 hover:text-zinc-950 cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="e.g. Royal Gold-Embroidered Senator Set"
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Category
                  </label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 text-sm border border-zinc-300 rounded bg-white focus:outline-none focus:border-[#9A7209]"
                  >
                    {Object.values(ProductCategory).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Price (₦ Naira) *
                  </label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Product Image (Upload or URL)
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded border border-zinc-300 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingImage ? 'Uploading...' : 'Upload Image File'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleFileUpload(e, setProdImageUrl)}
                      className="sr-only"
                    />
                  </label>
                  <span className="text-xs text-zinc-400">or paste URL below</span>
                </div>
                <input
                  type="text"
                  value={prodImageUrl}
                  onChange={(e) => setProdImageUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                  placeholder="Describe fabric, tailoring, and occasion fit..."
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Sizes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={prodSizes}
                    onChange={(e) => setProdSizes(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">
                    Colours (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={prodColors}
                    onChange={(e) => setProdColors(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-zinc-300 rounded focus:outline-none focus:border-[#9A7209]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodFeatured}
                    onChange={(e) => setProdFeatured(e.target.checked)}
                    className="accent-zinc-950"
                  />
                  Featured on Homepage
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prodInStock}
                    onChange={(e) => setProdInStock(e.target.checked)}
                    className="accent-zinc-950"
                  />
                  In Stock
                </label>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-xs font-semibold tracking-wider text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] rounded transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {editingProductId ? 'SAVE PRODUCT CHANGES' : 'PUBLISH PRODUCT'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-lg overflow-hidden">
              <div className="divide-y divide-zinc-200">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-16 h-12 rounded border border-zinc-200 overflow-hidden bg-zinc-100 shrink-0 relative">
                        {isSafeDisplayUrl(product.imageUrl) && (
                          <FashionImage
                            src={product.imageUrl}
                            alt={product.name}
                            crop={product.imageCrop}
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-zinc-500">{product.category}</p>
                        <p className="font-medium text-sm text-zinc-950 truncate">
                          {product.name}
                        </p>
                        <p className="font-mono text-xs text-[#856105] tabular-nums">
                          {formatNaira(product.priceNgn)} ·{' '}
                          {product.featured ? 'Featured' : 'Standard'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditProduct(product)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ORDERS MANAGEMENT */}
        {activeTab === 'orders' && (
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            {orders.length === 0 ? (
              <div className="p-12 text-center text-sm text-zinc-500">
                No customer orders recorded yet. Orders submitted via Checkout appear here.
              </div>
            ) : (
              <div className="divide-y divide-zinc-200">
                {orders.map((order) => (
                  <div key={order.id} className="p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-[#856105]">
                          {order.referenceCode} ·{' '}
                          {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                        <h3 className="font-semibold text-base text-zinc-950">
                          {order.customerName} · {order.customerPhone}
                        </h3>
                        <p className="text-xs text-zinc-500">{order.deliveryAddress}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-sm text-zinc-950 tabular-nums mr-2">
                          {formatNaira(order.totalNgn)}
                        </span>
                        <select
                          aria-label={`Status for ${order.referenceCode}`}
                          value={order.status}
                          onChange={(e) =>
                            handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                          }
                          className="px-2.5 py-1.5 text-xs border border-zinc-300 rounded bg-white"
                        >
                          {(['Pending', 'Confirmed', 'Tailoring', 'Dispatched', 'Delivered'] as OrderStatus[]).map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                        <a
                          href={buildWhatsAppUrl(
                            order.customerPhone,
                            `Hello ${order.customerName}, regarding your LOOKUNIK Order ${order.referenceCode} (${formatNaira(order.totalNgn)}): `
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#128C7E] rounded"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order.id)}
                          aria-label={`Delete order ${order.referenceCode}`}
                          className="p-1.5 text-zinc-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <ul className="text-xs text-zinc-700 bg-zinc-50 border border-zinc-200 rounded p-3 space-y-1">
                      {order.items.map((item, i) => (
                        <li key={i} className="flex justify-between">
                          <span>
                            {item.quantity} × {item.productName} ({item.size}, {item.color})
                          </span>
                          <span className="font-mono tabular-nums">
                            {formatNaira(item.priceNgn * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ENQUIRIES MANAGEMENT */}
        {activeTab === 'enquiries' && (
          <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
            {enquiries.length === 0 ? (
              <div className="p-12 text-center text-sm text-zinc-500">
                No customer enquiries yet. Enquiries submitted on the website appear here.
              </div>
            ) : (
              <div className="divide-y divide-zinc-200">
                {enquiries.map((enq) => (
                  <div key={enq.id} className="p-5 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-zinc-500">
                          {enq.id.toUpperCase()} ·{' '}
                          {new Date(enq.createdAt).toLocaleDateString()}
                        </p>
                        <h3 className="font-semibold text-base text-zinc-950">
                          {enq.fullName} · {enq.phone} · {enq.email}
                        </h3>
                        <p className="text-xs text-[#856105] font-medium mt-0.5">
                          Interest: {enq.productInterest} · Qty: {enq.quantity} · Size:{' '}
                          {enq.preferredSize} · Colour: {enq.preferredColor}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Status for enquiry ${enq.id}`}
                          value={enq.status}
                          onChange={(e) =>
                            handleUpdateEnquiryStatus(
                              enq.id,
                              e.target.value as EnquiryStatus
                            )
                          }
                          className="px-2.5 py-1.5 text-xs border border-zinc-300 rounded bg-white"
                        >
                          <option value="New">New</option>
                          <option value="Responded">Responded</option>
                          <option value="Archived">Archived</option>
                        </select>
                        <a
                          href={buildWhatsAppUrl(
                            enq.phone,
                            `Hello ${enq.fullName}, thank you for your enquiry with ${settings.brandName} regarding ${enq.productInterest}.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#128C7E] rounded"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Reply WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteEnquiry(enq.id)}
                          aria-label={`Delete enquiry ${enq.id}`}
                          className="p-1.5 text-zinc-400 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {enq.message && (
                      <p className="text-sm text-zinc-700 bg-zinc-50 border border-zinc-200 rounded p-3">
                        {enq.message}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: GALLERY MANAGEMENT */}
        {activeTab === 'gallery' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleAddGalleryItem}
              className="lg:col-span-5 bg-white border border-zinc-200 rounded-lg p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-zinc-950">
                Add Gallery Look
              </h2>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  placeholder="e.g. Victoria Island Gold Reception Gown"
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Gallery Category
                </label>
                <select
                  value={galCategory}
                  onChange={(e) => setGalCategory(e.target.value as GalleryCategory)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded bg-white"
                >
                  <option value="Couture & Native">Couture &amp; Native</option>
                  <option value="Corporate & Casual">Corporate &amp; Casual</option>
                  <option value="Textiles & Fabrics">Textiles &amp; Fabrics</option>
                  <option value="Client Styles">Client Styles</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Image (Upload or URL)
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 mb-2 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded border border-zinc-300 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Lookbook Photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFileUpload(e, setGalImageUrl)}
                    className="sr-only"
                  />
                </label>
                <input
                  type="text"
                  value={galImageUrl}
                  onChange={(e) => setGalImageUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-zinc-300 rounded"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Caption
                </label>
                <textarea
                  rows={2}
                  value={galCaption}
                  onChange={(e) => setGalCaption(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 rounded"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 px-4 text-xs font-semibold tracking-wider text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] rounded cursor-pointer"
              >
                ADD TO GALLERY
              </button>
            </form>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {gallery.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-zinc-200 rounded-lg overflow-hidden"
                >
                  <div className="aspect-[4/3] bg-zinc-100 relative overflow-hidden">
                    {isSafeDisplayUrl(item.imageUrl) && (
                      <FashionImage
                        src={item.imageUrl}
                        alt={item.title}
                        crop={item.imageCrop}
                      />
                    )}
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-[#856105]">{item.category}</p>
                      <p className="text-sm font-medium text-zinc-950 truncate">
                        {item.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteGalleryItem(item.id)}
                      aria-label={`Delete gallery item ${item.title}`}
                      className="p-1.5 text-zinc-400 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: BUSINESS CONTACT & BRAND SETTINGS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-zinc-200 rounded-lg p-6 sm:p-8 max-w-3xl space-y-5"
          >
            <div>
              <h2 className="font-display text-2xl font-bold text-zinc-950">
                Business Contact &amp; WhatsApp Settings
              </h2>
              <p className="text-sm text-zinc-500 mt-1">
                Updates reflect immediately on the Contact page, Footer, and Floating WhatsApp button.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Brand Name
                </label>
                <input
                  type="text"
                  value={settingsForm.brandName}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, brandName: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Hero Tagline
                </label>
                <input
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, tagline: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Display Phone Number
                </label>
                <input
                  type="text"
                  value={settingsForm.phone}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, phone: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  WhatsApp Number (Country code + digits, e.g. 2348094428810)
                </label>
                <input
                  type="text"
                  value={settingsForm.whatsappNumber}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      whatsappNumber: e.target.value.replace(/[^0-9]/g, ''),
                    })
                  }
                  className="w-full px-3.5 py-2 text-sm font-mono border border-zinc-300 rounded"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Business Email
                </label>
                <input
                  type="email"
                  value={settingsForm.email}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, email: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Opening Hours
                </label>
                <input
                  type="text"
                  value={settingsForm.hours}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, hours: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Business Location
                </label>
                <input
                  type="text"
                  value={settingsForm.location}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, location: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm border border-zinc-300 rounded"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Instagram URL
                </label>
                <input
                  type="url"
                  value={settingsForm.instagramUrl}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-xs border border-zinc-300 rounded"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Facebook URL
                </label>
                <input
                  type="url"
                  value={settingsForm.facebookUrl}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, facebookUrl: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-xs border border-zinc-300 rounded"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  X / Twitter URL
                </label>
                <input
                  type="url"
                  value={settingsForm.twitterUrl}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, twitterUrl: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-xs border border-zinc-300 rounded"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Formspree Submission Endpoint URL
                </label>
                <input
                  type="url"
                  value={settingsForm.formspreeUrl}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, formspreeUrl: e.target.value })
                  }
                  placeholder="https://formspree.io/f/myejeovg"
                  className="w-full px-3.5 py-2 text-xs font-mono border border-zinc-300 rounded"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 text-xs font-semibold tracking-wider text-zinc-950 bg-[#D4AF37] hover:bg-[#E5C45C] rounded transition-colors cursor-pointer"
            >
              SAVE BUSINESS SETTINGS
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
