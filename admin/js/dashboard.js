import { api, money, requireAdmin, statusClass, toast } from "./api.js";
import { currentEmail, logout } from "./auth.js";

const stats = document.querySelector("#stats");
const ordersBody = document.querySelector("#recent-orders");
document.querySelector("#logout").addEventListener("click", async () => { await logout(); location.href = "./index.html"; });

try {
  document.querySelector("#admin-email").textContent = currentEmail() || "مدير المتجر";
  await requireAdmin();
  const [orders, products] = await Promise.all([
    api("/admin/orders"),
    api("/admin/products")
  ]);
  const pending = orders.filter((order) => order.status === "Pending").length;
  const revenue = orders.filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + Number(order.totalPrice || 0), 0);
  const metrics = [
    ["إجمالي المبيعات", money(revenue), "للطلبات غير الملغاة", "↗"],
    ["إجمالي الطلبات", orders.length, "كل الطلبات المسجلة", "▤"],
    ["طلبات جديدة", pending, "بانتظار التأكيد", "◷"],
    ["قطع الكمبيوتر", products.length, `${products.filter((product) => product.available).length} متاحة`, "◇"]
  ];
  stats.replaceChildren(...metrics.map(([label, value, note, icon]) => {
    const card = document.createElement("article"); card.className = "stat-card";
    const head = document.createElement("div"); head.className = "stat-label";
    const name = document.createElement("span"); name.textContent = label;
    const symbol = document.createElement("span"); symbol.className = "stat-icon"; symbol.textContent = icon;
    head.append(name, symbol);
    const number = document.createElement("div"); number.className = "stat-value"; number.textContent = String(value);
    const detail = document.createElement("div"); detail.className = "stat-note"; detail.textContent = note;
    card.append(head, number, detail);
    return card;
  }));
  if (!orders.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.className = "empty";
    cell.colSpan = 5;
    cell.textContent = "لا توجد طلبات حتى الآن.";
    row.append(cell);
    ordersBody.replaceChildren(row);
  } else {
    ordersBody.replaceChildren(...orders.slice(0, 6).map((order) => {
      const row = document.createElement("tr");
      const values = [order.orderId, order.customerName, new Date(order.createdAt && order.createdAt._seconds ? order.createdAt._seconds * 1000 : order.createdAt).toLocaleDateString("ar-EG"), money(order.totalPrice)];
      values.forEach((value) => { const td = document.createElement("td"); td.textContent = String(value || "—"); row.append(td); });
      const status = document.createElement("td"); const badge = document.createElement("span"); badge.className = `status ${statusClass(order.status)}`; badge.textContent = order.status; status.append(badge); row.append(status);
      return row;
    }));
  }
} catch (error) {
  stats.replaceChildren();
  const row = document.createElement("tr"); const cell = document.createElement("td"); cell.colSpan = 5; cell.className = "empty"; cell.textContent = error.message; row.append(cell); ordersBody.replaceChildren(row);
  toast(error.message, "error");
}
