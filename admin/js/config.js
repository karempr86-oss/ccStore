// Public frontend configuration. These are URLs, never credentials or API keys.
window.CC_STORE_CONFIG = Object.freeze({
  apiBaseUrl: "", // Example: "https://cc-store-api.onrender.com"
  storeUrl: ""    // Example: "https://ccstore-customer.vercel.app"
});

document.querySelectorAll("[data-store-link]").forEach((link) => {
  if (window.CC_STORE_CONFIG.storeUrl) {
    link.href = window.CC_STORE_CONFIG.storeUrl.replace(/\/+$/, "") + "/";
  } else if (!link.classList.contains("brand")) {
    link.hidden = true;
  } else {
    link.href = "./index.html";
  }
});
