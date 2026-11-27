require("dotenv").config();

const path = require("path");
const express = require("express");
const helmet = require("helmet");
const api = require("./routes/api");

const app = express();
const port = Number(process.env.PORT) || 3000;
const allowedOrigins = new Set(
  (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => {
      try { return new URL(origin).origin; } catch { return ""; }
    })
    .filter(Boolean)
);

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://www.gstatic.com"],
      styleSrc: ["'self'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "https://i.ibb.co", "https://*.ibb.co", "https://images.unsplash.com", "data:"],
      mediaSrc: ["'self'"],
      connectSrc: ["'self'", "https://identitytoolkit.googleapis.com", "https://securetoken.googleapis.com", "https://www.googleapis.com"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: process.env.NODE_ENV === "production" ? [] : null
    }
  }
}));

app.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin) {
    let normalizedOrigin = "";
    let ownOrigin = "";
    try {
      normalizedOrigin = new URL(origin).origin;
      ownOrigin = new URL(`${req.protocol}://${req.get("host")}`).origin;
    } catch {}
    if (normalizedOrigin !== ownOrigin && !allowedOrigins.has(normalizedOrigin)) {
      if (req.method === "OPTIONS") return res.sendStatus(403);
      return res.status(403).json({ error: "هذا النطاق غير مسموح له بالاتصال بالخادم." });
    }
    res.setHeader("Access-Control-Allow-Origin", normalizedOrigin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  return next();
});

app.use(express.json({ limit: "100kb" }));
app.use("/api", api);
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// In local development, serve both frontends from one origin.
// On a separate API host, only expose the API and health endpoint.
if (process.env.NODE_ENV !== "production" && process.env.SERVE_FRONTENDS !== "false") {
  const projectRoot = path.join(__dirname, "..");
  app.use(express.static(path.join(projectRoot, "customer")));
  app.use("/admin", express.static(path.join(projectRoot, "admin")));
}

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "صيغة البيانات المرسلة غير صالحة." });
  }
  if (error && error.name === "MulterError") {
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "حجم الصورة يتجاوز 5 ميجابايت."
      : "تعذر معالجة الصورة المرفوعة.";
    return res.status(400).json({ error: message });
  }
  if (error && error.message === "يسمح برفع صور JPG أو PNG أو WebP فقط.") {
    return res.status(400).json({ error: error.message });
  }
  console.error("Request failed", error);
  return res.status(500).json({ error: "حدث خطأ في الخادم. حاول مرة أخرى لاحقًا." });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`CC Store API listening on port ${port}`);
  });
}

module.exports = app;
