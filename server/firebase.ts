// server/firebase.ts
import admin from "firebase-admin";

// وظيفة لتحويل بيانات الاعتماد من متغير البيئة
function getServiceAccount(credentialsEnvVar: string) {
  const credentials = process.env[credentialsEnvVar];
  if (!credentials) {
    throw new Error(`${credentialsEnvVar} missing`);
  }
  return JSON.parse(credentials);
}

// إعداد Firebase للمتجر (البوتيك)
let storeApp: admin.app.App;
let storeDB: admin.database.Database;

try {
  const storeCredentials = getServiceAccount('FIREBASE_STORE_CREDENTIALS');
  storeApp = admin.initializeApp({
    credential: admin.credential.cert(storeCredentials),
    databaseURL: `https://${storeCredentials.project_id}-default-rtdb.firebaseio.com/`
  }, 'store');
  storeDB = storeApp.database();
  console.log('✅ Firebase Store (Boutique) initialized successfully');
} catch (error) {
  console.error('❌ Failed to initialize Firebase Store:', error);
  throw error;
}

// إعداد Firebase للأونلاين
let onlineApp: admin.app.App;
let onlineDB: admin.database.Database;

try {
  const onlineCredentials = getServiceAccount('FIREBASE_ONLINE_CREDENTIALS');
  onlineApp = admin.initializeApp({
    credential: admin.credential.cert(onlineCredentials),
    databaseURL: `https://${onlineCredentials.project_id}-default-rtdb.firebaseio.com/`
  }, 'online');
  onlineDB = onlineApp.database();
  console.log('✅ Firebase Online initialized successfully');
} catch (error) {
  console.error('❌ Failed to initialize Firebase Online:', error);
  throw error;
}

export { storeDB, onlineDB };