window.PA_FIREBASE_CONFIG = {
  apiKey: "AIzaSyDge1Y5_XTiTcoOfHqMrf6ME3AlU4YlLvI",
  authDomain: "radelwish-mania.firebaseapp.com",
  databaseURL: "https://radelwish-mania-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "radelwish-mania",
  storageBucket: "radelwish-mania.firebasestorage.app",
  messagingSenderId: "514086265223",
  appId: "1:514086265223:web:bf301c9c858d5673dd3322",
  measurementId: "G-V9C0D17S94"
};

window.FIREBASE_CONFIG = window.PA_FIREBASE_CONFIG;

window.PA_CONFIG = {
  firebaseConfig: window.PA_FIREBASE_CONFIG,
  googleClientId: "514086265223-b1227b63767336110858.apps.googleusercontent.com"
};

// Disamakan dengan js/net.js (yang membaca window.PA_NET)
window.PA_NET = {
  databaseURL: window.PA_FIREBASE_CONFIG.databaseURL,
  apiKey: window.PA_FIREBASE_CONFIG.apiKey,
  authMode: "anon",
  googleClientId: window.PA_CONFIG.googleClientId
};
