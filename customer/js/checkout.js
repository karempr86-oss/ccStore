import { api, emptyState, getCart, money, setCart, toast } from "./api.js";

const WHATSAPP_PHONE = "201129232386";
const form = document.querySelector("#checkout-form");
const summary = document.querySelector("#checkout-summary");
const cart = getCart();
let products = [];

function renderSummary() {
  summary.replaceChildren();
  const title = document.createElement("h2");
  title.textContent = "طلبك";
  const lines = products.map(({ product, quantity }) => {
    const line = document.createElement("div");
    line.className = "summary-line";
    const name = document.createElement("span");
    name.textContent = `${product.name} × ${quantity}`;
    const price = document.createElement("strong");
    price.textContent = money(product.price * quantity);
    line.append(name, price);
    return line;
  });
  const total = products.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalLine = document.createElement("div");
  totalLine.className = "summary-line summary-total";
  const label = document.createElement("span");
  label.textContent = "الإجمالي";
  const amount = document.createElement("strong");
  amount.textContent = money(total);
  totalLine.append(label, amount);
  summary.append(title, ...lines, totalLine);
}

function orderMessage(order) {
  const itemLines = order.items.flatMap((item, index) => [
    `${index + 1}) ${item.name}`,
    `الكمية: ${item.quantity}`,
    `سعر القطعة: ${money(item.price)}`,
    `إجمالي القطعة: ${money(item.price * item.quantity)}`,
    `الصورة: ${item.imageUrl}`
  ]);
  const lines = [
    "طلب جديد من CC Store - إكسسوارات وقطع الكمبيوتر",
    `رقم الطلب: ${order.orderId}`,
    "",
    "تفاصيل المنتجات:",
    ...itemLines,
    "",
    `الإجمالي: ${money(order.totalPrice)}`,
    "",
    `اسم العميل: ${order.customerName}`,
    `رقم الهاتف: ${order.customerPhone}`,
    `العنوان: ${order.customerAddress}`
  ];
  if (order.notes) lines.push(`ملاحظات: ${order.notes}`);
  return lines.join("\n");
}

function showConfirmation(order, whatsappUrl) {
  const state = document.createElement("div");
  state.className = "empty-state";
  const icon = document.createElement("div");
  icon.className = "empty-symbol";
  icon.textContent = "✓";
  const title = document.createElement("h2");
  title.textContent = "تم تسجيل طلبك بنجاح";
  const details = document.createElement("p");
  details.textContent = `رقم الطلب: ${order.orderId} — الإجمالي: ${money(order.totalPrice)}. افتح واتساب لإرسال تفاصيل الطلب إلى المتجر.`;
  const link = document.createElement("a");
  link.className = "btn btn-primary";
  link.href = whatsappUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "إرسال تفاصيل الطلب عبر واتساب";
  const productsLink = document.createElement("a");
  productsLink.className = "text-link";
  productsLink.href = "/products.html";
  productsLink.textContent = "العودة لقطع الكمبيوتر";
  state.append(icon, title, details, link, productsLink);
  form.replaceChildren(state);
  summary.replaceChildren();
}

if (!cart.length) {
  form.replaceWith(emptyState("سلتك فارغة؛ أضف قطعة قبل تأكيد الطلب.", "تصفّح قطع الكمبيوتر", "/products.html"));
  summary.replaceChildren();
} else {
  try {
    products = await Promise.all(cart.map(async (item) => ({
      quantity: item.quantity,
      product: await api(`/products/${encodeURIComponent(item.id)}`)
    })));
    renderSummary();
  } catch (error) {
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    summary.replaceChildren(emptyState(error.message, "العودة إلى السلة", "/cart.html"));
    toast(error.message, "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity() || !products.length) return;

  let whatsappTab = null;
  try {
    whatsappTab = window.open("about:blank", "_blank");
    if (whatsappTab && whatsappTab.document.body) {
      whatsappTab.document.title = "جارٍ تسجيل الطلب";
      whatsappTab.document.body.textContent = "يتم حفظ طلبك بأمان، وسيتم فتح واتساب بعد التأكيد…";
    }
  } catch {
    whatsappTab = null;
  }
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "جارٍ حفظ الطلب…";

  let order;
  try {
    const values = new FormData(form);
    order = await api("/orders", {
      method: "POST",
      body: JSON.stringify({
        customerName: values.get("customerName"),
        customerPhone: values.get("customerPhone"),
        customerAddress: values.get("customerAddress"),
        notes: values.get("notes"),
        items: cart.map(({ id, quantity }) => ({ productId: id, quantity }))
      })
    });
  } catch (error) {
    if (whatsappTab && !whatsappTab.closed) whatsappTab.close();
    toast(error.message, "error");
    button.disabled = false;
    button.textContent = "تأكيد الطلب وفتح واتساب ←";
    return;
  }

  const whatsappUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(orderMessage(order))}`;
  try {
    setCart([]);
  } catch {
    toast("تم حفظ الطلب، لكن تعذر تحديث السلة على هذا الجهاز.", "error");
  }
  if (whatsappTab && !whatsappTab.closed) {
    try {
      whatsappTab.opener = null;
      whatsappTab.location.replace(whatsappUrl);
    } catch {
      whatsappTab.close();
    }
  }
  showConfirmation(order, whatsappUrl);
});
