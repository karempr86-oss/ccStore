# CC Store

متجر عربي متجاوب لإكسسوارات وقطع غيار الكمبيوتر، مع واجهة إدارة منفصلة. واجهة العميل ولوحة الإدارة تتصلان بخادم Express؛ عمليات Firestore الحساسة لا تُنفّذ من المتصفح.

## مراحل التنفيذ الخمس

1. **الأساس والأمان:** إعداد الخادم، متغيرات البيئة، قواعد Firestore، والتحقق من صلاحيات المدير.
2. **واجهة المتجر:** تصميم Style الأصلي مع فيديو الخلفية نفسه، وأقسام Gaming Keyboards وGaming Mouse وMonitors وHeadsets وPC Components وMouse Pads وGaming Accessories. بيانات بطاقات المنتجات تأتي من Firestore عبر Backend، ثم التفاصيل والسلة وCheckout مع التحقق من المخزون.
3. **لوحة الإدارة:** تسجيل الدخول، الإحصاءات، وإضافة/تعديل/حذف المنتجات.
4. **إدارة الطلبات والصور:** تغيير الحالات، فتح محادثة WhatsApp المتجر على `201129232386` بعد حفظ الطلب برسالة تشمل العميل والقطع والكميات والأسعار والإجمالي وروابط الصور، ورفع الصور إلى ImgBB من الخادم فقط.
5. **التشغيل والتحقق:** إرشادات الإعداد والاختبارات المحدودة المتاحة دون بيانات اعتماد المشروع.

## المتطلبات والإعداد

- Node.js 20 أو أحدث وnpm.
- مشروع Firebase مع Cloud Firestore وFirebase Authentication.
- حساب ImgBB. لا تستخدم Firebase Storage.

1. انسخ `.env.example` إلى `.env` في جذر المشروع.
2. املأ `FIREBASE_API_KEY` و`FIREBASE_PROJECT_ID` من إعدادات مشروع Firebase. يبقى مفتاح Firebase في الخادم ولا يُرسل إلى المتصفح.
3. أنشئ بيانات اعتماد Backend عبر Application Default Credentials (`gcloud auth application-default login`) أو حدّد مسار ملف حساب الخدمة في `GOOGLE_APPLICATION_CREDENTIALS`. لا تضف ملف الحساب إلى Git.
4. ضع مفتاح ImgBB في `IMGBB_API_KEY` داخل `.env` فقط. المفتاح الذي أُرسل ضمن المحادثة ينبغي إلغاؤه/تدويره وإصدار مفتاح جديد قبل الاستخدام.
5. ثبّت الحزم المطلوبة:

   ```powershell
   npm install
   ```

6. فعّل Email/Password من Firebase Authentication، وتأكد أن مجموعة `admins` فارغة عند التهيئة الأولى، ثم شغّل أداة تهيئة المدير الرئيسي من طرفية تفاعلية:

   ```powershell
   npm run bootstrap:super-admin
   ```

   تنشئ الأداة حساب Firebase Authentication للبريد الثابت `karempr86@gmail.com`، وتطلب كلمة مرور لا تقل عن 12 محرفًا مرتين دون إظهارها أو حفظها في ملف. كما تضيف custom claim باسم `super_admin` ومستند `admins/{UID}` عبر Firebase Admin SDK. لا يمكن تغيير البريد من متغير بيئة، ولا يوجد endpoint عام لمنح صلاحيات الإدارة. إذا كانت هناك سجلات Admin أخرى أو حساب Auth غير مرتبط مسبقًا، تتوقف الأداة بدل استبدال كلمة المرور أو تعديل الصلاحيات؛ التشغيل المتكرر بعد نجاح التهيئة آمن ولا يغيّر الحساب. إذا فشلت التهيئة جزئيًا، راجع Firebase Authentication وFirestore قبل إعادة المحاولة.
7. اختبر المشروع وشغّل الخادم:

   ```powershell
   npm test
   npm start
   ```

   افتح `http://localhost:3000` للمتجر و`http://localhost:3000/admin/` للإدارة. فحص الخدمة متاح في `/health`.

   بعد تحديد مشروع Firebase، انشر القواعد والفهرس باستخدام Firebase CLI:

   ```powershell
   firebase use --add
   firebase deploy --only firestore:rules,firestore:indexes
   ```

لن تعمل عمليات قاعدة البيانات أو رفع الصور قبل إعداد بيانات الاعتماد ومتغيرات `.env`. لا توجد بيانات منتجات تجريبية مضمّنة؛ أضف أول منتج من لوحة الإدارة بعد إعداد المشروع.

## الأمان والبيانات

- لا يوجد Firebase SDK أو مفتاح ImgBB في ملفات JavaScript العامة. تسجيل دخول المدير يتم عبر Firebase Authentication، ثم يتحقق الخادم من Firebase ID token ومستند `admins/{uid}` في كل طلب إداري. دور Super Admin يتطلب تطابق البريد المحدد وUID وcustom claim الخادمي.
- مفتاح Firebase API المطلوب لواجهة Authentication يبقى في الخادم، كما تبقى بيانات اعتماد Firebase Admin ومفتاح ImgBB في متغيرات البيئة.
- `firestore.rules` يمنع الكتابة والقراءة المباشرة للطلبات والمدراء والكتابة إلى المنتجات. قراءة المنتج المتاح مسموحة فقط عند استخدام Firebase Client؛ واجهات المشروع تستخدم الخادم.
- لا تُعدّل قواعد الخادم الخاصة بـ Firestore لتسمح للعميل بالكتابة. Firebase Admin SDK يتجاوز قواعد Firestore، ولذلك يفرض الخادم مصادقة المدير والتحقق من دوره قبل عمليات الإدارة.
- يراجع الخادم سعر المنتج ومخزونه من Firestore عند إنشاء الطلب ضمن معاملة، ولا يثق بالسعر القادم من المتصفح. يقلل المخزون ذريًا، ويعيده عند إلغاء الطلب مرة واحدة فقط.
- يقبل رفع الصور JPG وPNG وWebP بحد أقصى 5MB، ولا يتصل بـ ImgBB إلا الخادم.
- استخدم HTTPS في الإنتاج، واسمح بأصول محددة فقط في `ALLOWED_ORIGINS` عند استضافة الواجهة على نطاق آخر. الافتراضي هو تقديم الواجهة وAPI من المصدر نفسه.
- مفتاح Firebase Web API ليس بديلًا عن قواعد Firestore أو صلاحيات Backend. لا تضع مفاتيح الخدمة أو الأسرار في ملفات العميل أو المستودع.

## هيكل البيانات

### `products`

`name`, `price`, `description`, `category`, `specifications`, `imageUrl`, `stock`, `available`, `createdAt`, `updatedAt`. التصنيفات المعتمدة: `Gaming Keyboards`, `Gaming Mouse`, `Monitors`, `Headsets`, `PC Components`, `Mouse Pads`, `Gaming Accessories`.

### `orders`

`orderId`, `customerName`, `customerPhone`, `customerAddress`, `notes`, `items`, `totalPrice`, `status`, `createdAt`. يحتوي كل عنصر طلب على `productId`, `name`, `price`, `quantity`, و`imageUrl` كلقطة وقت الشراء.

### `admins`

`uid`, `email`, `role`, `createdAt`. التهيئة الأولى تنشئ حساب `karempr86@gmail.com` بدور `super_admin`؛ لا تُمنح الصلاحية تلقائيًا لأي مستخدم آخر، ولا تسمح قواعد Firestore بالكتابة المباشرة إلى المجموعة. لا يوجد مسار عام لإنشاء حسابات Admin إضافية.

الحالات: `Pending`, `Confirmed`, `Preparing`, `Shipped`, `Completed`, `Cancelled`.

## الفحص

`npm test` يشغّل اختبارات التحقق من مدخلات المنتجات والطلبات. فحص عمليات Firebase الفعلية (إضافة/تعديل/حذف منتج، إرسال طلب، وتغيير حالته) يتطلب إعداد مشروع Firebase وحساب مدير وImgBB أولًا؛ لم تُنفّذ هذه العمليات على المشروع المرسل لأن بيانات اعتماد Backend وخدمة ImgBB غير متاحة في بيئة العمل. بعد الإعداد، نفّذ دورة الاختبار من الواجهتين: أضف منتجًا، عدّله، احذفه؛ ثم أعد إضافة منتج متاح، أرسل طلبًا من واجهة العميل، وغيّر حالته أو ألغِه من لوحة الإدارة للتحقق من المخزون. فهرس Firestore المطلوب لاستعلام المنتجات مضمّن في `firestore.indexes.json`.

واجهة العميل ولوحة الإدارة تعرضان ملف `Style/background.mp4` الأصلي من خلال `/style-reference/background.mp4`، كما تُقدّم صفحة العميل ورقة الأنماط الأصلية من Style عبر `/style-reference/style.css`. يقتصر تقديم مجلد Style العام على الفيديو والصور، ولا تُعرض ملفات HTML أو JavaScript المرجعية. تم التحقق من تشغيل الفيديو في متصفح محلي بدقة 1280×720.
