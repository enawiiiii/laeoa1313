// server/firebase-storage.ts
import { storeDB, onlineDB } from "./firebase";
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
  type ReturnWithItems
} from "@shared/schema";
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

export class FirebaseStorage implements IStorage {
  
  private getDatabase(storeType: string) {
    return storeType === 'boutique' ? storeDB : onlineDB;
  }

  // Products
  async getProducts(storeType?: string): Promise<ProductWithInventory[]> {
    try {
      const databases = storeType ? [this.getDatabase(storeType)] : [storeDB, onlineDB];
      const allProducts: ProductWithInventory[] = [];

      for (const db of databases) {
        const snapshot = await db.ref('products').once('value');
        const productsData = snapshot.val() || {};
        
        for (const [id, productData] of Object.entries(productsData)) {
          const product = productData as Product;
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

          allProducts.push({
            ...product,
            inventory,
            totalQuantity,
            status,
          } as ProductWithInventory);
        }
      }

      return allProducts;
    } catch (error) {
      console.error('Error getting products:', error);
      return [];
    }
  }

  async getProductById(id: string, storeType?: string): Promise<ProductWithInventory | undefined> {
    try {
      const databases = storeType ? [this.getDatabase(storeType)] : [storeDB, onlineDB];
      
      for (const db of databases) {
        const snapshot = await db.ref(`products/${id}`).once('value');
        if (snapshot.exists()) {
          const product = snapshot.val() as Product;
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
      }
      return undefined;
    } catch (error) {
      console.error('Error getting product by ID:', error);
      return undefined;
    }
  }

  async getProductByModelNumber(modelNumber: string): Promise<Product | undefined> {
    try {
      // البحث في كلا قاعدتي البيانات
      const storeSnapshot = await storeDB.ref('products').orderByChild('modelNumber').equalTo(modelNumber).once('value');
      if (storeSnapshot.exists()) {
        const products = storeSnapshot.val();
        const productId = Object.keys(products)[0];
        return products[productId];
      }

      const onlineSnapshot = await onlineDB.ref('products').orderByChild('modelNumber').equalTo(modelNumber).once('value');
      if (onlineSnapshot.exists()) {
        const products = onlineSnapshot.val();
        const productId = Object.keys(products)[0];
        return products[productId];
      }

      return undefined;
    } catch (error) {
      console.error('Error getting product by model number:', error);
      return undefined;
    }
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

    try {
      // حفظ المنتج في كلا قاعدتي البيانات
      await storeDB.ref(`products/${id}`).set(product);
      await onlineDB.ref(`products/${id}`).set(product);
      return product;
    } catch (error) {
      console.error('Error creating product:', error);
      throw error;
    }
  }

  async updateProduct(id: string, updateData: Partial<InsertProduct>): Promise<Product | undefined> {
    try {
      // تحديث في كلا قاعدتي البيانات
      await storeDB.ref(`products/${id}`).update(updateData);
      await onlineDB.ref(`products/${id}`).update(updateData);
      
      // الحصول على المنتج المحدث
      const snapshot = await storeDB.ref(`products/${id}`).once('value');
      return snapshot.exists() ? snapshot.val() : undefined;
    } catch (error) {
      console.error('Error updating product:', error);
      return undefined;
    }
  }

  async deleteProduct(id: string): Promise<boolean> {
    try {
      // حذف من كلا قاعدتي البيانات
      await storeDB.ref(`products/${id}`).remove();
      await onlineDB.ref(`products/${id}`).remove();
      
      // حذف المخزون المرتبط
      await this.deleteProductInventory(id);
      return true;
    } catch (error) {
      console.error('Error deleting product:', error);
      return false;
    }
  }

  // Product Inventory
  async getProductInventory(productId: string, storeType: string): Promise<ProductInventory[]> {
    try {
      const db = this.getDatabase(storeType);
      const snapshot = await db.ref('inventory').orderByChild('productId').equalTo(productId).once('value');
      
      if (!snapshot.exists()) return [];
      
      const inventoryData = snapshot.val();
      return Object.values(inventoryData).filter((item: any) => item.storeType === storeType) as ProductInventory[];
    } catch (error) {
      console.error('Error getting product inventory:', error);
      return [];
    }
  }

  async getAllProductInventory(productId: string): Promise<ProductInventory[]> {
    try {
      const storeInventory = await this.getProductInventory(productId, 'boutique');
      const onlineInventory = await this.getProductInventory(productId, 'online');
      return [...storeInventory, ...onlineInventory];
    } catch (error) {
      console.error('Error getting all product inventory:', error);
      return [];
    }
  }

  async updateInventory(productId: string, storeType: string, color: string, size: string, quantity: number): Promise<ProductInventory> {
    try {
      const db = this.getDatabase(storeType);
      
      // البحث عن العنصر الموجود
      const snapshot = await db.ref('inventory').orderByChild('productId').equalTo(productId).once('value');
      let existingItem: ProductInventory | undefined;
      let existingKey: string | undefined;

      if (snapshot.exists()) {
        const inventoryData = snapshot.val();
        for (const [key, item] of Object.entries(inventoryData)) {
          const inventoryItem = item as ProductInventory;
          if (inventoryItem.storeType === storeType && inventoryItem.color === color && inventoryItem.size === size) {
            existingItem = inventoryItem;
            existingKey = key;
            break;
          }
        }
      }

      if (existingItem && existingKey) {
        // تحديث العنصر الموجود
        existingItem.quantity = quantity;
        await db.ref(`inventory/${existingKey}`).update({ quantity });
        return existingItem;
      } else {
        // إنشاء عنصر جديد
        const id = randomUUID();
        const newItem: ProductInventory = {
          id,
          productId,
          storeType,
          color,
          size,
          quantity,
        };
        await db.ref(`inventory/${id}`).set(newItem);
        return newItem;
      }
    } catch (error) {
      console.error('Error updating inventory:', error);
      throw error;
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
    try {
      // حذف من كلا قاعدتي البيانات
      const databases = [storeDB, onlineDB];
      
      for (const db of databases) {
        const snapshot = await db.ref('inventory').orderByChild('productId').equalTo(productId).once('value');
        if (snapshot.exists()) {
          const inventoryData = snapshot.val();
          const updates: any = {};
          
          for (const key of Object.keys(inventoryData)) {
            updates[key] = null;
          }
          
          await db.ref('inventory').update(updates);
        }
      }
      return true;
    } catch (error) {
      console.error('Error deleting product inventory:', error);
      return false;
    }
  }

  // Sales
  async getSales(storeType?: string): Promise<SaleWithItems[]> {
    try {
      const databases = storeType ? [this.getDatabase(storeType)] : [storeDB, onlineDB];
      const allSales: SaleWithItems[] = [];

      for (const db of databases) {
        const salesSnapshot = await db.ref('sales').once('value');
        if (salesSnapshot.exists()) {
          const salesData = salesSnapshot.val();
          
          for (const [saleId, saleData] of Object.entries(salesData)) {
            const sale = saleData as Sale;
            if (!storeType || sale.storeType === storeType) {
              // الحصول على عناصر البيع
              const itemsSnapshot = await db.ref('saleItems').orderByChild('saleId').equalTo(saleId).once('value');
              let items: any[] = [];
              
              if (itemsSnapshot.exists()) {
                const itemsData = itemsSnapshot.val();
                items = await Promise.all(
                  Object.values(itemsData).map(async (item: any) => {
                    const productSnapshot = await db.ref(`products/${item.productId}`).once('value');
                    return {
                      ...item,
                      product: productSnapshot.val(),
                    };
                  })
                );
              }

              allSales.push({
                ...sale,
                items,
              } as SaleWithItems);
            }
          }
        }
      }

      return allSales;
    } catch (error) {
      console.error('Error getting sales:', error);
      return [];
    }
  }

  async getSaleById(id: string): Promise<SaleWithItems | undefined> {
    try {
      const databases = [storeDB, onlineDB];
      
      for (const db of databases) {
        const snapshot = await db.ref(`sales/${id}`).once('value');
        if (snapshot.exists()) {
          const sale = snapshot.val() as Sale;
          
          // الحصول على عناصر البيع
          const itemsSnapshot = await db.ref('saleItems').orderByChild('saleId').equalTo(id).once('value');
          let items: any[] = [];
          
          if (itemsSnapshot.exists()) {
            const itemsData = itemsSnapshot.val();
            items = await Promise.all(
              Object.values(itemsData).map(async (item: any) => {
                const productSnapshot = await db.ref(`products/${item.productId}`).once('value');
                return {
                  ...item,
                  product: productSnapshot.val(),
                };
              })
            );
          }

          return {
            ...sale,
            items,
          } as SaleWithItems;
        }
      }
      return undefined;
    } catch (error) {
      console.error('Error getting sale by ID:', error);
      return undefined;
    }
  }

  async createSale(insertSale: InsertSale, items: InsertSaleItem[]): Promise<SaleWithItems> {
    const saleId = randomUUID();
    const invoiceNumber = `INV-${Date.now()}`;
    const db = this.getDatabase(insertSale.storeType);
    
    const sale: Sale = {
      ...insertSale,
      id: saleId,
      invoiceNumber,
      trackingNumber: insertSale.trackingNumber || null,
      fees: insertSale.fees || "0",
      orderStatus: insertSale.orderStatus ?? null,
      createdAt: new Date(),
    };

    try {
      // حفظ البيع
      await db.ref(`sales/${saleId}`).set(sale);

      // حفظ عناصر البيع وتحديث المخزون
      const saleItemsWithProducts = [];
      for (const item of items) {
        const saleItemId = randomUUID();
        const saleItem: SaleItem = {
          ...item,
          id: saleItemId,
          saleId,
        };
        
        await db.ref(`saleItems/${saleItemId}`).set(saleItem);
        
        // تحديث المخزون (تقليل الكمية)
        await this.decreaseInventory(db, item.productId, insertSale.storeType, item.color, item.size, item.quantity);
        
        // إضافة بيانات المنتج
        const productSnapshot = await db.ref(`products/${item.productId}`).once('value');
        saleItemsWithProducts.push({
          ...saleItem,
          product: productSnapshot.val(),
        });
      }

      return {
        ...sale,
        items: saleItemsWithProducts,
      } as SaleWithItems;
    } catch (error) {
      console.error('Error creating sale:', error);
      throw error;
    }
  }

  private async decreaseInventory(db: any, productId: string, storeType: string, color: string, size: string, quantity: number) {
    const snapshot = await db.ref('inventory').orderByChild('productId').equalTo(productId).once('value');
    
    if (snapshot.exists()) {
      const inventoryData = snapshot.val();
      for (const [key, item] of Object.entries(inventoryData)) {
        const inventoryItem = item as ProductInventory;
        if (inventoryItem.storeType === storeType && inventoryItem.color === color && inventoryItem.size === size) {
          if (inventoryItem.quantity >= quantity) {
            await db.ref(`inventory/${key}`).update({ 
              quantity: inventoryItem.quantity - quantity 
            });
          }
          break;
        }
      }
    }
  }

  async getSalesByDateRange(startDate: Date, endDate: Date, storeType?: string): Promise<SaleWithItems[]> {
    const allSales = await this.getSales(storeType);
    return allSales.filter(sale => {
      const saleDate = new Date((sale as any).createdAt);
      return saleDate >= startDate && saleDate <= endDate;
    });
  }

  // Returns - Similar implementation pattern
  async getReturns(storeType?: string): Promise<ReturnWithItems[]> {
    // Implementation similar to getSales
    return [];
  }

  async getReturnById(id: string): Promise<ReturnWithItems | undefined> {
    // Implementation similar to getSaleById
    return undefined;
  }

  async createReturn(insertReturn: InsertReturn, items: InsertReturnItem[]): Promise<ReturnWithItems> {
    // Implementation similar to createSale
    throw new Error("Not implemented yet");
  }

  // Expenses
  async getExpenses(storeType?: string): Promise<Expense[]> {
    try {
      const databases = storeType ? [this.getDatabase(storeType)] : [storeDB, onlineDB];
      const allExpenses: Expense[] = [];

      for (const db of databases) {
        const snapshot = await db.ref('expenses').once('value');
        if (snapshot.exists()) {
          const expensesData = snapshot.val();
          for (const expense of Object.values(expensesData)) {
            const expenseData = expense as Expense;
            if (!storeType || expenseData.storeType === storeType) {
              allExpenses.push(expenseData);
            }
          }
        }
      }

      return allExpenses;
    } catch (error) {
      console.error('Error getting expenses:', error);
      return [];
    }
  }

  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    const id = randomUUID();
    const db = this.getDatabase(insertExpense.storeType);
    
    const expense: Expense = {
      ...insertExpense,
      id,
      date: insertExpense.date || new Date(),
    };

    try {
      await db.ref(`expenses/${id}`).set(expense);
      return expense;
    } catch (error) {
      console.error('Error creating expense:', error);
      throw error;
    }
  }

  async getExpensesByDateRange(startDate: Date, endDate: Date, storeType?: string): Promise<Expense[]> {
    const allExpenses = await this.getExpenses(storeType);
    return allExpenses.filter(expense => {
      const expenseDate = new Date(expense.date);
      return expenseDate >= startDate && expenseDate <= endDate;
    });
  }

  // Purchases
  async getPurchases(storeType?: string): Promise<Purchase[]> {
    try {
      const databases = storeType ? [this.getDatabase(storeType)] : [storeDB, onlineDB];
      const allPurchases: Purchase[] = [];

      for (const db of databases) {
        const snapshot = await db.ref('purchases').once('value');
        if (snapshot.exists()) {
          const purchasesData = snapshot.val();
          for (const purchase of Object.values(purchasesData)) {
            const purchaseData = purchase as Purchase;
            if (!storeType || purchaseData.storeType === storeType) {
              allPurchases.push(purchaseData);
            }
          }
        }
      }

      return allPurchases;
    } catch (error) {
      console.error('Error getting purchases:', error);
      return [];
    }
  }

  async createPurchase(insertPurchase: InsertPurchase): Promise<Purchase> {
    const id = randomUUID();
    const db = this.getDatabase(insertPurchase.storeType);
    
    const purchase: Purchase = {
      ...insertPurchase,
      id,
      date: insertPurchase.date || new Date(),
    };

    try {
      await db.ref(`purchases/${id}`).set(purchase);
      return purchase;
    } catch (error) {
      console.error('Error creating purchase:', error);
      throw error;
    }
  }

  async getPurchasesByDateRange(startDate: Date, endDate: Date, storeType?: string): Promise<Purchase[]> {
    const allPurchases = await this.getPurchases(storeType);
    return allPurchases.filter(purchase => {
      const purchaseDate = new Date(purchase.date);
      return purchaseDate >= startDate && purchaseDate <= endDate;
    });
  }

  // Analytics
  async getDashboardStats(storeType?: string): Promise<{
    totalProducts: number;
    todaySales: number;
    outOfStockCount: number;
    onlineOrdersCount: number;
  }> {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const products = await this.getProducts(storeType);
      const sales = await this.getSalesByDateRange(today, new Date(), storeType);
      
      const totalProducts = products.length;
      const todaySales = sales.reduce((sum, sale) => sum + parseFloat((sale as any).total), 0);
      const outOfStockCount = products.filter(p => p.status === 'out-of-stock').length;
      const onlineOrdersCount = sales.filter(s => (s as any).channel === 'online').length;

      return {
        totalProducts,
        todaySales,
        outOfStockCount,
        onlineOrdersCount,
      };
    } catch (error) {
      console.error('Error getting dashboard stats:', error);
      return {
        totalProducts: 0,
        todaySales: 0,
        outOfStockCount: 0,
        onlineOrdersCount: 0,
      };
    }
  }
}