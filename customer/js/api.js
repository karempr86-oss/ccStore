export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  let response;
  try {
    response = await fetch(`/api${path}`, { ...options, headers });
  } catch {
    throw new Error("تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت وحاول مجددًا.");
  }
  if (response.status === 204) return null;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || "تعذر إكمال الطلب. تحقق من اتصالك وحاول مجددًا.");
    error.status = response.status;
    throw error;
  }
  return body;
}

export function money(value) {
  const amount = Number(value);
  return `EGP ${new Intl.NumberFormat("en-EG", { maximumFractionDigits: 2 }).format(Number.isFinite(amount) ? amount : 0)}`;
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
  window.setTimeout(() => node.remove(), 3400);
}

export function getCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem("cc-store-cart") || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) =>
      item && typeof item.id === "string" && Number.isInteger(item.quantity) && item.quantity > 0) : [];
  } catch {
    return [];
  }
}

export function setCart(cart) {
  localStorage.setItem("cc-store-cart", JSON.stringify(cart));
  updateCartCount();
  document.dispatchEvent(new Event("cc:cart-updated"));
}

export function updateCartCount() {
  const total = getCart().reduce((sum, item) => sum + item.quantity, 0);
  document.querySelectorAll("[data-cart-count]").forEach((el) => { el.textContent = String(total); });
  const count = document.querySelector("#cartCount");
  if (count) count.textContent = String(total);
}

export function addToCart(product, quantity = 1) {
  const cart = getCart();
  const found = cart.find((item) => item.id === product.id);
  if (found) found.quantity = Math.min(50, found.quantity + quantity);
  else cart.push({ id: product.id, quantity: Math.min(50, quantity) });
  setCart(cart);
  toast("أُضيف المنتج إلى سلتك.");
}

export function productCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";
  const imageWrap = document.createElement("div");
  imageWrap.className = "product-image";
  const imageLink = document.createElement("a");
  imageLink.href = `/product-details.html?id=${encodeURIComponent(product.id)}`;
  imageLink.setAttribute("aria-label", `عرض ${product.name}`);
  const image = document.createElement("img");
  image.src = product.imageUrl;
  image.alt = product.name;
  image.loading = "lazy";
  imageLink.append(image);
  imageWrap.append(imageLink);
  const quickAdd = document.createElement("button");
  quickAdd.className = "quick-add";
  quickAdd.type = "button";
  quickAdd.textContent = "+ أضف للسلة";
  quickAdd.disabled = Number(product.stock) < 1;
  quickAdd.addEventListener("click", () => addToCart(product));
  imageWrap.append(quickAdd);
  const info = document.createElement("div");
  info.className = "product-info";
  const category = document.createElement("div");
  category.className = "product-category";
  category.textContent = product.category;
  const titleLink = document.createElement("a");
  titleLink.href = imageLink.href;
  const title = document.createElement("h3");
  title.dir = "auto";
  title.textContent = product.name;
  titleLink.append(title);
  info.append(category, titleLink);
  const bottom = document.createElement("div");
  bottom.className = "product-bottom";
  const price = document.createElement("strong");
  price.textContent = money(product.price);
  const add = document.createElement("button");
  add.className = "add-btn";
  add.type = "button";
  add.setAttribute("aria-label", `أضف ${product.name} إلى السلة`);
  add.textContent = "+";
  add.disabled = Number(product.stock) < 1;
  add.addEventListener("click", () => addToCart(product));
  bottom.append(price, add);
  info.append(bottom);
  card.append(imageWrap, info);
  return card;
}

export function renderSkeletons(target, count = 4) {
  target.replaceChildren(...Array.from({ length: count }, () => {
    const card = document.createElement("div");
    card.className = "skeleton skeleton-card";
    const block = document.createElement("div");
    block.className = "skeleton-block";
    const line = document.createElement("div");
    line.className = "skeleton-line";
    const short = document.createElement("div");
    short.className = "skeleton-line short";
    card.append(block, line, short);
    return card;
  }));
}

export function emptyState(message, actionText = "تصفّح المنتجات", href = "/products.html") {
  const section = document.createElement("div");
  section.className = "empty-state";
  const icon = document.createElement("div");
  icon.className = "empty-symbol";
  icon.textContent = "◇";
  const title = document.createElement("h2");
  title.textContent = message;
  const p = document.createElement("p");
  p.textContent = "استعرض إكسسوارات الكمبيوتر ومكوناته المتاحة في المتجر.";
  const link = document.createElement("a");
  link.className = "primary-btn";
  link.href = href;
  link.textContent = actionText;
  section.append(icon, title, p, link);
  return section;
}

document.addEventListener("DOMContentLoaded", updateCartCount);
