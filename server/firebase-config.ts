import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

// Get current directory in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Online store Firebase configuration (laroza-c6ef4)
const onlineConfig = JSON.parse(
  readFileSync(join(__dirname, 'firebase-online-config.json'), 'utf8')
);

// Boutique store Firebase configuration (larozastoredata)  
const boutiqueConfig = JSON.parse(
  readFileSync(join(__dirname, 'firebase-boutique-config.json'), 'utf8')
);

// Initialize Firebase apps for both stores
let boutiqueApp: admin.app.App | null = null;
let boutiqueDatabase: admin.database.Database | null = null;

let onlineApp: admin.app.App | null = null;
let onlineDatabase: admin.database.Database | null = null;

// Initialize Firebase apps
try {
  // Initialize Boutique app
  if (!admin.apps.find(app => app?.name === 'boutique')) {
    boutiqueApp = admin.initializeApp({
      credential: admin.credential.cert(boutiqueConfig as admin.ServiceAccount),
      databaseURL: `https://${boutiqueConfig.project_id}-default-rtdb.firebaseio.com/`,
    }, 'boutique');
    
    boutiqueDatabase = boutiqueApp.database();
    console.log('✅ Firebase Boutique initialized successfully');
  }

  // Initialize Online app
  if (!admin.apps.find(app => app?.name === 'online')) {
    onlineApp = admin.initializeApp({
      credential: admin.credential.cert(onlineConfig as admin.ServiceAccount),
      databaseURL: `https://${onlineConfig.project_id}-default-rtdb.firebaseio.com/`,
    }, 'online');
    
    onlineDatabase = onlineApp.database();
    console.log('✅ Firebase Online initialized successfully');
  }
} catch (error) {
  console.error('❌ Firebase initialization failed:', error);
  console.log('🔧 Falling back to memory storage for development');
}

// Export database instances based on store type
export function getFirebaseApp(storeType: 'online' | 'boutique') {
  return storeType === 'online' ? onlineApp : boutiqueApp;
}

export function getRealtimeDb(storeType: 'online' | 'boutique') {
  return storeType === 'online' ? onlineDatabase : boutiqueDatabase;
}

// Export individual instances
export { boutiqueDatabase, onlineDatabase, boutiqueApp, onlineApp };