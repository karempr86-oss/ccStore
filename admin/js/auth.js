const STORAGE_KEY = "cc-store-admin-session";
const API_BASE = String(window.CC_STORE_CONFIG?.apiBaseUrl || "").replace(/\/+$/, "");

function readSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    return session && typeof session.idToken === "string" ? session : null;
  } catch {
    return null;
  }
}

function saveSession(session) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
    idToken: session.idToken,
    refreshToken: session.refreshToken,
    expiresAt: Date.now() + Number(session.expiresIn) * 1000 - 30000,
    email: session.email || ""
  }));
}

export async function login(email, password) {
  let response;
  try {
    response = await fetch(`${API_BASE}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
  } catch {
    throw new Error("تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت وحاول مجددًا.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "تعذر تسجيل الدخول.");
  saveSession(result);
  return result;
}

export async function logout() {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function currentEmail() {
  return readSession()?.email || "";
}

export async function authHeaders() {
  let session = readSession();
  if (!session) throw new Error("انتهت صلاحية الجلسة. سجّل الدخول مجددًا.");
  if (Date.now() >= session.expiresAt) {
    let response;
    try {
      response = await fetch(`${API_BASE}/api/admin/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: session.refreshToken })
      });
    } catch {
      throw new Error("تعذر تجديد الجلسة بسبب مشكلة في الاتصال. حاول مجددًا.");
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      await logout();
      throw new Error(result.error || "انتهت صلاحية الجلسة. سجّل الدخول مجددًا.");
    }
    saveSession({ ...result, email: result.email || session.email });
    session = readSession();
  }
  return { Authorization: `Bearer ${session.idToken}` };
}
