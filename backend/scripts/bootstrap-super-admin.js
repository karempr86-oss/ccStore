require("dotenv").config();

const { admin, getFirestore } = require("../config/firebase");
const { SUPER_ADMIN_EMAIL } = require("../lib/admin-access");

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    if (!input.isTTY || typeof input.setRawMode !== "function") {
      reject(new Error("شغّل أمر التهيئة من طرفية تفاعلية حتى لا تظهر كلمة المرور."));
      return;
    }

    const characters = [];
    const cleanup = () => {
      input.off("data", onData);
      input.setRawMode(false);
      input.pause();
    };
    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === "\u0003") {
          cleanup();
          process.stdout.write("\n");
          reject(new Error("أُلغيت تهيئة Super Admin."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          process.stdout.write("\n");
          resolve(characters.join(""));
          return;
        }
        if (character === "\u007f" || character === "\b") {
          characters.pop();
        } else if (character >= " ") {
          characters.push(character);
        }
      }
    };

    process.stdout.write(prompt);
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

async function provisionSuperAdmin() {
  const db = getFirestore();
  const admins = await db.collection("admins").limit(2).get();
  if (!admins.empty) {
    const matching = admins.docs.length === 1 &&
      admins.docs[0].id === admins.docs[0].data().uid &&
      admins.docs[0].data().role === "super_admin" &&
      admins.docs[0].data().email === SUPER_ADMIN_EMAIL;
    if (matching) {
      const user = await admin.auth().getUser(admins.docs[0].id);
      if (!user.email || user.email.trim().toLowerCase() !== SUPER_ADMIN_EMAIL ||
          !user.customClaims || user.customClaims.role !== "super_admin") {
        throw new Error("مستند Super Admin موجود لكن custom claim غير متطابق؛ راجع إعداد الحساب يدويًا.");
      }
      console.log(`Super Admin ${SUPER_ADMIN_EMAIL} is already provisioned.`);
      return;
    }
    throw new Error("مجموعة admins ليست فارغة؛ أوقف التهيئة وراجع صلاحياتها يدويًا.");
  }

  const existingUser = await admin.auth().getUserByEmail(SUPER_ADMIN_EMAIL).catch((error) => {
    if (error.code === "auth/user-not-found") return null;
    throw error;
  });
  if (existingUser) {
    throw new Error("يوجد حساب Firebase بهذا البريد مسبقًا؛ لن تُغيّر كلمة مروره تلقائيًا.");
  }

  let password = await readHidden(`كلمة مرور جديدة لـ ${SUPER_ADMIN_EMAIL}: `);
  let confirmation = await readHidden("أعد إدخال كلمة المرور: ");
  if (password.length < 12) {
    password = "";
    confirmation = "";
    throw new Error("يجب أن تتكون كلمة المرور من 12 محرفًا على الأقل.");
  }
  if (password !== confirmation) {
    password = "";
    confirmation = "";
    throw new Error("كلمتا المرور غير متطابقتين.");
  }
  confirmation = "";

  let user;
  try {
    user = await admin.auth().createUser({
      email: SUPER_ADMIN_EMAIL,
      password
    });
    password = "";
    await admin.auth().setCustomUserClaims(user.uid, { role: "super_admin" });
    await db.collection("admins").doc(user.uid).create({
      uid: user.uid,
      email: SUPER_ADMIN_EMAIL,
      role: "super_admin",
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    console.log(`Super Admin ${SUPER_ADMIN_EMAIL} was created successfully.`);
  } catch (error) {
    password = "";
    if (user) {
      try {
        await admin.auth().deleteUser(user.uid);
      } catch (rollbackError) {
        console.error("Failed to remove the partially provisioned Firebase Auth user:", rollbackError.message);
      }
    }
    throw error;
  }
}

provisionSuperAdmin()
  .catch((error) => {
    console.error("Super Admin setup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (admin.apps.length) {
      try {
        await admin.app().delete();
      } catch (error) {
        console.error("Firebase cleanup failed:", error.message);
        process.exitCode = 1;
      }
    }
  });
