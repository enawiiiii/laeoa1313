import type { Express } from "express";
import { storeDB, onlineDB } from "./firebase";

export function registerSimpleRoutes(app: Express) {
  app.get('/api/store/products', async (req, res) => {
    try {
      const ref = storeDB.ref('products');
      const snap = await ref.once('value');
      const data = snap.val() || {};
      const arr = Object.keys(data).map(id => ({ id, ...data[id] }));
      res.json(arr);
    } catch (err) {
      console.error('store/products error', err);
      res.status(500).json({ message: 'Failed to fetch store products' });
    }
  });

  app.get('/api/online/products', async (req, res) => {
    try {
      const ref = onlineDB.ref('products');
      const snap = await ref.once('value');
      const data = snap.val() || {};
      const arr = Object.keys(data).map(id => ({ id, ...data[id] }));
      res.json(arr);
    } catch (err) {
      console.error('online/products error', err);
      res.status(500).json({ message: 'Failed to fetch online products' });
    }
  });

  app.get('/api/store/stats', async (req, res) => {
    try {
      const pSnap = await storeDB.ref('products').once('value');
      const products = pSnap.val() || {};
      const totalProducts = Object.keys(products).length;
      const salesSnap = await storeDB.ref('sales').once('value');
      const sales = salesSnap.val() || {};
      const totalSales = Object.keys(sales).length;
      res.json({ totalProducts, totalSales });
    } catch (err) {
      console.error('store/stats error', err);
      res.status(500).json({ message: 'Failed to fetch store stats' });
    }
  });

  app.get('/api/online/stats', async (req, res) => {
    try {
      const pSnap = await onlineDB.ref('products').once('value');
      const products = pSnap.val() || {};
      const totalProducts = Object.keys(products).length;
      const salesSnap = await onlineDB.ref('sales').once('value');
      const sales = salesSnap.val() || {};
      const totalSales = Object.keys(sales).length;
      res.json({ totalProducts, totalSales });
    } catch (err) {
      console.error('online/stats error', err);
      res.status(500).json({ message: 'Failed to fetch online stats' });
    }
  });
}
