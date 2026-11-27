const test = require("node:test");
const assert = require("node:assert/strict");
const { orderInput, productInput } = require("../lib/validation");
const { RequestError } = require("../lib/errors");

test("productInput accepts all CC Store PC hardware categories", () => {
  const categories = [
    "Gaming Keyboards",
    "Gaming Mouse",
    "Monitors",
    "Headsets",
    "PC Components",
    "Mouse Pads",
    "Gaming Accessories"
  ];
  categories.forEach((category) => {
    const product = productInput({
      name: "قطعة",
      price: 1,
      category,
      imageUrl: "https://example.com/p.png",
      stock: 1
    });
    assert.equal(product.category, category);
  });
});

test("productInput normalizes availability from stock and rejects insecure image URLs", () => {
  const product = productInput({
    name: "منتج",
    price: "25.5",
    category: "Gaming Keyboards",
    imageUrl: "https://images.example.com/product.png",
    stock: "0"
  });
  assert.equal(product.price, 25.5);
  assert.equal(product.stock, 0);
  assert.equal(product.available, false);
  assert.throws(() => productInput({
    name: "منتج", price: 1, category: "Gaming Keyboards", imageUrl: "http://example.com/p.png", stock: 1
  }), (error) => error instanceof RequestError && /HTTPS/.test(error.message));
  assert.throws(() => productInput({
    name: "قطعة", price: 1, category: "تصنيف تجريبي", imageUrl: "https://example.com/p.png", stock: 1
  }), (error) => error instanceof RequestError && /تصنيفًا صالحًا/.test(error.message));
});

test("orderInput strips phone separators and rejects duplicate products", () => {
  const order = orderInput({
    customerName: "عميل",
    customerPhone: "+20 100-123-4567",
    customerAddress: "القاهرة",
    items: [{ productId: "p1", quantity: 2 }]
  });
  assert.equal(order.customerPhone, "+201001234567");
  const arabicPhone = orderInput({
    customerName: "عميل",
    customerPhone: "٠١٠٠١٢٣٤٥٦٧",
    customerAddress: "القاهرة",
    items: [{ productId: "p2", quantity: 1 }]
  });
  assert.equal(arabicPhone.customerPhone, "01001234567");
  assert.throws(() => orderInput({
    customerName: "عميل",
    customerPhone: "01001234567",
    customerAddress: "القاهرة",
    items: [{ productId: "p1", quantity: 1 }, { productId: "p1", quantity: 2 }]
  }), (error) => error instanceof RequestError && /المكررة/.test(error.message));
});
