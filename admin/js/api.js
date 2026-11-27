import { authHeaders, logout } from "./auth.js";

const API_BASE = String(window.CC_STORE_CONFIG?.apiBaseUrl || "").replace(/\/+$/, "");

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.auth !== false) {
    try {
      Object.entries(await authHeaders()).forEach(([key, value]) => headers.set(key, value));
    } catch (error) {
      if (error.message.includes("انتهت صلاحية")) {
        await logout();
        location.href = "./index.html";
      }
      throw error;
    }
  }
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  let response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, { ...options, headers });
  } catch {
    throw new Error("تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت وحاول مجددًا.");
  }
  if (response.status === 401) {
    await logout().catch(() => {});
    location.href = "./index.html";
    throw new Error("انتهت صلاحية الجلسة. سجّل الدخول مجددًا.");
  }
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || "تعذر تنفيذ العملية. تحقق من اتصالك.");
    error.status = response.status;
    throw error;
  }
  return body;
}

export async function requireAdmin() {
  try {
    return await api("/admin/session");
  } catch (error) {
    if (error.message.includes("انتهت صلاحية") || error.message.includes("ليس لديك صلاحية")) {
      location.href = "./index.html";
    }
    throw error;
  }
}

export function toast(message, type = "success") {
  let region = document.querySelector(".toast-region");
  if (!region) {
    region = document.createElement("div");
    region.className = "toast-region";
    region.setAttribute("aria-live", "polite");
    document.body.append(region);
  }
  const node = document.createElement("div");
  node.className = `toast${type === "error" ? " error" : ""}`;
  node.textContent = message;
  region.append(node);
  setTimeout(() => node.remove(), 3500);
}

export function money(value) {
  const amount = Number(value);
  return `EGP ${new Intl.NumberFormat("en-EG", { maximumFractionDigits: 2 }).format(Number.isFinite(amount) ? amount : 0)}`;
}

export const statuses = ["Pending", "Confirmed", "Preparing", "Shipped", "Completed", "Cancelled"];
export function statusClass(status) { return String(status || "").toLowerCase(); }
