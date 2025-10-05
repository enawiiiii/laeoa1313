import { useQuery } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import ProductTable from "@/components/products/product-table";
import AddProductModal from "@/components/products/add-product-modal";
import { useState } from "react";
import { useStore } from "@/context/store-context";

export default function Inventory() {
  const { storeType } = useStore();
  const [showAddProduct, setShowAddProduct] = useState(false);

  const { data: products, isLoading } = useQuery({
    queryKey: ["/api/products", storeType],
    queryFn: async () => {
      const response = await fetch(`/api/products?storeType=${storeType}`);
      if (!response.ok) {
        throw new Error('Failed to fetch products');
      }
      return response.json();
    },
  });

  const productsArray = (products as any) || [];

  // نص ديناميكي بناءً على نوع المتجر
  const storeTypeText = storeType === 'online' ? 'الأونلاين' : 'البوتيك';
  const headerTitle = `إدارة المخزون - ${storeTypeText}`;
  const headerSubtitle = `إدارة المنتجات والمخزون لمتجر ${storeTypeText}`;
  const buttonText = `إضافة منتج ${storeTypeText}`;

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <Header title={headerTitle} subtitle={headerSubtitle} />
        
        <div className="p-6 overflow-y-auto h-full">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">جدول منتجات {storeTypeText}</h2>
            <button 
              onClick={() => setShowAddProduct(true)}
              className={`px-6 py-3 rounded-lg transition-colors text-white font-medium ${
                storeType === 'online' 
                  ? 'bg-blue-600 hover:bg-blue-700' 
                  : 'bg-purple-600 hover:bg-purple-700'
              }`}
              data-testid={`button-add-product-${storeType}`}
            >
              {buttonText}
            </button>
          </div>

          <ProductTable products={productsArray} isLoading={isLoading} storeType={storeType} />
        </div>
      </main>

      {showAddProduct && (
        <AddProductModal onClose={() => setShowAddProduct(false)} storeType={storeType} />
      )}
    </div>
  );
}
