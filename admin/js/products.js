import { api, money, requireAdmin, toast } from "./api.js";
import { currentEmail, logout } from "./auth.js";

const tbody = document.querySelector("#products-body");
const errorBox = document.querySelector("#page-error");
let products = [];
document.querySelector("#logout").addEventListener("click", async () => { await logout(); location.href = "/admin/"; });
document.querySelector("#add-product").addEventListener("click", () => openForm());
document.querySelector("#product-search").addEventListener("input", render);
document.querySelector("#stock-filter").addEventListener("change", render);

try {
  await requireAdmin();
  document.querySelector("#admin-email").textContent = currentEmail() || "مدير المتجر";
  await load();
} catch (error) {
  showError(error.message);
}

async function load() {
  products = await api("/admin/products");
  render();
}

function render() {
  const query = document.querySelector("#product-search").value.trim().toLocaleLowerCase("ar");
  const filter = document.querySelector("#stock-filter").value;
  const shown = products.filter((product) =>
    `${product.name} ${product.category}`.toLocaleLowerCase("ar").includes(query) &&
    (!filter || (filter === "available" ? product.available : !product.available)));
  document.querySelector("#product-count").textContent = `${shown.length} منتج`;
  if (!shown.length) {
    const row = document.createElement("tr"); const cell = document.createElement("td");
    cell.colSpan = 6; cell.className = "empty"; cell.textContent = "لا توجد منتجات مطابقة.";
    row.append(cell); tbody.replaceChildren(row); return;
  }
  tbody.replaceChildren(...shown.map((product) => {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td"); nameCell.className = "product-cell";
    const image = document.createElement("img"); image.src = product.imageUrl; image.alt = "";
    const nameWrap = document.createElement("div"); const name = document.createElement("strong"); name.textContent = product.name;
    const category = document.createElement("small"); category.textContent = product.category;
    nameWrap.append(name, category); nameCell.append(image, nameWrap);
    const price = cell(money(product.price), "money");
    const stock = cell(String(product.stock));
    const availability = cell(product.available ? "متاح" : "غير متاح");
    const date = product.updatedAt && product.updatedAt._seconds
      ? new Date(product.updatedAt._seconds * 1000).toLocaleDateString("ar-EG") : "—";
    const updated = cell(date);
    const actions = document.createElement("td"); const actionWrap = document.createElement("div"); actionWrap.className = "actions";
    const edit = document.createElement("button"); edit.type = "button"; edit.className = "btn btn-outline btn-small"; edit.textContent = "تعديل"; edit.addEventListener("click", () => openForm(product));
    const remove = document.createElement("button"); remove.type = "button"; remove.className = "btn btn-danger btn-small"; remove.textContent = "حذف"; remove.addEventListener("click", () => removeProduct(product));
    actionWrap.append(edit, remove); actions.append(actionWrap);
    row.append(nameCell, price, stock, availability, updated, actions);
    return row;
  }));
}

function cell(value, className = "") { const td = document.createElement("td"); td.className = className; td.textContent = value; return td; }

function openForm(product = null) {
  const root = document.querySelector("#modal-root");
  const backdrop = document.createElement("div"); backdrop.className = "modal-backdrop";
  const dialog = document.createElement("section"); dialog.className = "modal"; dialog.setAttribute("role", "dialog"); dialog.setAttribute("aria-modal", "true");
  const title = document.createElement("h2"); title.textContent = product ? "تعديل بيانات المنتج" : "إضافة منتج جديد";
  const form = document.createElement("form");
  form.innerHTML = `<div class="form-grid">
    <div class="form-field"><label for="p-name">اسم القطعة / الموديل</label><input class="field" id="p-name" name="name" maxlength="160" required></div>
    <div class="form-field"><label for="p-category">القسم</label><select class="field" id="p-category" name="category" required><option value="Gaming Keyboards">Gaming Keyboards</option><option value="Gaming Mouse">Gaming Mouse</option><option value="Monitors">Monitors</option><option value="Headsets">Headsets</option><option value="PC Components">PC Components</option><option value="Mouse Pads">Mouse Pads</option><option value="Gaming Accessories">Gaming Accessories</option></select></div>
    <div class="form-field"><label for="p-price">السعر (EGP)</label><input class="field" id="p-price" name="price" type="number" min="0" step="0.01" required></div>
    <div class="form-field"><label for="p-stock">المخزون</label><input class="field" id="p-stock" name="stock" type="number" min="0" step="1" required></div>
    <div class="form-field full"><label for="p-description">الوصف</label><textarea class="field" id="p-description" name="description" maxlength="3000"></textarea></div>
    <div class="form-field full"><label for="p-specifications">المواصفات</label><textarea class="field" id="p-specifications" name="specifications" maxlength="3000"></textarea></div>
    <div class="form-field full"><label for="p-image">صورة المنتج (JPG / PNG / WebP · حتى 5MB)</label><input class="file-input" id="p-image" name="image" type="file" accept="image/jpeg,image/png,image/webp"><img class="image-preview" id="image-preview" alt="معاينة صورة المنتج" hidden></div>
    <div class="form-field"><label><input type="checkbox" name="available" checked> متاح للبيع</label></div>
  </div><div class="error-box" id="form-error" hidden></div><div class="modal-actions"><button class="btn btn-outline" type="button" data-cancel>إلغاء</button><button class="btn btn-primary" type="submit">${product ? "حفظ التعديلات" : "إضافة المنتج"}</button></div>`;
  dialog.append(title, form); backdrop.append(dialog); root.replaceChildren(backdrop);
  const fields = form.elements;
  if (product) {
    fields.name.value = product.name;
    fields.category.value = product.category;
    fields.price.value = product.price;
    fields.stock.value = product.stock;
    fields.description.value = product.description || "";
    fields.specifications.value = product.specifications || "";
    fields.available.checked = product.available;
    const preview = form.querySelector("#image-preview"); preview.src = product.imageUrl; preview.hidden = false;
  }
  form.querySelector("#p-image").addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (file) { const preview = form.querySelector("#image-preview"); preview.src = URL.createObjectURL(file); preview.hidden = false; }
  });
  form.querySelector("[data-cancel]").addEventListener("click", () => root.replaceChildren());
  backdrop.addEventListener("click", (event) => { if (event.target === backdrop) root.replaceChildren(); });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const saveButton = form.querySelector('[type="submit"]'); saveButton.disabled = true; saveButton.textContent = "جارٍ الحفظ…";
    const error = form.querySelector("#form-error"); error.hidden = true;
    try {
      const data = new FormData(form);
      let imageUrl = product ? product.imageUrl : "";
      const file = data.get("image");
      if (file && file.size) {
        const upload = new FormData(); upload.append("image", file);
        const uploaded = await api("/admin/images", { method: "POST", body: upload });
        imageUrl = uploaded.imageUrl;
      }
      if (!imageUrl) throw new Error("أضف صورة للمنتج قبل الحفظ.");
      const payload = {
        name: data.get("name"), category: data.get("category"), price: Number(data.get("price")),
        stock: Number(data.get("stock")), description: data.get("description"),
        specifications: data.get("specifications"), imageUrl, available: data.has("available")
      };
      await api(product ? `/admin/products/${encodeURIComponent(product.id)}` : "/admin/products", {
        method: product ? "PUT" : "POST", body: JSON.stringify(payload)
      });
      root.replaceChildren(); toast(product ? "تم تحديث المنتج." : "تمت إضافة المنتج إلى المتجر.");
      await load();
    } catch (saveError) {
      error.hidden = false; error.textContent = saveError.message; saveButton.disabled = false; saveButton.textContent = product ? "حفظ التعديلات" : "إضافة المنتج";
    }
  });
}

async function removeProduct(product) {
  if (!window.confirm(`هل تريد حذف "${product.name}"؟ لا يمكن التراجع عن هذا الإجراء.`)) return;
  try {
    await api(`/admin/products/${encodeURIComponent(product.id)}`, { method: "DELETE" });
    toast("تم حذف المنتج."); await load();
  } catch (error) { showError(error.message); }
}

function showError(message) {
  errorBox.className = "error-box"; errorBox.textContent = message;
}
