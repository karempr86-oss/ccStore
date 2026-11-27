import { api, getCart, money, setCart, toast, updateCartCount } from "./api.js";

const cartButton = document.querySelector("#cartBtn");
const menuButton = document.querySelector("#menuBtn");
const nav = document.querySelector("#nav");

const backdrop = document.createElement("div");
backdrop.className = "cart-backdrop";
backdrop.id = "cartBackdrop";
backdrop.setAttribute("aria-hidden", "true");

const drawer = document.createElement("aside");
drawer.className = "cart-drawer";
drawer.id = "cartDrawer";
drawer.setAttribute("role", "dialog");
drawer.setAttribute("aria-modal", "true");
drawer.setAttribute("aria-label", "سلة التسوق");
drawer.setAttribute("aria-hidden", "true");
drawer.innerHTML = `
  <div class="cart-header">
    <h2>سلة التسوق 🛒</h2>
    <button id="closeCart" type="button" aria-label="إغلاق السلة">✕</button>
  </div>
  <div id="cartItems" class="cart-items" aria-live="polite"></div>
  <div class="cart-footer">
    <div class="total"><span>الإجمالي</span><strong id="cartTotal">EGP 0</strong></div>
    <a class="checkout-btn" id="checkoutBtn" href="/checkout.html">متابعة إلى إتمام الطلب</a>
  </div>
`;
document.body.append(backdrop, drawer);

const cartItems = drawer.querySelector("#cartItems");
const cartTotal = drawer.querySelector("#cartTotal");
let rendering = false;

function closeDrawer() {
  backdrop.classList.remove("show");
  drawer.classList.remove("show");
  backdrop.setAttribute("aria-hidden", "true");
  drawer.setAttribute("aria-hidden", "true");
}

async function renderDrawer() {
  if (rendering) return;
  rendering = true;
  const cart = getCart();
  cartItems.replaceChildren();
  cartTotal.textContent = money(0);

  if (!cart.length) {
    const empty = document.createElement("p");
    empty.className = "drawer-empty";
    empty.textContent = "سلتك فارغة حاليًا.";
    cartItems.append(empty);
    rendering = false;
    return;
  }

  const loading = document.createElement("p");
  loading.className = "drawer-empty";
  loading.textContent = "جارٍ تحميل السلة…";
  cartItems.append(loading);

  try {
    const entries = await Promise.all(cart.map(async (item) => {
      try {
        return { item, product: await api(`/products/${encodeURIComponent(item.id)}`) };
      } catch (error) {
        if (error.status === 404) return { item, error };
        throw error;
      }
    }));
    const valid = entries.filter((entry) => entry.product);
    const total = valid.reduce((sum, { item, product }) => sum + product.price * item.quantity, 0);
    cartTotal.textContent = money(total);

    const rows = entries.map(({ item, product }) => {
      const row = document.createElement("article");
      row.className = "cart-item";
      if (product) {
        const image = document.createElement("img");
        image.src = product.imageUrl;
        image.alt = product.name;
        image.loading = "lazy";
        const details = document.createElement("div");
        const name = document.createElement("h4");
        name.dir = "auto";
        name.textContent = product.name;
        const price = document.createElement("p");
        price.textContent = `${money(product.price)} × ${item.quantity}`;
        details.append(name, price);
        row.append(image, details);
      } else {
        const unavailable = document.createElement("p");
        unavailable.textContent = "أصبح هذا المنتج غير متاح.";
        row.append(unavailable);
      }
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "remove-btn";
      remove.textContent = "حذف";
      remove.setAttribute("aria-label", "حذف المنتج من السلة");
      remove.addEventListener("click", () => {
        setCart(getCart().filter((entry) => entry.id !== item.id));
      });
      row.append(remove);
      return row;
    });
    cartItems.replaceChildren(...rows);
  } catch (error) {
    const message = document.createElement("p");
    message.className = "drawer-empty";
    message.textContent = error.message || "تعذر تحميل السلة.";
    cartItems.replaceChildren(message);
    toast(message.textContent, "error");
  } finally {
    rendering = false;
  }
}

cartButton?.addEventListener("click", () => {
  backdrop.classList.add("show");
  drawer.classList.add("show");
  backdrop.setAttribute("aria-hidden", "false");
  drawer.setAttribute("aria-hidden", "false");
  drawer.querySelector("#closeCart").focus();
  renderDrawer();
});
drawer.querySelector("#closeCart").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", closeDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeDrawer();
});
document.addEventListener("cc:cart-updated", () => {
  updateCartCount();
  if (drawer.classList.contains("show")) renderDrawer();
});

menuButton?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("show");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});
nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("show");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

updateCartCount();
