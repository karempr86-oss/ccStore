import { api, emptyState, getCart, money, setCart, toast } from "./api.js";

const list = document.querySelector("#cart-items");
const summary = document.querySelector("#cart-summary");

function updateSummary(items) {
  const total = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  summary.replaceChildren();
  const title = document.createElement("h2"); title.textContent = "ملخص الطلب";
  const sub = document.createElement("div"); sub.className = "summary-line";
  sub.innerHTML = `<span>عدد المنتجات</span><strong>${items.reduce((sum, item) => sum + item.quantity, 0)}</strong>`;
  const totalLine = document.createElement("div"); totalLine.className = "summary-line summary-total";
  totalLine.innerHTML = `<span>الإجمالي</span><strong>${money(total)}</strong>`;
  const button = document.createElement("a"); button.className = "btn btn-primary btn-wide"; button.href = "/checkout.html"; button.textContent = "متابعة لإتمام الطلب";
  const note = document.createElement("p"); note.className = "summary-note"; note.textContent = "تكلفة التوصيل يتم تأكيدها عند التواصل لتأكيد الطلب.";
  summary.append(title, sub, totalLine, button, note);
}

async function loadCart() {
  const cart = getCart();
  if (!cart.length) {
    list.replaceChildren(emptyState("سلتك فارغة حاليًا."));
    summary.replaceChildren();
    return;
  }
  try {
    const results = await Promise.all(cart.map(async (item) => {
      try {
        const product = await api(`/products/${encodeURIComponent(item.id)}`);
        return { ...item, quantity: Math.min(item.quantity, product.stock), product };
      } catch (error) {
        if (error.status === 404) return null;
        throw error;
      }
    }));
    const valid = results.filter(Boolean);
    const normalized = valid.map(({ id, quantity, product }) => ({
      id,
      quantity: Math.min(quantity, product.stock)
    })).filter((item) => item.quantity > 0);
    if (valid.length !== cart.length) {
      toast("أُزيل منتج لم يعد متاحًا من سلتك.", "error");
    }
    if (normalized.length !== cart.length || normalized.some((item, index) => item.quantity !== cart[index]?.quantity)) {
      setCart(normalized);
    }
    if (!normalized.length) return loadCart();
    list.replaceChildren(...valid.map((item) => {
      const row = document.createElement("article"); row.className = "cart-item";
      const image = document.createElement("img"); image.src = item.product.imageUrl; image.alt = item.product.name;
      const details = document.createElement("div");
      const title = document.createElement("h3"); title.textContent = item.product.name;
      const price = document.createElement("p"); price.textContent = money(item.product.price);
      const control = document.createElement("div"); control.className = "quantity-control";
      const minus = document.createElement("button"); minus.type = "button"; minus.textContent = "−"; minus.setAttribute("aria-label", "تقليل الكمية");
      const qty = document.createElement("span"); qty.textContent = String(item.quantity);
      const plus = document.createElement("button"); plus.type = "button"; plus.textContent = "+"; plus.setAttribute("aria-label", "زيادة الكمية");
      minus.addEventListener("click", () => change(item.id, item.quantity - 1));
      plus.addEventListener("click", () => change(item.id, Math.min(item.product.stock, item.quantity + 1)));
      control.append(minus, qty, plus); details.append(title, price, control);
      const remove = document.createElement("button"); remove.className = "remove-button"; remove.type = "button"; remove.textContent = "حذف"; remove.addEventListener("click", () => change(item.id, 0));
      row.append(image, details, remove);
      return row;
    }));
    updateSummary(valid);
  } catch (error) {
    list.replaceChildren(emptyState(error.message, "إعادة المحاولة", "/cart.html"));
  }
}

function change(id, quantity) {
  const cart = getCart().map((item) => item.id === id ? { ...item, quantity } : item).filter((item) => item.quantity > 0);
  setCart(cart);
  loadCart();
}
loadCart();
