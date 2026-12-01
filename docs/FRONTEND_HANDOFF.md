# بصمة نور — Frontend Handoff

> آخر تحديث: 2026-11-28 — Run 1 (scaffold + API layer + auth shell).
> القاعدة الدائمة: **مهمة واحدة = commit واحد**، ويُحدَّث هذا الملف قبل التوقف.

## 1. نظرة عامة

لوحة إدارة عربية (RTL) لنظام بصمة نور، منفصلة تمامًا عن الـ backend
(`D:\Programing\بصمة نور` — Laravel). لا تغيير على الـ backend في هذا الريبو.

## 2. قرارات التقنية (Stack Decisions)

| القرار | الاختيار | السبب |
| --- | --- | --- |
| Framework | Vite + React 18 + TypeScript | مطلوب صراحةً في المهمة |
| Routing | react-router-dom v7 | مطلوب |
| Styling | Tailwind CSS v4 عبر `@tailwindcss/vite` | مطلوب؛ بدون ملف `tailwind.config` |
| الخط | Cairo فقط (400–900) عبر `@fontsource/cairo`؛ احتياطي النظام Tahoma | هوية basmatnoor.com؛ أُزيل Tajawal من الـ bundle، self-hosted بلا CDN |
| RTL | `<html lang="ar" dir="rtl">` في `index.html` + Tailwind logical properties | مطلوب؛ كل النصوص عربية |
| State | React Context فقط (`src/auth/AuthContext.tsx`) | ممنوع state library |
| Auth | Sanctum bearer tokens فقط في `localStorage` | لا cookie/SPA mode، لا CSRF |
| API base | `VITE_API_BASE_URL=/api/v1` (نسبي) | عبر Vite dev proxy؛ لا CORS في التطوير |

## 2.1 نظام التصميم (Design System)

الهوية البصرية مطابقة لموقع https://basmatnoor.com/ (القيم مستخرجة حرفيًا من CSS الموقع).
كل القيم معرّفة كـ theme variables في `src/index.css` داخل `@theme`، وتُستخدم عبر
utilities بالبادئة `bn-*` (مثل `bg-bn-cream`، `text-bn-green-dark`). ممنوع استخدام ألوان
Tailwind الافتراضية (slate/sky...) أو قيم hex مباشرة في المكوّنات.

### الألوان

| Token | القيمة | الاستخدام |
| --- | --- | --- |
| `bn-green` | `#86BA38` | اللون الأساسي (primary) |
| `bn-green-dark` | `#2D512C` | نص الأزرار الثانوية، العنصر النشط في القائمة، الشعار النصي |
| `bn-green-light` | `#B7DF74` | تدرج أخضر فاتح |
| `bn-green-hover` | `#75A42F` | hover للزر الأساسي |
| `bn-green-tint` | `#F1F5E9` | خلفية العنصر النشط في القائمة والشارات |
| `bn-cream` | `#F8FAF3` | خلفية الصفحة |
| `bn-dark` | `#223527` | العناوين |
| `bn-ink` | `#28322A` | نص المحتوى |
| `bn-muted` | `#69766E` | نص ثانوي |
| `bn-border` | `#E5EADE` | الحدود |
| `bn-white` | `#FFFFFF` | البطاقات والشريط الجانبي والـ header |
| `bn-pink` | `#C0505E` | لون تمييز (accent) |
| `bn-error` | `#B42318` | الأخطاء |
| `bn-warning` | `#F59E0B` | التحذيرات |
| `bn-success` | `#86BA38` | النجاح |

ملاحظة: `bn-green-tint` اشتُق من متطلب «خلفية خضراء خفيفة `#F1F5E9`» للعنصر النشط.

### الخطوط

- Cairo فقط (أوزان 400 إلى 900) عبر `@fontsource/cairo`، مستوردة في أول `src/index.css`.
- `--font-sans: "Cairo", Tahoma, sans-serif`.
- العناوين: وزن 900، `line-height: 1.35`. النص: `line-height: 1.9`.

### قواعد المكوّنات (classes جاهزة في `@layer components`)

| Class | القواعد |
| --- | --- |
| `bn-btn-primary` | padding `14px 28px`، radius `14px`، وزن 800، خلفية green، نص أبيض، ظل `0 10px 25px rgba(134,186,56,.30)`، hover: `#75A42F` + `translateY(-3px)` |
| `bn-btn-secondary` | نفس الأبعاد، خلفية بيضاء، حد `1.5px` بلون border، نص green-dark، hover: خلفية cream + حد green |
| `bn-card` | خلفية بيضاء، radius `20px`، ظل `0 15px 35px rgba(0,0,0,.08)` |
| `bn-input` | خلفية بيضاء، حد `1.5px`، radius `12px`، focus: حد green + حلقة `rgba(134,186,56,.25)` |

استثناء موثّق: زر تسجيل الخروج في الـ header يصغّر الـ padding (`!px-5 !py-2`) ليناسب الشريط.

### الهيكل

- خلفية الصفحة cream. الشريط الجانبي أبيض بحد `bn-border`. الـ header أبيض بحد سفلي.
- عنصر القائمة النشط: نص `bn-green-dark` على خلفية `bn-green-tint`.
- الشعار: `src/assets/logo.png` عبر المكوّن `src/components/Logo.tsx`
  (`import.meta.glob`). إن لم يوجد الملف يعرض النص «بصمة نور» بلون green-dark
  دون أن ينكسر الـ build.

## 3. هيكل المجلدات

```
basma-noor-frontend/
├── index.html                  # lang="ar" dir="rtl"
├── vite.config.ts              # Tailwind plugin + /api proxy (API_PROXY_TARGET)
├── .env.example / .env         # VITE_API_BASE_URL (‎.env‎ مُستثنى من git)
├── docs/FRONTEND_HANDOFF.md    # هذا الملف
└── src/
    ├── assets/logo.png
    ├── App.tsx                 # routes
    ├── api/
    │   ├── client.ts           # fetch wrapper + ApiError + منطق 401
    │   ├── token.ts            # tokenStorage — localStorage key: `basma_noor_token`
    │   ├── types.ts            # Envelope + Page + User + Child + CaseFile types
    │   ├── auth.ts             # authApi: login / me / logout
    │   ├── branches.ts         # branchesApi: list
    │   ├── children.ts         # childrenApi: list / show
    │   ├── cases.ts            # casesApi: list / show + buildCasesQuery
    │   └── index.ts            # exports
    ├── auth/AuthContext.tsx    # user/loading/login/logout context
    ├── components/
    │   ├── ProtectedRoute.tsx
    │   ├── Field.tsx           # تسمية/قيمة لصفحات التفاصيل
    │   └── Logo.tsx            # شعار PNG عبر import.meta.glob + fallback نصي
    ├── layouts/AdminLayout.tsx # sidebar + header + nav + logout
    ├── lib/
    │   ├── format.ts           # formatValue / formatDate / formatDateTime
    │   └── useBranches.ts      # تحميل الفروع لفلتر الحالات
    ├── index.css                # tokens + مكوّنات bn-*
    ├── main.tsx
    ├── vite-env.d.ts           # vite/client types
    └── pages/
        ├── LoginPage.tsx
        ├── DashboardPage.tsx
        ├── ChildrenPage.tsx     # قائمة الأطفال + pagination
        ├── ChildDetailPage.tsx  # تفاصيل الطفل
        ├── CasesPage.tsx        # قائمة الحالات + فلاتر
        └── CaseDetailPage.tsx   # تفاصيل الحالة
```

## 4. عقد الـ API (مُتحقَّق منه)

الـ envelope **مُتحقَّق حيًّا** من الخادم المحلي (عبر الـ dev proxy) ومطابق
لـ `app/Support/ApiResponse.php` في الـ backend:

- نجاح: `{ "success": true, "message": "...", "data": {...}, "meta": null }`
  - ملاحظة: `data` الفارغ يُسلسل كـ `{}` وليس `null`.
- خطأ: `{ "success": false, "message": "...", "error": { "code": "...", "details": {} } }`
- أكواد الأخطاء المرصودة في اختبارات الـ backend: `UNAUTHENTICATED`,
  `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `METHOD_NOT_ALLOWED`,
  `CASE_NOT_ASSIGNED`, `SPECIALIST_NOT_ELIGIBLE`, `CASE_ALREADY_ASSIGNED`.
- `GET /api/v1/me` → `data`: `{ id, name, email, mobile, is_active,
  last_login_at, role: {id,name}|null, permissions: string[] }` (من MeController).
- `POST /api/v1/logout` → نجاح فارغ (بيانات `{}`)، يُبطل التوكن الحالي.

سلوك الـ client (`src/api/client.ts`):

- يرسل `Accept: application/json` دائمًا — **ضروري**: بدونه Laravel يعيد
  500 `Route [login] not defined` بدل 401 (تم التحقق حيًّا).
- `Authorization: Bearer <token>` من `localStorage["basma_noor_token"]`.
- أي 401: يمسح التوكن ويحوّل إلى `/login` (إلا إذا كنا على `/login` أصلًا،
  حتى لا تُمسح رسالة خطأ تسجيل الدخول بإعادة تحميل الصفحة).
- نجاح → يُرجع `data` فقط. فشل → يرمي `ApiError { status, code, message, details }`.
- فشل الشبكة → `ApiError` بكود `NETWORK_ERROR` ورسالة عربية.

## 5. ما تم بناؤه (موجود ويعمل)

- Scaffold كامل: RTL + خط Cairo + Tailwind + proxy `/api → localhost:8000`
  (ثابت `API_PROXY_TARGET` في `vite.config.ts`؛ منفذ الـ backend من
  `compose.yaml`: `${APP_PORT:-8000}`).
- API layer كامل بالـ envelope والعقد أعلاه.
- `/login`: حقول المعرف + كلمة المرور بالعربية، يستدعي `POST /api/v1/login`
  ثم `GET /api/v1/me`، يخزّن التوكن ويحوّل للوحة.
- `ProtectedRoute` + `AuthProvider`: بلا توكن → `/login`؛ فشل `/me` → مسح
  التوكن وتحويل.
- `AdminLayout`: شريط جانبي (لوحة التحكم، الأطفال، الحالات) + header باسم
  المستخدم من `/me` + زر خروج → `POST /api/v1/logout` ثم مسح التوكن.
- صفحات الأطفال والحالات: قائمة وتفاصيل فعليتان (الأطفال مع pagination، والحالات
  مع فلاتر معرّف الطفل/الفرع/الأخصائي/غير المسندة) مع روابط بين الطفل وحالاته.
  لا توجد بعد شاشات إنشاء أو تعديل.
- `npm run build` ✅ و `npm run dev` ✅ (vite على :5173).

## 6. ما هو معلّق / محظور (Blockers)

1. **P-32 — endpoint دخول الموظفين موجود لكنه مؤقت (PROVISIONAL).**
   `POST /api/v1/login` نُفّذ في الـ backend كإجراء dev-unblock فقط:
   يقبل `{ email, password }` (صيغة إيميل إلزامية، يُطبَّع lowercase)،
   يرجع `data.token` (Sanctum PAT باسم `admin-ui`)، ويفشل بـ 401
   `INVALID_CREDENTIALS` العامة أو 422 `VALIDATION_ERROR`، مع `throttle:login`.
   **قد يتغير الـ identifier إلى mobile أو كليهما** عند حسم P-32 — عندها
   تُحدَّث `authApi.login` و`LoginPage`. الواجهة متوافقة مع العقد الحالي.
2. **بوابة ولي الأمر** (parent portal) — غير موجودة في الـ backend بعد (P-01).
3. **واجهة التقييمات** — **تصحيح:** endpoints التقييمات **غير مؤكدة** في الـ backend
   (دفعة الـ catalog ما زالت قيد التنفيذ). النص السابق «الـ endpoints موجودة» كان غير دقيق.
   واجهة التقييمات خارج النطاق حاليًا، ولا تُبنى قبل تأكيد الـ routes من `routes/api.php`.
4. **إنتاج:** الـ proxy للتطوير فقط. الإنتاج يحتاج CORS صحيح في Laravel
   أو نشر same-origin.
5. **ملاحظة backend:** طلب بدون `Accept: application/json` لـ route محمي
   يعطي 500 `SERVER_ERROR` بدل 401 — يُنصح الـ backend بمعالجة موحدة؛
   الـ frontend يتجنبها بإرسال `Accept` دائمًا.

## 7. التشغيل

```bash
npm install
npm run dev      # http://localhost:5173 — proxy /api → localhost:8000
npm run build    # tsc -b && vite build → dist/
npm run preview  # معاينة الإنتاج
npm run lint     # oxlint (تحذيرات fast-refresh/set-state-in-effect غير حرجة)
```

## 8. سجل القرارات ( commits )

- `chore: scaffold react app with RTL`
- `feat: api client with envelope and token handling`
- `feat: login screen and protected admin layout`
- `docs: frontend handoff` (هذا الملف)
- `feat: design tokens css, Logo component, vite env types` (a3075d3)
- `feat: restyle admin layout with bn design tokens` (1c7b2b3)
- `style: apply basmatnoor.com design system to app shell` (3c49f90)
- `docs: record design tokens and correct assessments status`

## 9. عقد الأطفال (Children API) — 2026-12-01

مصدر هذا القسم هو كود الـ backend عند `ad1195d` (قراءة مباشرة، لا نسخ من وثائق):
`RegisterChildRequest`, `RegisterChildAction`, `ConsentInputValidator`,
`ListChildrenController`, `ShowChildController`, `FormatsChild`,
`FormatsChildListing`, `ChildPolicy`, `ChildCodeGenerator`, و`ConsentTypeSeeder`.
الـ envelope وأكواد الأخطاء العامة (`UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`,
`VALIDATION_ERROR`, `METHOD_NOT_ALLOWED`) كما في §4؛ هذا القسم يضيف ما يخص الأطفال فقط.

### 9.1 القائمة — `GET /api/v1/children`

- الصلاحية: `children.view_all`. لا يوجد بعد أي scoping بحسب المستخدم
  (`children.view_own` غير مستخدمة).
- الاستعلام: `page` (افتراضي 1) و`per_page` (افتراضي 15، ويُقيَّد بين 1 و50؛
  قيمة غير رقمية تعود إلى 15).
- `data`: مصفوفة مباشرة (وليست `data.data`) بمفاتيح العنصر:
  `id`, `child_code`, `age`, `nationality`, `neighborhood`,
  `knowledge_source_id`, `identity_verified`, `created_at`.
- `meta`: `{ current_page, last_page, per_page, total }` بجوار `data`.
- الترتيب: `created_at` ثم `id` تصاعديًا. الأطفال المحذوفون حذفًا ناعمًا مستبعدون.

### 9.2 التفاصيل — `GET /api/v1/children/{child}`

- الصلاحية: `children.view_all` وليس `children.view`. الطريق في `routes/api.php`:

  ```php
  Route::middleware('can:view,child')
      ->get('/children/{child}', ShowChildController::class);
  ```

  والسياسة في `app/Policies/ChildPolicy.php`:

  ```php
  public function view(User $actor, Child $child): bool
  {
      return $this->allows($actor, 'children.view_all');
  }
  ```

- 404 `NOT_FOUND` لمعرّف غير موجود أو محذوف حذفًا ناعمًا؛ 403 `FORBIDDEN` بلا صلاحية.
- `data` بمفاتيح: `id`, `child_code`, `age`, `nationality`, `neighborhood`,
  `knowledge_source_id`, `identity_verified`, `created_at`, `age_recorded_at`,
  `initial_problem`, `parent_id`, `updated_at`. أي أن التفاصيل تختلف عن القائمة
  ولا تطابقها.
- لا تُرجع التفاصيل الموافقات ولا `sequence_number`.

### 9.3 الإنشاء — `POST /api/v1/children`

- الصلاحية: `children.create`. النجاح **201** ورسالته `Child registered successfully`.
- الأسماء (`child_name` و`parent_name`) مدخلات طلب فقط: تُستخدم لتوليد الرمز
  ثم تُهمَل؛ لا تُخزَّن ولا تُسجَّل ولا تُرجع في أي استجابة.
- `child_code` و`sequence_number` يولّدهما الخادم فقط، ولا يُرسلهما العميل.

| المفتاح | إلزامي | القواعد |
| --- | --- | --- |
| `child_name` | نعم | string، `max:120`، يُشذَّب؛ طلب فقط |
| `parent_name` | نعم | string، `max:120`، يُشذَّب؛ طلب فقط |
| `age` | نعم | integer بين 0 و120 |
| `nationality` | نعم | string، `max:60`، يُشذَّب |
| `neighborhood` | نعم | string، `max:120`، يُشذَّب |
| `initial_problem` | نعم | string بلا حد أقصى في القواعد |
| `knowledge_source_id` | لا | nullable uuid موجود في `knowledge_sources` |
| `parent_id` | لا | nullable uuid موجود في `parents` وغير محذوف؛ omission/`null` = طفل بلا ولي أمر |
| `age_recorded_at` | لا* | date؛ **server-owned في الواجهة: الواجهة لا ترسلها أبدًا** (الخادم يستخدم تاريخ اليوم افتراضيًا)؛ قد يغلق الـ backend هذا الحقل لاحقًا. |
| `identity_verified` | لا* | boolean؛ **server-owned في الواجهة: الواجهة لا ترسلها أبدًا** (الافتراضي `false`)؛ قد يغلق الـ backend هذا الحقل لاحقًا. |
| `consents` | نعم | array بحد أدنى عنصر واحد |

`*` الحقلان مقبولان في قواعد الطلب ويستخدمهما الخادم إن أُرسلا، لكنهما مملوكان
للخادم في عقد الواجهة: لا يرسلهما العميل مطلقًا. قد يمنعهما الـ backend نهائيًا في
دفعة لاحقة. إرسال `child_code` أو `sequence_number` لا يُرفض بـ422 لأنهما غير
موجودين في القواعد؛ يُهمَلان بصمت. لا ترسلهما.

#### الموافقات (`consents[]`)

| المفتاح | إلزامي | القواعد |
| --- | --- | --- |
| `consent_type_id` | نعم | uuid |
| `consent_version` | نعم | string، `max:20`؛ **يرسله العميل ويُخزَّن كما هو** |
| `consent_text_snapshot` | نعم | string؛ **يرسله العميل ويُخزَّن كما هو** |
| `accepted_at` | لا | date؛ الافتراضي وقت الخادم، ولا يجوز أن يكون في المستقبل |
| `accepted_by_user_id` | ممنوع | `prohibited` (الموافقة ورقية في V1) |
| `recorded_by_user_id` | ممنوع | `prohibited` (يضبطه الخادم) |

- يجب إرسال عنصر واحد لكل نوع موافقة نشط وإلزامي، وبالضبط مرة واحدة لكل نوع.
  حاليًا الأنواع النشطة الثلاثة كلها إلزامية، فالعدد المطلوب = 3.
- نوع نشط غير إلزامي يُرفض أيضًا: V1 لا يدعم الموافقات الاختيارية.
- الخادم يسجّل `recorded_by_user_id` = المستخدم الحالي و`accepted_by_user_id` = `null`.
- توليد الرمز: أول حرفين A-Z (بعد uppercase وإهمال غير الحروف الإنجليزية) من كل
  اسم + رقم تسلسلي. لذلك يجب أن يحتوي كل اسم على حرفين A-Z على الأقل، وإلا فشل
  الطلب بـ`CHILD_NAME_UNCONFIRMABLE`. **الأسماء العربية الخالصة تفشل اليوم** لأن
  المولّد لا يجد أي حرف A-Z.

#### أكواد 422 الخاصة بالإنشاء

| الكود | متى | `details` |
| --- | --- | --- |
| `VALIDATION_ERROR` | أي خطأ في جدول الحقول أعلاه | أخطاء لكل حقل |
| `CONSENTS_INCOMPLETE` | نوع إلزامي ناقص | `missing_consent_type_ids` |
| `CONSENT_TYPE_INVALID` | معرّف غير معروف/غير نشط، أو نوع زائد غير إلزامي | `consent_type_ids` |
| `CONSENT_DUPLICATE` | تكرار النوع نفسه | — |
| `CONSENT_DATE_INVALID` | `accepted_at` في المستقبل | `consent_indexes` |
| `CONSENT_TYPES_NOT_CONFIGURED` | لا توجد أنواع إلزامية نشطة | — |
| `CHILD_NAME_UNCONFIRMABLE` | اسم لا يعطي حرفين A-Z | `fields` |
| `PARENT_NOT_FOUND` | سباق بعد فحص `exists` | `parent_id` |

#### استجابة 201

`data` بمفاتيح: `id`, `parent_id`, `child_code`, `sequence_number`, `age`,
`age_recorded_at`, `nationality`, `neighborhood`, `initial_problem`,
`knowledge_source_id`, `identity_verified`, `consents[]`, `created_at`, `updated_at`.

كل عنصر موافقة: `id`, `consent_type_id`, `consent_version`, `accepted_at`,
`accepted_by_user_id`, `recorded_by_user_id`, `created_at` (بدون نص الموافقة).

**تنبيه:** الاستجابة 201 لا تعيد نفس حمولة `show`. المقارنة الدقيقة:

| العملية | مفاتيح `data` |
| --- | --- |
| list | `id`, `child_code`, `age`, `nationality`, `neighborhood`, `knowledge_source_id`, `identity_verified`, `created_at` |
| show | `id`, `child_code`, `age`, `nationality`, `neighborhood`, `knowledge_source_id`, `identity_verified`, `created_at`, `age_recorded_at`, `initial_problem`, `parent_id`, `updated_at` |
| create (201) | `id`, `parent_id`, `child_code`, `sequence_number`, `age`, `age_recorded_at`, `nationality`, `neighborhood`, `initial_problem`, `knowledge_source_id`, `identity_verified`, `consents[]`, `created_at`, `updated_at` |

أي أن 201 تضيف `sequence_number` و`consents` فوق حمولة التفاصيل، والتفاصيل لا
تحتويهما. الواجهة لا يجوز أن تعامل الحمولتين كشكل واحد.

### 9.4 أنواع الموافقات (من `ConsentTypeSeeder`)

| الاسم | `is_required` | `display_order` | `is_active` |
| --- | --- | --- | --- |
| `Consent Type 01 (Placeholder)` | `true` | 1 | `true` |
| `Consent Type 02 (Placeholder)` | `true` | 2 | `true` |
| `Consent Type 03 (Placeholder)` | `true` | 3 | `true` |

الأسماء والنصوص القانونية غير معتمدة بعد (Placeholders). لا يوجد endpoint لقراءة
أنواع الموافقات، لذا لا يمكن جلب معرّفاتها من الواجهة حاليًا.

### 9.5 فروق عن العقد المتوقع (الكود هو الحاكم)

| المتوقع | الكود الفعلي |
| --- | --- |
| `show` يتطلب `children.view` | يتطلب `children.view_all` |
| الموافقة `{consent_type_id, accepted_at?}` والخادم يكتب `consent_version` و`consent_text_snapshot` | `consent_version` و`consent_text_snapshot` **إلزاميان من العميل** ويُخزَّنان كما يُرسلان |
| لا ترسل `identity_verified` أو `age_recorded_at` مطلقًا | الخادم يقبلهما اختياريًا ويستخدمهما؛ الواجهة تلتزم بعدم إرسالهما |
| 201 يعيد نفس حمولة `show` | 201 يضيف `sequence_number` و`consents`، و`show` لا يحتويهما |
| الأسماء إلزامية بلا حد أقصى | `max:120` لكل اسم + شرط حرفين A-Z لتوليد الرمز (وإلا `CHILD_NAME_UNCONFIRMABLE`) |
| `child_code`/`sequence_number` لا تُرسل | غير موجودين في القواعد، لذا يُهمَلان بصمت بدل رفضهما |

### 9.6 مفتوح

- نص الموافقة القانوني غير معتمد من المركز بعد (D-050)؛ الأسماء الحالية
  Placeholders ولا يجوز تسجيل موافقات حقيقية قبل وصول الصياغة المعتمدة.
- لا يوجد endpoint لقراءة أنواع الموافقات، لذا لا يمكن جلب `consent_type_id`
  أو النص/الإصدار المعتمد من الواجهة.
- قاعدة الأسماء اللاتينية (حرفان A-Z على الأقل في كل اسم) تحتاج قرار منتج؛
  الأسماء العربية الخالصة تفشل اليوم بـ`CHILD_NAME_UNCONFIRMABLE`.
