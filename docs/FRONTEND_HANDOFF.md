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
    ├── api/
    │   ├── client.ts           # fetch wrapper + ApiError + منطق 401
    │   ├── token.ts            # tokenStorage — localStorage key: `basma_noor_token`
    │   ├── types.ts            # Envelope + User + LoginResponse types
    │   ├── auth.ts             # authApi: login / me / logout
    │   └── index.ts            # exports
    ├── auth/AuthContext.tsx    # user/loading/login/logout context
    ├── components/
    │   ├── ProtectedRoute.tsx
    │   └── Logo.tsx            # شعار PNG عبر import.meta.glob + fallback نصي
    ├── layouts/AdminLayout.tsx # sidebar + header + nav + logout
    ├── index.css                # tokens + مكوّنات bn-*
    ├── main.tsx
    ├── vite-env.d.ts           # vite/client types
    └── pages/                  # LoginPage, DashboardPage, ChildrenPage, CasesPage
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
- صفحات الأطفال والحالات: placeholder «قريبًا».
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
