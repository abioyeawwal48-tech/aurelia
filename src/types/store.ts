export enum ProductCategory {
  MENS_FASHION = "Men's Fashion",
  WOMENS_FASHION = "Women's Fashion",
  CHILDRENS_CLOTHING = "Children's Clothing",
  TRADITIONAL_NATIVE = 'Traditional and Native Outfits',
  CORPORATE_CASUAL = 'Corporate and Casual Wear',
  FABRICS_TEXTILES = 'Fabrics and Textiles',
  FASHION_ACCESSORIES = 'Fashion Accessories',
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Tailoring'
  | 'Dispatched'
  | 'Delivered';

export type EnquiryStatus = 'New' | 'Responded' | 'Archived';

export type GalleryCategory =
  | 'Couture & Native'
  | 'Corporate & Casual'
  | 'Textiles & Fabrics'
  | 'Client Styles';

export type ImageCropRegion = 'hoodie' | 'tshirt' | 'sweatshirt';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  priceNgn: number;
  description: string;
  imageUrl: string;
  imageCrop?: ImageCropRegion;
  sizes: string[];
  colors: string[];
  featured: boolean;
  inStock: boolean;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  caption: string;
  imageUrl: string;
  imageCrop?: ImageCropRegion;
  createdAt: string;
}

export interface Enquiry {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  productInterest: string;
  quantity: number;
  preferredSize: string;
  preferredColor: string;
  message: string;
  status: EnquiryStatus;
  adminNote: string;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  priceNgn: number;
  quantity: number;
  size: string;
  color: string;
  imageUrl: string;
}

export interface CustomerOrder {
  id: string;
  referenceCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  notes: string;
  items: OrderItem[];
  totalNgn: number;
  status: OrderStatus;
  createdAt: string;
}

export interface BusinessSettings {
  brandName: string;
  tagline: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  location: string;
  hours: string;
  instagramUrl: string;
  facebookUrl: string;
  twitterUrl: string;
  formspreeUrl: string;
}

export interface AuthStatusResponse {
  isConfigured: boolean;
  usesEnvPasscode: boolean;
  authenticated: boolean;
}
