import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_SETTINGS, SEED_GALLERY, SEED_PRODUCTS } from './src/data/seedStore.ts';
import {
  BusinessSettings,
  CustomerOrder,
  Enquiry,
  EnquiryStatus,
  GalleryCategory,
  GalleryItem,
  OrderItem,
  OrderStatus,
  Product,
  ProductCategory,
} from './src/types/store.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.resolve(DATA_DIR, 'lookunik-db.json');
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface AdminCredential {
  salt: string;
  hash: string;
}

interface DatabaseSchema {
  products: Product[];
  enquiries: Enquiry[];
  orders: CustomerOrder[];
  gallery: GalleryItem[];
  settings: BusinessSettings;
  adminCredential: AdminCredential | null;
}

function ensureStorageDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function loadDatabase(): DatabaseSchema {
  ensureStorageDirs();
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = {
      products: SEED_PRODUCTS,
      enquiries: [],
      orders: [],
      gallery: SEED_GALLERY,
      settings: DEFAULT_SETTINGS,
      adminCredential: null,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      products: Array.isArray(parsed.products) ? parsed.products : SEED_PRODUCTS,
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      gallery: Array.isArray(parsed.gallery) ? parsed.gallery : SEED_GALLERY,
      settings: parsed.settings
        ? { ...DEFAULT_SETTINGS, ...parsed.settings }
        : DEFAULT_SETTINGS,
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch {
    const fallback: DatabaseSchema = {
      products: SEED_PRODUCTS,
      enquiries: [],
      orders: [],
      gallery: SEED_GALLERY,
      settings: DEFAULT_SETTINGS,
      adminCredential: null,
    };
    return fallback;
  }
}

function saveDatabase(db: DatabaseSchema) {
  ensureStorageDirs();
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function hashPassword(password: string, salt?: string): AdminCredential {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function verifyPasswordHash(password: string, stored: AdminCredential): boolean {
  const candidate = crypto.scryptSync(password, stored.salt, 64);
  const target = Buffer.from(stored.hash, 'hex');
  if (candidate.length !== target.length) return false;
  return crypto.timingSafeEqual(candidate, target);
}

function verifyTimingSafeString(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(role: 'admin'): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const payload = Buffer.from(JSON.stringify({ role, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): boolean {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const bufA = Buffer.from(sig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice('Bearer '.length).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!verifyToken(token)) {
    res.status(401).json({ error: 'Administrator sign-in required.' });
    return;
  }
  next();
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 1024) return false;
  if (
    trimmed.startsWith('/src/assets/images/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/assets/aistudio/')
  ) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function cleanString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  // Serve uploaded product & gallery images safely
  ensureStorageDirs();
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  // Public Storefront Bootstrap (never exposes enquiries, orders, or admin hash)
  app.get('/api/bootstrap', (_req, res) => {
    const db = loadDatabase();
    res.json({
      products: db.products,
      gallery: db.gallery,
      settings: db.settings,
    });
  });

  // Auth Status
  app.get('/api/auth/status', (req, res) => {
    const db = loadDatabase();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const usesEnvPasscode = Boolean(envPasscode);
    const isConfigured = usesEnvPasscode || Boolean(db.adminCredential);
    const authenticated = verifyToken(extractBearerToken(req));
    res.json({ isConfigured, usesEnvPasscode, authenticated });
  });

  // First-Run Admin Setup (locks once claimed or if ADMIN_PASSCODE is set)
  app.post('/api/auth/setup', (req, res) => {
    const db = loadDatabase();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode || db.adminCredential) {
      res.status(409).json({
        error: 'Administrator password is already configured.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'Choose an administrator password between 8 and 128 characters.',
      });
      return;
    }

    db.adminCredential = hashPassword(password);
    saveDatabase(db);
    const token = signToken('admin');
    res.status(201).json({ token });
  });

  // Admin Login
  app.post('/api/auth/login', (req, res) => {
    const db = loadDatabase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;

    if (envPasscode) {
      valid = verifyTimingSafeString(password, envPasscode);
    } else if (db.adminCredential) {
      valid = verifyPasswordHash(password, db.adminCredential);
    } else {
      res.status(409).json({
        error: 'Admin password has not been set up yet.',
      });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect administrator password.' });
      return;
    }

    const token = signToken('admin');
    res.json({ token });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Customer Enquiry Submission
  app.post('/api/enquiries', (req, res) => {
    const fullName = cleanString(req.body?.fullName, 120);
    const phone = cleanString(req.body?.phone, 40);
    const email = cleanString(req.body?.email, 160);
    const productInterest = cleanString(req.body?.productInterest, 200);
    const preferredSize = cleanString(req.body?.preferredSize, 40);
    const preferredColor = cleanString(req.body?.preferredColor, 60);
    const message = cleanString(req.body?.message, 2000);
    const quantity = Math.max(1, Math.min(10000, Number(req.body?.quantity) || 1));

    if (!fullName || !phone || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({
        error: 'Full name, phone number, and a valid email address are required.',
      });
      return;
    }

    if (!productInterest) {
      res.status(400).json({ error: 'Please specify the product or service of interest.' });
      return;
    }

    const db = loadDatabase();
    const enquiry: Enquiry = {
      id: `enq-${crypto.randomUUID().slice(0, 8)}`,
      fullName,
      phone,
      email,
      productInterest,
      quantity,
      preferredSize: preferredSize || 'Standard',
      preferredColor: preferredColor || 'As Shown',
      message,
      status: 'New',
      adminNote: '',
      createdAt: new Date().toISOString(),
    };

    db.enquiries.unshift(enquiry);
    saveDatabase(db);
    res.status(201).json({ enquiry });
  });

  // Public Customer Order Submission
  app.post('/api/orders', (req, res) => {
    const customerName = cleanString(req.body?.customerName, 120);
    const customerPhone = cleanString(req.body?.customerPhone, 40);
    const customerEmail = cleanString(req.body?.customerEmail, 160);
    const deliveryAddress = cleanString(req.body?.deliveryAddress, 400);
    const notes = cleanString(req.body?.notes, 1000);
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!customerName || !customerPhone || !deliveryAddress) {
      res.status(400).json({
        error: 'Customer name, phone number, and delivery address are required.',
      });
      return;
    }

    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    if (rawItems.length === 0 || rawItems.length > 50) {
      res.status(400).json({ error: 'Order must contain between 1 and 50 line items.' });
      return;
    }

    const db = loadDatabase();
    const verifiedItems: OrderItem[] = [];
    let totalNgn = 0;

    for (const item of rawItems) {
      const productId = cleanString(item?.productId, 80);
      const product = db.products.find((p) => p.id === productId);
      if (!product) {
        res.status(400).json({ error: 'One or more selected products are no longer available.' });
        return;
      }
      const qty = Math.max(1, Math.min(500, Number(item?.quantity) || 1));
      const size = cleanString(item?.size, 40) || product.sizes[0] || 'Standard';
      const color = cleanString(item?.color, 60) || product.colors[0] || 'Standard';

      verifiedItems.push({
        productId: product.id,
        productName: product.name,
        priceNgn: product.priceNgn,
        quantity: qty,
        size,
        color,
        imageUrl: product.imageUrl,
      });
      totalNgn += product.priceNgn * qty;
    }

    const order: CustomerOrder = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      referenceCode: `LKN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName,
      customerPhone,
      customerEmail,
      deliveryAddress,
      notes,
      items: verifiedItems,
      totalNgn,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(order);
    saveDatabase(db);
    res.status(201).json({ order });
  });

  // Protected Admin Routes
  app.post('/api/upload', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({
        error: 'Upload a valid JPEG, PNG, or WebP image file.',
      });
      return;
    }

    const mime = match[1];
    const base64Body = match[2];
    const buffer = Buffer.from(base64Body, 'base64');
    if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Image file must be under 4 MB.' });
      return;
    }

    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const fileName = `lookunik-${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, fileName);

    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ imageUrl: `/uploads/${fileName}` });
  });

  app.post('/api/products', requireAdmin, (req, res) => {
    const name = cleanString(req.body?.name, 140);
    const category = req.body?.category as ProductCategory;
    const priceNgn = Math.max(0, Number(req.body?.priceNgn) || 0);
    const description = cleanString(req.body?.description, 1000);
    const imageUrl = cleanString(req.body?.imageUrl, 1024);
    const sizes = Array.isArray(req.body?.sizes)
      ? req.body.sizes.map((s: unknown) => cleanString(s, 30)).filter(Boolean)
      : [];
    const colors = Array.isArray(req.body?.colors)
      ? req.body.colors.map((c: unknown) => cleanString(c, 50)).filter(Boolean)
      : [];

    if (!name || !Object.values(ProductCategory).includes(category) || priceNgn <= 0) {
      res.status(400).json({ error: 'Product name, valid category, and positive price are required.' });
      return;
    }

    if (!isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Provide a valid image upload or https image URL.' });
      return;
    }

    const db = loadDatabase();
    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name,
      category,
      priceNgn,
      description: description || 'Handcrafted by LOOKUNIK Textiles and Clothing Enterprise.',
      imageUrl,
      sizes: sizes.length > 0 ? sizes : ['S', 'M', 'L', 'XL'],
      colors: colors.length > 0 ? colors : ['Black / Gold'],
      featured: Boolean(req.body?.featured),
      inStock: req.body?.inStock !== false,
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(product);
    saveDatabase(db);
    res.status(201).json({ product });
  });

  app.put('/api/products/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 80);
    const db = loadDatabase();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const existing = db.products[idx];
    const name = cleanString(req.body?.name, 140) || existing.name;
    const category = Object.values(ProductCategory).includes(req.body?.category)
      ? (req.body.category as ProductCategory)
      : existing.category;
    const priceNgn =
      typeof req.body?.priceNgn === 'number' && req.body.priceNgn > 0
        ? req.body.priceNgn
        : existing.priceNgn;
    const description =
      typeof req.body?.description === 'string'
        ? cleanString(req.body.description, 1000)
        : existing.description;
    const imageUrl =
      typeof req.body?.imageUrl === 'string' && isSafeImageUrl(req.body.imageUrl)
        ? cleanString(req.body.imageUrl, 1024)
        : existing.imageUrl;
    const sizes = Array.isArray(req.body?.sizes)
      ? req.body.sizes.map((s: unknown) => cleanString(s, 30)).filter(Boolean)
      : existing.sizes;
    const colors = Array.isArray(req.body?.colors)
      ? req.body.colors.map((c: unknown) => cleanString(c, 50)).filter(Boolean)
      : existing.colors;

    const updated: Product = {
      ...existing,
      name,
      category,
      priceNgn,
      description,
      imageUrl,
      sizes: sizes.length > 0 ? sizes : existing.sizes,
      colors: colors.length > 0 ? colors : existing.colors,
      featured:
        typeof req.body?.featured === 'boolean' ? req.body.featured : existing.featured,
      inStock: typeof req.body?.inStock === 'boolean' ? req.body.inStock : existing.inStock,
    };

    db.products[idx] = updated;
    saveDatabase(db);
    res.json({ product: updated });
  });

  app.delete('/api/products/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 80);
    const db = loadDatabase();
    const nextProducts = db.products.filter((p) => p.id !== id);
    if (nextProducts.length === db.products.length) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    db.products = nextProducts;
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.get('/api/enquiries', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({ enquiries: db.enquiries });
  });

  app.patch('/api/enquiries/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 80);
    const db = loadDatabase();
    const idx = db.enquiries.findIndex((e) => e.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }

    const allowedStatuses: EnquiryStatus[] = ['New', 'Responded', 'Archived'];
    const status = allowedStatuses.includes(req.body?.status)
      ? (req.body.status as EnquiryStatus)
      : db.enquiries[idx].status;
    const adminNote =
      typeof req.body?.adminNote === 'string'
        ? cleanString(req.body.adminNote, 1000)
        : db.enquiries[idx].adminNote;

    db.enquiries[idx] = { ...db.enquiries[idx], status, adminNote };
    saveDatabase(db);
    res.json({ enquiry: db.enquiries[idx] });
  });

  app.delete('/api/enquiries/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 80);
    const db = loadDatabase();
    db.enquiries = db.enquiries.filter((e) => e.id !== id);
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.get('/api/orders', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({ orders: db.orders });
  });

  app.patch('/api/orders/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 80);
    const db = loadDatabase();
    const idx = db.orders.findIndex((o) => o.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const allowedStatuses: OrderStatus[] = [
      'Pending',
      'Confirmed',
      'Tailoring',
      'Dispatched',
      'Delivered',
    ];
    const status = allowedStatuses.includes(req.body?.status)
      ? (req.body.status as OrderStatus)
      : db.orders[idx].status;

    db.orders[idx] = { ...db.orders[idx], status };
    saveDatabase(db);
    res.json({ order: db.orders[idx] });
  });

  app.delete('/api/orders/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 80);
    const db = loadDatabase();
    db.orders = db.orders.filter((o) => o.id !== id);
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.post('/api/gallery', requireAdmin, (req, res) => {
    const title = cleanString(req.body?.title, 120);
    const caption = cleanString(req.body?.caption, 300);
    const imageUrl = cleanString(req.body?.imageUrl, 1024);
    const allowedCats: GalleryCategory[] = [
      'Couture & Native',
      'Corporate & Casual',
      'Textiles & Fabrics',
      'Client Styles',
    ];
    const category = allowedCats.includes(req.body?.category)
      ? (req.body.category as GalleryCategory)
      : 'Couture & Native';

    if (!title || !isSafeImageUrl(imageUrl)) {
      res.status(400).json({ error: 'Gallery title and valid image are required.' });
      return;
    }

    const db = loadDatabase();
    const item: GalleryItem = {
      id: `gal-${crypto.randomUUID().slice(0, 8)}`,
      title,
      category,
      caption,
      imageUrl,
      createdAt: new Date().toISOString(),
    };
    db.gallery.unshift(item);
    saveDatabase(db);
    res.status(201).json({ item });
  });

  app.delete('/api/gallery/:id', requireAdmin, (req, res) => {
    const id = cleanString(req.params.id, 80);
    const db = loadDatabase();
    db.gallery = db.gallery.filter((g) => g.id !== id);
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.put('/api/settings', requireAdmin, (req, res) => {
    const db = loadDatabase();
    const next: BusinessSettings = {
      brandName: cleanString(req.body?.brandName, 140) || db.settings.brandName,
      tagline: cleanString(req.body?.tagline, 200) || db.settings.tagline,
      phone: cleanString(req.body?.phone, 40) || db.settings.phone,
      whatsappNumber:
        cleanString(req.body?.whatsappNumber, 30).replace(/[^0-9]/g, '') ||
        db.settings.whatsappNumber,
      email: cleanString(req.body?.email, 160) || db.settings.email,
      location: cleanString(req.body?.location, 240) || db.settings.location,
      hours: cleanString(req.body?.hours, 120) || db.settings.hours,
      instagramUrl: isSafeExternalUrl(String(req.body?.instagramUrl || ''))
        ? cleanString(req.body?.instagramUrl, 300)
        : db.settings.instagramUrl,
      facebookUrl: isSafeExternalUrl(String(req.body?.facebookUrl || ''))
        ? cleanString(req.body?.facebookUrl, 300)
        : db.settings.facebookUrl,
      twitterUrl: isSafeExternalUrl(String(req.body?.twitterUrl || ''))
        ? cleanString(req.body?.twitterUrl, 300)
        : db.settings.twitterUrl,
      formspreeUrl: /^https:\/\/formspree\.io\/f\/[a-zA-Z0-9_-]+$/.test(
        String(req.body?.formspreeUrl || '').trim()
      )
        ? cleanString(req.body?.formspreeUrl, 200)
        : db.settings.formspreeUrl,
    };

    db.settings = next;
    saveDatabase(db);
    res.json({ settings: next });
  });

  // Mount Vite middleware in dev or serve dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`LOOKUNIK server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
