const { admin, getFirestore } = require("../config/firebase");
const { hasAdminAccess } = require("../lib/admin-access");

async function requireAdmin(req, res, next) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: "سجّل الدخول للمتابعة." });
  }

  try {
    // Initialize the Admin SDK before using Auth; initialization is lazy in config/firebase.js.
    getFirestore();
    const decoded = await admin.auth().verifyIdToken(match[1], true);
    const adminDoc = await getFirestore().collection("admins").doc(decoded.uid).get();
    if (!adminDoc.exists || !hasAdminAccess(decoded, adminDoc.data())) {
      return res.status(403).json({ error: "ليس لديك صلاحية تنفيذ هذا الإجراء." });
    }
    req.admin = { uid: decoded.uid, email: decoded.email || "", role: adminDoc.data().role };
    return next();
  } catch (error) {
    if (error.code === "auth/id-token-expired" || error.code === "auth/argument-error" ||
        error.code === "auth/invalid-id-token" || error.code === "auth/id-token-revoked" ||
        error.code === "auth/user-disabled") {
      return res.status(401).json({ error: "انتهت صلاحية الجلسة. سجّل الدخول مجددًا." });
    }
    return next(error);
  }
}

module.exports = { requireAdmin };
