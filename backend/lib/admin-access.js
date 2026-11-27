const SUPER_ADMIN_EMAIL = "karempr86@gmail.com";

function normalizedEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function hasAdminAccess(decodedToken, adminRecord) {
  if (!decodedToken || !adminRecord || adminRecord.uid !== decodedToken.uid) return false;
  if (adminRecord.role === "admin") return true;
  return adminRecord.role === "super_admin" &&
    decodedToken.role === "super_admin" &&
    normalizedEmail(decodedToken.email) === SUPER_ADMIN_EMAIL &&
    normalizedEmail(adminRecord.email) === SUPER_ADMIN_EMAIL;
}

module.exports = { SUPER_ADMIN_EMAIL, hasAdminAccess };
