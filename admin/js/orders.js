import { api, money, requireAdmin, statuses, statusClass, toast } from "./api.js";
import { currentEmail, logout } from "./auth.js";

const tbody = document.querySelector("#orders-body");
const errorBox = document.querySelector("#page-error");
let orders = [];
document.querySelector("#logout").addEventListener("click", async () => { await logout(); location.href = "/admin/"; });
document.querySelector("#order-search").addEventListener("input", render);
document.querySelector("#status-filter").addEventListener("change", render);

try {
  await requireAdmin();
  document.querySelector("#admin-email").textContent = currentEmail() || "مدير المتجر";
  orders = await api("/admin/orders");
  render();
} catch (error) { showError(error.message); }

function render() {
  const query = document.querySelector("#order-search").value.trim().toLocaleLowerCase("ar");
  const statusFilter = document.querySelector("#status-filter").value;
  const filtered = orders.filter((order) =>
    (!statusFilter || order.status === statusFilter) &&
    `${order.orderId} ${order.customerName} ${order.customerPhone}`.toLocaleLowerCase("ar").includes(query));
  document.querySelector("#order-count").textContent = `${filtered.length} طلب`;
  if (!filtered.length) {
    const row = document.createElement("tr"); const cell = document.createElement("td");
    cell.colSpan = 8; cell.className = "empty"; cell.textContent = "لا توجد طلبات مطابقة.";
    row.append(cell); tbody.replaceChildren(row); return;
  }
  tbody.replaceChildren(...filtered.map((order) => {
    const row = document.createElement("tr");
    row.append(textCell(order.orderId));
    const customer = document.createElement("td");
    const customerName = document.createElement("strong"); customerName.textContent = order.customerName || "—";
    const phone = document.createElement("small"); phone.className = "customer-phone"; phone.textContent = order.customerPhone || "—";
    customer.append(customerName, phone); row.append(customer);
    row.append(textCell(order.customerAddress || "—"));
    const itemCell = document.createElement("td"); itemCell.className = "order-products";
    itemCell.textContent = (order.items || []).map((item) => `${item.name} × ${item.quantity}`).join("، ") || "—";
    row.append(itemCell, textCell(money(order.totalPrice), "money"));
    const date = order.createdAt && order.createdAt._seconds ? new Date(order.createdAt._seconds * 1000) : new Date(order.createdAt);
    row.append(textCell(Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("ar-EG")));
    const statusCell = document.createElement("td");
    const select = document.createElement("select"); select.className = "select"; select.setAttribute("aria-label", `حالة الطلب ${order.orderId}`);
    statuses.forEach((status) => { const option = document.createElement("option"); option.value = status; option.textContent = status; option.selected = status === order.status; select.append(option); });
    select.addEventListener("change", () => updateStatus(order, select));
    statusCell.append(select); row.append(statusCell);
    const whatsapp = document.createElement("td"); const link = document.createElement("a"); link.className = "contact-link"; link.textContent = "محادثة ↗";
    let phoneDigits = String(order.customerPhone || "").replace(/\D/g, "");
    if (phoneDigits.startsWith("00")) phoneDigits = phoneDigits.slice(2);
    else if (phoneDigits.startsWith("0")) phoneDigits = `20${phoneDigits.slice(1)}`;
    link.href = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(`مرحبًا ${order.customerName || ""}، نتواصل معك من CC Store بخصوص طلب قطع الكمبيوتر رقم ${order.orderId}.`)}`;
    link.target = "_blank"; link.rel = "noopener noreferrer"; link.setAttribute("aria-label", `فتح واتساب مع ${order.customerName}`);
    whatsapp.append(link); row.append(whatsapp);
    return row;
  }));
}

function textCell(value, className = "") { const td = document.createElement("td"); td.className = className; td.textContent = String(value); return td; }

async function updateStatus(order, select) {
  const previous = order.status;
  select.disabled = true;
  try {
    await api(`/admin/orders/${encodeURIComponent(order.id)}/status`, {
      method: "PATCH", body: JSON.stringify({ status: select.value })
    });
    order.status = select.value;
    toast(`تم تحديث حالة الطلب إلى ${select.value}.`);
    render();
  } catch (error) {
    select.value = previous;
    showError(error.message);
    select.disabled = false;
  }
}

function showError(message) { errorBox.className = "error-box"; errorBox.textContent = message; }
