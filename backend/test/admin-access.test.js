const test = require("node:test");
const assert = require("node:assert/strict");
const { SUPER_ADMIN_EMAIL, hasAdminAccess } = require("../lib/admin-access");

const superAdminToken = {
  uid: "super-admin-uid",
  email: SUPER_ADMIN_EMAIL,
  role: "super_admin"
};
const superAdminRecord = {
  uid: "super-admin-uid",
  email: SUPER_ADMIN_EMAIL,
  role: "super_admin"
};

test("Super Admin access requires the fixed email, matching UID, record, and custom claim", () => {
  assert.equal(hasAdminAccess(superAdminToken, superAdminRecord), true);
  assert.equal(hasAdminAccess({ ...superAdminToken, email: "other@example.com" }, superAdminRecord), false);
  assert.equal(hasAdminAccess({ ...superAdminToken, role: undefined }, superAdminRecord), false);
  assert.equal(hasAdminAccess(superAdminToken, { ...superAdminRecord, uid: "different-uid" }), false);
  assert.equal(hasAdminAccess(superAdminToken, { ...superAdminRecord, email: "other@example.com" }), false);
});

test("a Firebase user without an admin record receives no admin access", () => {
  assert.equal(hasAdminAccess({ uid: "user-uid", email: "user@example.com" }, null), false);
});

test("explicitly provisioned admin records remain supported", () => {
  assert.equal(hasAdminAccess(
    { uid: "admin-uid", email: "admin@example.com" },
    { uid: "admin-uid", email: "admin@example.com", role: "admin" }
  ), true);
});
