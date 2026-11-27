import { currentEmail, login } from "./auth.js";
import { api } from "./api.js";

const form = document.querySelector("#login-form");
const errorBox = document.querySelector("#error");
if (currentEmail()) {
  try {
    await api("/admin/orders");
    location.href = "/admin/dashboard.html";
  } catch (error) {
    if (!error.message.includes("انتهت صلاحية")) showError(error.message);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const button = form.querySelector("button");
  button.disabled = true;
  button.textContent = "جارٍ التحقق…";
  errorBox.replaceChildren();
  try {
    const data = new FormData(form);
    await login(data.get("email"), data.get("password"));
    await api("/admin/orders");
    location.href = "/admin/dashboard.html";
  } catch (error) {
    showError(error.message.includes("auth/invalid-credential") || error.message.includes("auth/wrong-password")
      ? "البريد الإلكتروني أو كلمة المرور غير صحيحة."
      : error.message);
  } finally {
    button.disabled = false;
    button.textContent = "تسجيل الدخول";
  }
});

function showError(message) {
  errorBox.className = "error-box";
  errorBox.textContent = message;
}
