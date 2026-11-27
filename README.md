# CC Store

متجر عربي لإكسسوارات وقطع غيار الكمبيوتر، مع واجهة عملاء ولوحة إدارة منفصلتين وخادم API مستقل.

## بنية النشر المقترحة

يُنشر المشروع كـ 3 خدمات مستقلة من نفس مستودع GitHub:

| الجزء | منصة مقترحة | Root Directory |
|---|---|---|
| متجر العملاء | Vercel | `customer` |
| لوحة الإدارة | Vercel | `admin` |
| Backend / API | Render أو Railway أو أي استضافة Node.js | `backend` |

كل واجهة ثابتة ومستقلة، لكنها تتصل بنفس عنوان Backend ونفس مشروع Firebase/Firestore.

## 1) نشر متجر العملاء على Vercel

- استورد مستودع `ccStore`.
- Project Name: `ccstore-customer` (أو اسم متاح مشابه).
- Root Directory: `customer`.
- Framework Preset: `Other`.
- اترك Build Command وOutput Directory فارغين ما لم يطلب Vercel خلاف ذلك.
- لا توجد مفاتيح سرية مطلوبة في مشروع الواجهة.

## 2) نشر لوحة الإدارة على Vercel

- أنشئ مشروع Vercel آخر من نفس المستودع.
- Project Name: `ccstore-admin`.
- Root Directory: `admin`.
- Framework Preset: `Other`.
- اترك Build Command وOutput Directory فارغين ما لم يطلب Vercel خلاف ذلك.

مسارات CSS وJavaScript داخل لوحة الإدارة نسبية إلى جذر مشروع `admin`؛ لذلك لا تضف `/admin` إلى روابطها. صفحة تسجيل الدخول هي `/` في دومين لوحة الإدارة، وصفحات الإدارة الأخرى هي `dashboard.html` و`products.html` و`orders.html`.

## 3) نشر Backend

استضف مجلد `backend` كخدمة Node.js مستقلة (مثل Render Web Service):

- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Node.js: 20 أو أحدث
- أضف متغيرات البيئة التالية في لوحة الاستضافة، ولا ترفعها إلى GitHub:

| المتغير | القيمة |
|---|---|
| `NODE_ENV` | `production` |
| `FIREBASE_API_KEY` | Web API Key من إعدادات مشروع Firebase |
| `FIREBASE_PROJECT_ID` | Project ID من Firebase |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | محتوى JSON كامل لحساب خدمة Firebase Admin |
| `IMGBB_API_KEY` | مفتاح ImgBB الجديد |
| `ALLOWED_ORIGINS` | رابط المتجر ورابط الإدارة مفصولان بفاصلة، بدون مسارات |

مثال لشكل `ALLOWED_ORIGINS` فقط (استبدل النطاقات بنطاقاتك الفعلية):
`https://ccstore-customer.vercel.app,https://ccstore-admin.vercel.app`

استخدم حساب خدمة Firebase بصلاحية مناسبة، واحتفظ بملف JSON/محتواه سرّيًا. لا تضع محتواه في ملفات الواجهات أو مستودع GitHub. إذا سبق نشر مفتاح ImgBB في محادثة أو مستودع، ألغِه وأصدر مفتاحًا جديدًا.

بعد النشر، اختبر:
`https://YOUR-BACKEND-DOMAIN/health`
ويجب أن يرجع JSON يحتوي على `{"status":"ok"}`.

## 4) ربط الدومينات الثلاثة

بعد الحصول على الروابط الفعلية، افتح ملفات الإعداد العامة التالية وعدّل القيم فقط:

### `customer/js/config.js`

```js
window.CC_STORE_CONFIG = Object.freeze({
  apiBaseUrl: "https://YOUR-BACKEND-DOMAIN",
  adminUrl: "https://YOUR-ADMIN-DOMAIN"
});
```

### `admin/js/config.js`

```js
window.CC_STORE_CONFIG = Object.freeze({
  apiBaseUrl: "https://YOUR-BACKEND-DOMAIN",
  storeUrl: "https://YOUR-CUSTOMER-DOMAIN"
});
```

استبدل القيم بالنطاقات الحقيقية، ثم اعمل Commit وPush إلى GitHub. سيعيد Vercel نشر الواجهتين تلقائيًا. هذه الملفات تحتوي عناوين عامة فقط، ولا تضع فيها مفاتيح Firebase أو ImgBB أو كلمات مرور.

## التشغيل المحلي

المتطلبات: Node.js 20 أو أحدث وnpm.

1. من جذر المستودع، انسخ `.env.example` إلى `.env`.
2. أدخل `FIREBASE_API_KEY` و`FIREBASE_PROJECT_ID`.
3. وفّر بيانات اعتماد Firebase Admin محليًا عبر `GOOGLE_APPLICATION_CREDENTIALS` أو Application Default Credentials.
4. أدخل مفتاح ImgBB في `IMGBB_API_KEY`.
5. ثبّت الحزم وشغّل الاختبارات والخادم:

```bash
npm install
npm test
npm start
```

افتح `http://localhost:3000` للمتجر و`http://localhost:3000/admin/` للإدارة. فحص الخدمة متاح في `/health`.

## إعداد Firebase والمدير الرئيسي

- فعّل Cloud Firestore وEmail/Password في Firebase Authentication.
- انشر القواعد والفهارس من جذر المشروع باستخدام Firebase CLI:

```bash
firebase use --add
firebase deploy --only firestore:rules,firestore:indexes
```

- تأكد أن مجموعة `admins` فارغة عند أول تهيئة.
- شغّل من جذر المشروع في طرفية تفاعلية:

```bash
npm run bootstrap:super-admin
```

تنشئ الأداة حساب Firebase Authentication للبريد الثابت `karempr86@gmail.com` وتطلب كلمة مرور لا تقل عن 12 محرفًا مرتين دون إظهارها أو حفظها. كما تضيف custom claim ومستند `admins/{UID}`. إذا كانت مجموعة `admins` غير فارغة أو كان الحساب موجودًا مسبقًا، تتوقف الأداة بدل تغيير الصلاحيات أو كلمة المرور تلقائيًا.

## وظائف المشروع

- واجهة متجر للكيبورد والماوس والشاشات والسماعات ومكونات الكمبيوتر والإكسسوارات.
- تصفح المنتجات والتفاصيل والسلة وإرسال الطلب.
- مراجعة الأسعار والمخزون في الخادم قبل تسجيل الطلب؛ لا يثق الخادم بالسعر المرسل من المتصفح.
- إدارة المنتجات والطلبات من لوحة محمية بمصادقة Firebase والتحقق من مستند `admins/{UID}`.
- رفع صور JPG/PNG/WebP حتى 5MB إلى ImgBB من الخادم فقط.
- عند إلغاء الطلب، يعيد الخادم المخزون مرة واحدة. لا يسمح بإعادة تفعيل الطلب الملغي حتى لا يصبح المخزون غير دقيق.
- بعد حفظ الطلب، تعرض واجهة العميل رابط واتساب لإرسال تفاصيل الطلب إلى المتجر.

## قواعد الأمان

- `firestore.rules` يمنع الكتابة المباشرة من المتصفح، ويمنع قراءة الطلبات والمدراء مباشرة.
- جميع عمليات الإدارة تمر عبر Backend ويتحقق من Firebase ID token وصلاحية سجل المدير.
- لا تضع أسرارًا في `customer/` أو `admin/` أو أي ملف يرفع إلى Vercel.
- لا ترفع `.env` أو مفاتيح الخدمة أو مفتاح ImgBB إلى GitHub.
- حدّد `ALLOWED_ORIGINS` على نطاقي المتجر والإدارة الفعليين فقط.

## الاختبارات وحدود التحقق

`npm test` يشغّل اختبارات وحدات التحقق من مدخلات المنتجات والطلبات وصلاحيات المدير. لا يمكن اختبار عمليات Firebase وImgBB الحقيقية دون بيانات اعتماد المشروع الفعلية. بعد ضبط Firebase وImgBB، اختبر إضافة منتج وتعديله وحذفه، ثم أرسل طلبًا وألغِه وتأكد من تحديث المخزون.
