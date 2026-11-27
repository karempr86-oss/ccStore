import { addToCart, api, money, toast } from "./api.js";

const root = document.querySelector("#product-details");
const id = new URLSearchParams(location.search).get("id");
if (!id) {
  root.textContent = "لم يتم تحديد المنتج.";
} else {
  try {
    const product = await api(`/products/${encodeURIComponent(id)}`);
    const imageBox = document.createElement("div");
    imageBox.className = "details-image";
    const image = document.createElement("img");
    image.src = product.imageUrl;
    image.alt = product.name;
    imageBox.append(image);
    const copy = document.createElement("div");
    copy.className = "details-copy";
    const eyebrow = document.createElement("span");
    eyebrow.className = "eyebrow";
    eyebrow.textContent = product.category;
    const title = document.createElement("h1");
    title.textContent = product.name;
    const description = document.createElement("p");
    description.className = "details-description";
    description.textContent = product.description || "قطعة أو إكسسوار كمبيوتر مختار لتطوير إعدادك للاستخدام اليومي أو الألعاب.";
    const price = document.createElement("div");
    price.className = "price details-price";
    price.textContent = money(product.price);
    const meta = document.createElement("div");
    meta.className = "detail-meta";
    const stock = document.createElement("span");
    stock.textContent = product.stock > 0 ? `متوفر · ${product.stock} قطعة` : "غير متوفر حاليًا";
    const specs = document.createElement("span");
    specs.textContent = product.specifications ? `المواصفات: ${product.specifications}` : "توصيل إلى جميع محافظات مصر";
    meta.append(stock, specs);
    const quantityRow = document.createElement("div");
    quantityRow.className = "quantity-row";
    const quantity = document.createElement("div");
    quantity.className = "quantity-control";
    const minus = document.createElement("button");
    minus.type = "button"; minus.textContent = "−"; minus.setAttribute("aria-label", "تقليل الكمية");
    const count = document.createElement("span"); count.textContent = "1";
    const plus = document.createElement("button");
    plus.type = "button"; plus.textContent = "+"; plus.setAttribute("aria-label", "زيادة الكمية");
    minus.addEventListener("click", () => { count.textContent = String(Math.max(1, Number(count.textContent) - 1)); });
    plus.addEventListener("click", () => { count.textContent = String(Math.min(product.stock, Number(count.textContent) + 1)); });
    quantity.append(minus, count, plus);
    const add = document.createElement("button");
    add.type = "button"; add.className = "btn btn-primary"; add.textContent = "أضف إلى السلة";
    add.disabled = product.stock < 1;
    add.addEventListener("click", () => addToCart(product, Number(count.textContent)));
    quantityRow.append(quantity, add);
    copy.append(eyebrow, title, description, price, meta, quantityRow);
    root.replaceChildren(imageBox, copy);
  } catch (error) {
    const message = document.createElement("p");
    message.className = "empty-state";
    message.textContent = error.message || "تعذر تحميل بيانات المنتج.";
    root.replaceChildren(message);
    toast(error.message, "error");
  }
}
