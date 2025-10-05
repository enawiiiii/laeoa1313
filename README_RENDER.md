Deployment on Render (project prepared)

1. Push the full repository to GitHub (everything in this ZIP).
2. On Render, create a new Web Service and link the GitHub repo.
   - Root Directory: server/
   - Build Command: npm install && npm run build
   - Start Command: npm start
3. In Render Dashboard -> Environment, add the following variables:
   - FIREBASE_BOUTIQUE_CREDENTIALS = <entire STORE.json content, as single-line JSON string>
   - FIREBASE_ONLINE_CREDENTIALS = <entire ONLINE.json content, as single-line JSON string>
   - (optional) VITE_* entries if you prefer not to rely on .env
4. Deploy. The single Render service will serve both API and React frontend.
5. Test endpoints:
   - /api/store/products
   - /api/online/products
   - /api/store/stats
   - /api/online/stats
