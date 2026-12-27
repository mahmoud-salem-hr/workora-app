window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyBiGFMnms10_suHXVwwWaVn6GxIcudafnk",
  authDomain: "attendance-app-staging-hr.firebaseapp.com",
  projectId: "attendance-app-staging-hr",
  storageBucket: "attendance-app-staging-hr.firebasestorage.app",
  messagingSenderId: "832093836040",
  appId: "1:832093836040:web:5d8ec505717e221cee52bd"
};
// Backend flag (workora56): true = sensitive ops go through deployed Cloudflare
// Backend; Firestore Rules deny direct client writes for those ops (Backend-only).
// Owner UI unchanged either way; owner never sees Backend.
window.WORKORA_USE_BACKEND = true;
// Backend URL, e.g. "https://workora-backend-staging.<subdomain>.workers.dev" (Cloudflare)
// Empty = use Cloud Functions callable path instead.
window.WORKORA_BACKEND_URL = "https://workora-backend-staging.mahmoudmbsalem.workers.dev";
