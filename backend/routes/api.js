const express = require("express");
const multer = require("multer");
const { rateLimit } = require("express-rate-limit");
const { requireAdmin } = require("../middleware/admin-auth");
const { admin, getFirestore } = require("../config/firebase");
const { ORDER_STATUSES, orderInput, productInput } = require("../lib/validation");
const { RequestError } = require("../lib/errors");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(new Error("يسمح برفع صور JPG أو PNG أو WebP فقط."));
    }
    return callback(null, true);
  }
});
const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 12,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "طلبات كثيرة خلال وقت قصير. حاول مجددًا بعد قليل." }
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "محاولات تسجيل دخول كثيرة. حاول لاحقًا." }
});

router.use("/admin", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  return next();
});

function handleValidation(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      if (error instanceof RequestError) return res.status(error.status).json({ error: error.message });
      return next(error);
    }
  };
}

router.post("/admin/login", loginLimiter, handleValidation(async (req, res) => {
  const body = req.body || {};
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || email.length > 254 || !password || password.length > 256) {
    throw new RequestError("أدخل بريدًا إلكترونيًا وكلمة مرور صالحين.");
  }
  if (!process.env.FIREBASE_API_KEY) {
    return res.status(503).json({ error: "إعداد تسجيل الدخول غير مكتمل على الخادم." });
  }
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(process.env.FIREBASE_API_KEY)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true })
    }
  );
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || !result.idToken) {
    return res.status(401).json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة." });
  }
  res.json({
    idToken: result.idToken,
    refreshToken: result.refreshToken,
    expiresIn: Number(result.expiresIn),
    email: result.email
  });
}));

router.post("/admin/refresh", loginLimiter, handleValidation(async (req, res) => {
  const refreshToken = req.body && req.body.refreshToken;
  if (typeof refreshToken !== "string" || !refreshToken || refreshToken.length > 4096) {
    throw new RequestError("انتهت صلاحية الجلسة. سجّل الدخول مجددًا.", 401);
  }
  if (!process.env.FIREBASE_API_KEY) {
    return res.status(503).json({ error: "إعداد تسجيل الدخول غير مكتمل على الخادم." });
  }
  const response = await fetch(
    `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(process.env.FIREBASE_API_KEY)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refreshToken })
    }
  );
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || !result.id_token) {
    return res.status(401).json({ error: "انتهت صلاحية الجلسة. سجّل الدخول مجددًا." });
  }
  res.json({
    idToken: result.id_token,
    refreshToken: result.refresh_token,
    expiresIn: Number(result.expires_in),
    email: result.email || ""
  });
}));

router.get("/products", handleValidation(async (req, res) => {
  const snapshot = await getFirestore().collection("products")
    .where("available", "==", true).orderBy("createdAt", "desc").get();
  const products = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  res.json(category ? products.filter((product) => product.category === category) : products);
}));

router.get("/products/:id", handleValidation(async (req, res) => {
  const doc = await getFirestore().collection("products").doc(req.params.id).get();
  if (!doc.exists || doc.data().available !== true) {
    return res.status(404).json({ error: "المنتج غير موجود أو غير متاح." });
  }
  return res.json({ id: doc.id, ...doc.data() });
}));

router.post("/orders", orderLimiter, handleValidation(async (req, res) => {
  const input = orderInput(req.body);
  const db = getFirestore();
  const orderRef = db.collection("orders").doc();
  const productRefs = input.items.map(({ productId }) => db.collection("products").doc(productId));

  const order = await db.runTransaction(async (transaction) => {
    const productDocs = await transaction.getAll(...productRefs);
    const orderItems = productDocs.map((productDoc, index) => {
      const requested = input.items[index];
      if (!productDoc.exists) throw new RequestError("أحد المنتجات لم يعد متاحًا.", 409);
      const product = productDoc.data();
      if (product.available !== true || product.stock < requested.quantity) {
        throw new RequestError(`الكمية المطلوبة من "${product.name}" غير متاحة حاليًا.`, 409);
      }
      return {
        productId: productDoc.id,
        name: product.name,
        price: product.price,
        quantity: requested.quantity,
        imageUrl: product.imageUrl
      };
    });
    const totalPrice = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (!Number.isSafeInteger(Math.round(totalPrice * 100))) {
      throw new RequestError("إجمالي الطلب يتجاوز الحد المسموح.");
    }

    productDocs.forEach((productDoc, index) => {
      const remaining = productDoc.data().stock - input.items[index].quantity;
      transaction.update(productDoc.ref, {
        stock: remaining,
        available: remaining > 0,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    });
    const orderData = {
      orderId: orderRef.id,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      customerAddress: input.customerAddress,
      notes: input.notes,
      items: orderItems,
      totalPrice,
      status: "Pending",
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };
    transaction.create(orderRef, orderData);
    return orderData;
  });

  res.status(201).json({ ...order, createdAt: new Date().toISOString() });
}));

router.use("/admin", requireAdmin);

router.get("/admin/session", (req, res) => {
  res.json({ uid: req.admin.uid, email: req.admin.email });
});

router.get("/admin/products", handleValidation(async (_req, res) => {
  const snapshot = await getFirestore().collection("products").orderBy("createdAt", "desc").get();
  res.json(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
}));

router.post("/admin/products", handleValidation(async (req, res) => {
  const data = productInput(req.body);
  const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = await getFirestore().collection("products").add({
    ...data,
    createdAt: now,
    updatedAt: now
  });
  res.status(201).json({ id: ref.id, ...data });
}));

router.put("/admin/products/:id", handleValidation(async (req, res) => {
  const data = productInput(req.body);
  const ref = getFirestore().collection("products").doc(req.params.id);
  const existing = await ref.get();
  if (!existing.exists) return res.status(404).json({ error: "المنتج غير موجود." });
  await ref.update({ ...data, updatedAt: admin.firestore.FieldValue.serverTimestamp() });
  res.json({ id: ref.id, ...data });
}));

router.delete("/admin/products/:id", handleValidation(async (req, res) => {
  const ref = getFirestore().collection("products").doc(req.params.id);
  const existing = await ref.get();
  if (!existing.exists) return res.status(404).json({ error: "المنتج غير موجود." });
  await ref.delete();
  res.status(204).end();
}));

router.get("/admin/orders", handleValidation(async (_req, res) => {
  const snapshot = await getFirestore().collection("orders").orderBy("createdAt", "desc").get();
  res.json(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
}));

router.patch("/admin/orders/:id/status", handleValidation(async (req, res) => {
  const status = req.body && req.body.status;
  if (!ORDER_STATUSES.includes(status)) throw new RequestError("حالة الطلب غير صالحة.");
  const db = getFirestore();
  const ref = db.collection("orders").doc(req.params.id);
  await db.runTransaction(async (transaction) => {
    const existing = await transaction.get(ref);
    if (!existing.exists) throw new RequestError("الطلب غير موجود.", 404);
    const order = existing.data();
    let productDocs = [];
    const shouldRestoreStock = status === "Cancelled" && order.stockRestored !== true;
    if (shouldRestoreStock) {
      const refs = (order.items || []).map((item) => db.collection("products").doc(item.productId));
      productDocs = refs.length ? await transaction.getAll(...refs) : [];
    }
    productDocs.forEach((productDoc, index) => {
      if (!productDoc.exists) return;
      const restoredStock = Number(productDoc.data().stock || 0) + Number(order.items[index].quantity || 0);
      transaction.update(productDoc.ref, {
        stock: restoredStock,
        available: restoredStock > 0,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
    });
    transaction.update(ref, {
      status,
      ...(shouldRestoreStock ? { stockRestored: true } : {}),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });
  });
  res.json({ id: ref.id, status });
}));

router.post("/admin/images", upload.single("image"), handleValidation(async (req, res) => {
  if (!process.env.IMGBB_API_KEY) {
    return res.status(503).json({ error: "رفع الصور غير مُعدّ على الخادم." });
  }
  if (!req.file) return res.status(400).json({ error: "اختر صورة قبل الرفع." });

  const body = new FormData();
  body.append("image", new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname);
  const endpoint = new URL("https://api.imgbb.com/1/upload");
  endpoint.searchParams.set("key", process.env.IMGBB_API_KEY);
  const response = await fetch(endpoint, { method: "POST", body });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || !result.success || !result.data || !result.data.url) {
    console.error("ImgBB upload failed", { status: response.status });
    return res.status(502).json({ error: "تعذر رفع الصورة إلى خدمة الصور. حاول مجددًا." });
  }
  return res.status(201).json({ imageUrl: result.data.url });
}));

module.exports = router;
