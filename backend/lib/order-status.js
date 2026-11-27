const { RequestError } = require("./errors");

function validateOrderStatusChange(currentStatus, nextStatus) {
  if (currentStatus === "Cancelled" && nextStatus !== "Cancelled") {
    throw new RequestError("لا يمكن إعادة تفعيل طلب ملغي؛ أنشئ طلبًا جديدًا بدلًا منه.", 409);
  }
  if (["Shipped", "Completed"].includes(currentStatus) && nextStatus === "Cancelled") {
    throw new RequestError("لا يمكن إلغاء طلب تم شحنه أو إكماله.", 409);
  }
}

module.exports = { validateOrderStatusChange };
