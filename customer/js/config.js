// Public frontend configuration. Set these URLs after deploying the API and admin site.
window.CC_STORE_CONFIG = Object.freeze({
  apiBaseUrl: "", // Example: "https://cc-store-api.onrender.com"
  adminUrl: ""    // Example: "https://ccstore-admin.vercel.app"
});

document.querySelectorAll("[data-admin-link]").forEach((link) => {
  if (window.CC_STORE_CONFIG.adminUrl) {
    link.href = window.CC_STORE_CONFIG.adminUrl.replace(/\/+$/, "") + "/";
  } else {
    link.hidden = true;
  }
});
