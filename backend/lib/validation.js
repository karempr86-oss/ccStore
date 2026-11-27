const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Shipped",
  "Completed",
  "Cancelled"
];
const PRODUCT_CATEGORIES = [
  "Gaming Keyboards",
  "Gaming Mouse",
  "Monitors",
  "Headsets",
  "PC Components",
  "Mouse Pads",
  "Gaming Accessories"
];
const { RequestError } = require("./errors");

function text(value, maxLength, field, { required = true } = {}) {
  if (typeof value !== "string") {
    if (!required && (value === undefined || value === null)) return "";
    throw new RequestError(`${field} غير صالح.`);
  }
  const result = value.trim();
  if ((required && !result) || result.length > maxLength) {
    throw new RequestError(`${field} مطلوب وبحد أقصى ${maxLength} حرفًا.`);
  }
  return result;
}

function productInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new RequestError("بيانات المنتج غير صالحة.");
  }
  const price = Number(input.price);
  const stock = Number(input.stock);
  if (!Number.isFinite(price) || price < 0 || price > 100000000) {
    throw new RequestError("السعر يجب أن يكون رقمًا موجبًا.");
  }
  if (!Number.isInteger(stock) || stock < 0 || stock > 1000000) {
    throw new RequestError("المخزون يجب أن يكون عددًا صحيحًا غير سالب.");
  }
  const imageUrl = text(input.imageUrl, 2048, "رابط الصورة");
  let parsedUrl;
  try {
    parsedUrl = new URL(imageUrl);
  } catch {
    throw new RequestError("رابط الصورة غير صالح.");
  }
  if (parsedUrl.protocol !== "https:") throw new RequestError("يجب أن يستخدم رابط الصورة HTTPS.");

  return {
    name: text(input.name, 160, "اسم المنتج"),
    price,
    description: text(input.description || "", 3000, "الوصف", { required: false }),
    category: validateCategory(input.category),
    specifications: text(input.specifications || "", 3000, "المواصفات", { required: false }),
    imageUrl,
    stock,
    available: input.available !== false && stock > 0
  };
}

function validateCategory(value) {
  const category = text(value, 80, "التصنيف");
  if (!PRODUCT_CATEGORIES.includes(category)) {
    throw new RequestError("اختر تصنيفًا صالحًا من أقسام المتجر.");
  }
  return category;
}

function orderInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new RequestError("بيانات الطلب غير صالحة.");
  }
  const rawPhone = text(input.customerPhone, 24, "رقم الهاتف")
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)));
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) throw new RequestError("رقم الهاتف غير صالح.");
  const phone = rawPhone.trim().startsWith("+") ? `+${digits}` : digits;
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 30) {
    throw new RequestError("أضف منتجًا واحدًا على الأقل إلى الطلب.");
  }
  const items = input.items.map((item) => {
    const productId = text(item && item.productId, 128, "معرّف المنتج");
    if (productId.includes("/")) throw new RequestError("معرّف المنتج غير صالح.");
    const quantity = Number(item && item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      throw new RequestError("كمية المنتج يجب أن تكون بين 1 و50.");
    }
    return { productId, quantity };
  });
  if (new Set(items.map((item) => item.productId)).size !== items.length) {
    throw new RequestError("المنتجات المكررة في الطلب غير مسموحة.");
  }
  return {
    customerName: text(input.customerName, 120, "اسم العميل"),
    customerPhone: phone,
    customerAddress: text(input.customerAddress, 500, "العنوان"),
    notes: text(input.notes || "", 1000, "ملاحظات الطلب", { required: false }),
    items
  };
}

module.exports = { ORDER_STATUSES, PRODUCT_CATEGORIES, orderInput, productInput };
