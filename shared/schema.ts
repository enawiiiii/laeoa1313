import { z } from "zod";

// Firebase-compatible TypeScript interfaces
export interface Product {
  id: string;
  modelNumber: string;
  companyName: string;
  productType: string;
  storePrice: string; // Decimal as string for Firebase
  onlinePrice: string; // Decimal as string for Firebase
  imageUrl?: string | null;
  specifications?: string | null;
  createdAt: Date;
}

export interface ProductInventory {
  id: string;
  productId: string;
  storeType: string; // 'online' أو 'boutique'
  color: string;
  size: string;
  quantity: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  channel: string; // 'in-store' or 'online'
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  employee: string; // اسم الموظف
  storeType: string; // 'online' أو 'boutique'
  trackingNumber?: string | null; // For online sales only
  subtotal: string; // Decimal as string for Firebase
  fees: string; // Decimal as string for Firebase
  total: string; // Decimal as string for Firebase
  orderStatus?: string | null; // حالة الطلب للأونلاين فقط
  createdAt: Date;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  color: string;
  size: string;
  quantity: number;
  unitPrice: string; // Decimal as string for Firebase
}

export interface Return {
  id: string;
  originalSaleId: string;
  storeType: string; // 'online' أو 'boutique'
  returnType: string; // 'refund' or 'exchange'
  exchangeType?: string | null; // 'product-to-product', 'color-change', 'size-change' for exchanges
  newProductId?: string | null; // For product-to-product exchanges
  newColor?: string | null; // For exchanges
  newSize?: string | null; // For exchanges
  refundAmount: string; // Decimal as string for Firebase
  createdAt: Date;
}

export interface ReturnItem {
  id: string;
  returnId: string;
  productId: string;
  color: string;
  size: string;
  quantity: number;
}

export interface Expense {
  id: string;
  storeType: string; // 'online' أو 'boutique'
  category: string;
  description: string;
  amount: string; // Decimal as string for Firebase
  date: Date;
}

export interface Purchase {
  id: string;
  storeType: string; // 'online' أو 'boutique'
  supplierName: string;
  description: string;
  amount: string; // Decimal as string for Firebase
  date: Date;
}

// Zod validation schemas
export const insertProductSchema = z.object({
  modelNumber: z.string().min(1, "رقم الموديل مطلوب"),
  companyName: z.string().min(1, "اسم الشركة مطلوب"),
  productType: z.string().min(1, "نوع المنتج مطلوب"),
  storePrice: z.string().min(1, "سعر المتجر مطلوب"),
  onlinePrice: z.string().min(1, "السعر الأونلاين مطلوب"),
  imageUrl: z.string().optional(),
  specifications: z.string().optional(),
});

export const insertProductInventorySchema = z.object({
  storeType: z.enum(["online", "boutique"], {
    required_error: "نوع المتجر مطلوب",
  }),
  color: z.string().min(1, "اللون مطلوب"),
  size: z.string().min(1, "الحجم مطلوب"),
  quantity: z.number().min(0, "الكمية يجب أن تكون صفر أو أكثر"),
});

export const insertSaleSchema = z.object({
  channel: z.enum(["in-store", "online"], {
    required_error: "قناة البيع مطلوبة",
  }),
  paymentMethod: z.string().min(1, "طريقة الدفع مطلوبة"),
  customerName: z.string().min(1, "اسم العميل مطلوب"),
  customerPhone: z.string().min(1, "رقم هاتف العميل مطلوب"),
  employee: z.string().min(1, "اسم الموظف مطلوب"),
  storeType: z.enum(["online", "boutique"], {
    required_error: "نوع المتجر مطلوب",
  }),
  trackingNumber: z.string().optional(),
  subtotal: z.string().min(1, "المجموع الفرعي مطلوب"),
  fees: z.string().default("0"),
  total: z.string().min(1, "المجموع الإجمالي مطلوب"),
  orderStatus: z.string().optional(),
});

export const insertSaleItemSchema = z.object({
  productId: z.string().min(1, "معرف المنتج مطلوب"),
  color: z.string().min(1, "اللون مطلوب"),
  size: z.string().min(1, "الحجم مطلوب"),
  quantity: z.number().min(1, "الكمية يجب أن تكون أكبر من صفر"),
  unitPrice: z.string().min(1, "سعر الوحدة مطلوب"),
});

export const insertReturnSchema = z.object({
  originalSaleId: z.string().min(1, "معرف البيع الأصلي مطلوب"),
  storeType: z.enum(["online", "boutique"], {
    required_error: "نوع المتجر مطلوب",
  }),
  returnType: z.enum(["refund", "exchange"], {
    required_error: "نوع الإرجاع مطلوب",
  }),
  exchangeType: z.enum(["product-to-product", "color-change", "size-change"]).optional(),
  newProductId: z.string().optional(),
  newColor: z.string().optional(),
  newSize: z.string().optional(),
  refundAmount: z.string().default("0"),
});

export const insertReturnItemSchema = z.object({
  productId: z.string().min(1, "معرف المنتج مطلوب"),
  color: z.string().min(1, "اللون مطلوب"),
  size: z.string().min(1, "الحجم مطلوب"),
  quantity: z.number().min(1, "الكمية يجب أن تكون أكبر من صفر"),
});

export const insertExpenseSchema = z.object({
  storeType: z.enum(["online", "boutique"], {
    required_error: "نوع المتجر مطلوب",
  }),
  category: z.string().min(1, "فئة المصروف مطلوبة"),
  description: z.string().min(1, "وصف المصروف مطلوب"),
  amount: z.string().min(1, "مبلغ المصروف مطلوب"),
  date: z.date().optional(),
});

export const insertPurchaseSchema = z.object({
  storeType: z.enum(["online", "boutique"], {
    required_error: "نوع المتجر مطلوب",
  }),
  supplierName: z.string().min(1, "اسم المورد مطلوب"),
  description: z.string().min(1, "وصف المشتريات مطلوب"),
  amount: z.string().min(1, "مبلغ المشتريات مطلوب"),
  date: z.date().optional(),
});

// Insert types derived from schemas
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type InsertProductInventory = z.infer<typeof insertProductInventorySchema>;
export type InsertSale = z.infer<typeof insertSaleSchema>;
export type InsertSaleItem = z.infer<typeof insertSaleItemSchema>;
export type InsertReturn = z.infer<typeof insertReturnSchema>;
export type InsertReturnItem = z.infer<typeof insertReturnItemSchema>;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type InsertPurchase = z.infer<typeof insertPurchaseSchema>;

// Complex types for UI
export interface ProductWithInventory extends Product {
  inventory: ProductInventory[];
  totalQuantity: number;
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
}

export interface SaleWithItems extends Sale {
  items: (SaleItem & { product: Product })[];
}

export interface ReturnWithItems extends Return {
  items: (ReturnItem & { product: Product })[];
  originalSale: Sale;
}

// Constants
export const COLORS = [
  "أسود", "أبيض", "أحمر", "أزرق", "أخضر", "أصفر", "بني", "رمادي", 
  "بنفسجي", "وردي", "برتقالي", "بيج", "ذهبي", "فضي", "كريمي"
] as const;

export const SIZES = [
  "XS", "S", "M", "L", "XL", "XXL", "XXXL",
  "36", "38", "40", "42", "44", "46", "48", "50"
] as const;

export const PRODUCT_TYPES = [
  "evening-wear",
  "casual-wear", 
  "formal-wear",
  "sportswear",
  "hijab",
  "abaya",
  "accessories"
] as const;

export const PAYMENT_METHODS = {
  BOUTIQUE: [
    "نقدي",
    "بطاقة ائتمان",
    "بطاقة خصم",
    "تحويل بنكي",
    "أقساط"
  ],
  ONLINE: [
    "بطاقة ائتمان",
    "بطاقة خصم", 
    "فيزا",
    "ماستركارد",
    "باي بال",
    "تحويل بنكي"
  ]
} as const;

export const ORDER_STATUSES = [
  "pending",
  "processing", 
  "shipped",
  "delivered",
  "cancelled"
] as const;