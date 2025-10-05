import { 
  type Product, 
  type InsertProduct, 
  type ProductInventory, 
  type InsertProductInventory,
  type Sale,
  type InsertSale,
  type SaleItem,
  type InsertSaleItem,
  type Return,
  type InsertReturn,
  type ReturnItem,
  type InsertReturnItem,
  type Expense,
  type InsertExpense,
  type Purchase,
  type InsertPurchase,
  type ProductWithInventory,
  type SaleWithItems,
  type ReturnWithItems,
  COLORS,
  SIZES
} from "@shared/schema";
import { FirebaseStorage } from "./firebase-storage";
import { randomUUID } from "crypto";

export interface IStorage {
  // Products
  getProducts(storeType?: string): Promise<ProductWithInventory[]>;
  getProductById(id: string, storeType?: string): Promise<ProductWithInventory | undefined>;
  getProductByModelNumber(modelNumber: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;
  
  // Product Inventory
  getProductInventory(productId: string, storeType: string): Promise<ProductInventory[]>;
  getAllProductInventory(productId: string): Promise<ProductInventory[]>;
  updateInventory(productId: string, storeType: string, color: string, size: string, quantity: number): Promise<ProductInventory>;
  bulkUpdateInventory(inventoryItems: (InsertProductInventory & { productId: string })[]): Promise<ProductInventory[]>;
  deleteProductInventory(productId: string): Promise<boolean>;
  
  // Sales
  getSales(storeType?: string): Promise<SaleWithItems[]>;
  getSaleById(id: string): Promise<SaleWithItems | undefined>;
  createSale(sale: InsertSale, items: InsertSaleItem[]): Promise<SaleWithItems>;
  getSalesByDateRange(startDate: Date, endDate: Date, storeType?: string): Promise<SaleWithItems[]>;
  
  // Returns
  getReturns(storeType?: string): Promise<ReturnWithItems[]>;
  getReturnById(id: string): Promise<ReturnWithItems | undefined>;
  createReturn(returnData: InsertReturn, items: InsertReturnItem[]): Promise<ReturnWithItems>;
  
  // Expenses
  getExpenses(storeType?: string): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  getExpensesByDateRange(startDate: Date, endDate: Date, storeType?: string): Promise<Expense[]>;
  
  // Purchases
  getPurchases(storeType?: string): Promise<Purchase[]>;
  createPurchase(purchase: InsertPurchase): Promise<Purchase>;
  getPurchasesByDateRange(startDate: Date, endDate: Date, storeType?: string): Promise<Purchase[]>;
  
  // Analytics
  getDashboardStats(storeType?: string): Promise<{
    totalProducts: number;
    todaySales: number;
    outOfStockCount: number;
    onlineOrdersCount: number;
  }>;
}

export class MemStorage implements IStorage {
  private products: Map<string, Product> = new Map();
  private inventory: Map<string, ProductInventory> = new Map();
  private sales: Map<string, Sale> = new Map();
  private saleItems: Map<string, SaleItem> = new Map();
  private returns: Map<string, Return> = new Map();
  private returnItems: Map<string, ReturnItem> = new Map();
  private expenses: Map<string, Expense> = new Map();
  private purchases: Map<string, Purchase> = new Map();

  constructor() {
    // Initialize with some sample data for testing
    this.initializeSampleData();
  }

  private initializeSampleData() {
    // Sample products
    const product1: Product = {
      id: randomUUID(),
      modelNumber: "EVE-001",
      companyName: "شركة الأزياء الراقية",
      productType: "evening-wear",
      storePrice: "890.00",
      onlinePrice: "850.00",
      imageUrl: null,
      specifications: "فستان سهرة أنيق مصنوع من أجود الأقمشة",
      createdAt: new Date(),
    };

    const product2: Product = {
      id: randomUUID(),
      modelNumber: "HIJ-025",
      companyName: "شركة الحجاب الفاخر",
      productType: "hijab",
      storePrice: "150.00",
      onlinePrice: "140.00",
      imageUrl: null,
      specifications: "حجاب حرير فاخر بجودة عالية",
      createdAt: new Date(),
    };

    this.products.set(product1.id, product1);
    this.products.set(product2.id, product2);

    // Sample inventory for both store types
    COLORS.forEach((color) => {
      SIZES.forEach((size) => {
        // Inventory for online store
        const inventory1Online: ProductInventory = {
          id: randomUUID(),
          productId: product1.id,
          storeType: "online",
          color,
          size,
          quantity: Math.floor(Math.random() * 20) + 1,
        };
        const inventory2Online: ProductInventory = {
          id: randomUUID(),
          productId: product2.id,
          storeType: "online",
          color,
          size,
          quantity: Math.floor(Math.random() * 10) + 1,
        };
        
        // Inventory for boutique store
        const inventory1Boutique: ProductInventory = {
          id: randomUUID(),
          productId: product1.id,
          storeType: "boutique",
          color,
          size,
          quantity: Math.floor(Math.random() * 15) + 1,
        };
        const inventory2Boutique: ProductInventory = {
          id: randomUUID(),
          productId: product2.id,
          storeType: "boutique",
          color,
          size,
          quantity: Math.floor(Math.random() * 8) + 1,
        };
        
        this.inventory.set(inventory1Online.id, inventory1Online);
        this.inventory.set(inventory2Online.id, inventory2Online);
        this.inventory.set(inventory1Boutique.id, inventory1Boutique);
        this.inventory.set(inventory2Boutique.id, inventory2Boutique);
      });
    });
  }

  // Products
  async getProducts(storeType?: string): Promise<ProductWithInventory[]> {
    const productsArray = Array.from(this.products.values());
    const productsWithInventory = await Promise.all(
      productsArray.map(async (product) => {
        const inventory = storeType 
          ? await this.getProductInventory(product.id, storeType)
          : await this.getAllProductInventory(product.id);
        const totalQuantity = inventory.reduce((sum, item) => sum + item.quantity, 0);
        let status: 'in-stock' | 'low-stock' | 'out-of-stock' = 'in-stock';
        
        if (totalQuantity === 0) {
          status = 'out-of-stock';
        } else if (totalQuantity < 10) {
          status = 'low-stock';
        }

        return {
          ...product,
          inventory,
          totalQuantity,
          status,
        } as ProductWithInventory;
      })
    );
    
    // إذا كان هناك نوع متجر محدد، قم بإرجاع المنتجات التي لها مخزون فقط في هذا النوع
    if (storeType) {
      return productsWithInventory.filter(product => product.totalQuantity > 0);
    }
    
    return productsWithInventory;
  }

  async getProductById(id: string, storeType?: string): Promise<ProductWithInventory | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;

    const inventory = storeType 
      ? await this.getProductInventory(id, storeType)
      : await this.getAllProductInventory(id);
    const totalQuantity = inventory.reduce((sum, item) => sum + item.quantity, 0);
    let status: 'in-stock' | 'low-stock' | 'out-of-stock' = 'in-stock';
    
    if (totalQuantity === 0) {
      status = 'out-of-stock';
    } else if (totalQuantity < 10) {
      status = 'low-stock';
    }

    return {
      ...product,
      inventory,
      totalQuantity,
      status,
    } as ProductWithInventory;
  }

  async getProductByModelNumber(modelNumber: string): Promise<Product | undefined> {
    return Array.from(this.products.values()).find(p => p.modelNumber === modelNumber);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const product: Product = {
      ...insertProduct,
      id,
      imageUrl: insertProduct.imageUrl || null,
      specifications: insertProduct.specifications || null,
      createdAt: new Date(),
    };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: string, updateData: Partial<InsertProduct>): Promise<Product | undefined> {
    const existingProduct = this.products.get(id);
    if (!existingProduct) return undefined;

    const updatedProduct = { ...existingProduct, ...updateData };
    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.products.delete(id);
  }

  // Product Inventory
  async getProductInventory(productId: string, storeType: string): Promise<ProductInventory[]> {
    return Array.from(this.inventory.values()).filter(item => 
      item.productId === productId && item.storeType === storeType
    );
  }

  async getAllProductInventory(productId: string): Promise<ProductInventory[]> {
    return Array.from(this.inventory.values()).filter(item => 
      item.productId === productId
    );
  }

  async updateInventory(productId: string, storeType: string, color: string, size: string, quantity: number): Promise<ProductInventory> {
    const existingItem = Array.from(this.inventory.values()).find(
      item => item.productId === productId && item.storeType === storeType && item.color === color && item.size === size
    );

    if (existingItem) {
      existingItem.quantity = quantity;
      this.inventory.set(existingItem.id, existingItem);
      return existingItem;
    } else {
      const id = randomUUID();
      const newItem: ProductInventory = {
        id,
        productId,
        storeType,
        color,
        size,
        quantity,
      };
      this.inventory.set(id, newItem);
      return newItem;
    }
  }

  async bulkUpdateInventory(inventoryItems: (InsertProductInventory & { productId: string })[]): Promise<ProductInventory[]> {
    const results: ProductInventory[] = [];
    
    for (const item of inventoryItems) {
      const result = await this.updateInventory(item.productId, item.storeType, item.color, item.size, item.quantity || 0);
      results.push(result);
    }
    
    return results;
  }

  async deleteProductInventory(productId: string): Promise<boolean> {
    const inventoryItems = Array.from(this.inventory.entries()).filter(
      ([, item]) => item.productId === productId
    );
    
    for (const [id] of inventoryItems) {
      this.inventory.delete(id);
    }
    
    return true;
  }

  // Sales, Returns, Expenses, Purchases - Similar implementation
  async getSales(storeType?: string): Promise<SaleWithItems[]> {
    // Implementation for sales...
    return [];
  }

  async getSaleById(id: string): Promise<SaleWithItems | undefined> {
    return undefined;
  }

  async createSale(insertSale: InsertSale, items: InsertSaleItem[]): Promise<SaleWithItems> {
    throw new Error("Not implemented");
  }

  async getSalesByDateRange(startDate: Date, endDate: Date, storeType?: string): Promise<SaleWithItems[]> {
    return [];
  }

  async getReturns(storeType?: string): Promise<ReturnWithItems[]> {
    return [];
  }

  async getReturnById(id: string): Promise<ReturnWithItems | undefined> {
    return undefined;
  }

  async createReturn(insertReturn: InsertReturn, items: InsertReturnItem[]): Promise<ReturnWithItems> {
    throw new Error("Not implemented");
  }

  async getExpenses(storeType?: string): Promise<Expense[]> {
    return [];
  }

  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    throw new Error("Not implemented");
  }

  async getExpensesByDateRange(startDate: Date, endDate: Date, storeType?: string): Promise<Expense[]> {
    return [];
  }

  async getPurchases(storeType?: string): Promise<Purchase[]> {
    return [];
  }

  async createPurchase(insertPurchase: InsertPurchase): Promise<Purchase> {
    throw new Error("Not implemented");
  }

  async getPurchasesByDateRange(startDate: Date, endDate: Date, storeType?: string): Promise<Purchase[]> {
    return [];
  }

  async getDashboardStats(storeType?: string): Promise<{
    totalProducts: number;
    todaySales: number;
    outOfStockCount: number;
    onlineOrdersCount: number;
  }> {
    const products = await this.getProducts(storeType);
    const totalProducts = products.length;
    const outOfStockCount = products.filter(p => p.status === 'out-of-stock').length;

    return {
      totalProducts,
      todaySales: 0,
      outOfStockCount,
      onlineOrdersCount: 0,
    };
  }
}

// Export Firebase storage as primary, with MemStorage as fallback
let storage: IStorage;
try {
  storage = new FirebaseStorage();
} catch (error) {
  console.warn("Failed to initialize Firebase storage, falling back to memory storage:", error);
  storage = new MemStorage();
}

export { storage };