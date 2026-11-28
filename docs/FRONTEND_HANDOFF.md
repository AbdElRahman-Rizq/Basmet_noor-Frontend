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
| الخط | Cairo (أساسي) + Tajawal (احتياطي) عبر `@fontsource` | مطلوب؛ خطوط عربية مقروءة، self-hosted بلا CDN |
| RTL | `<html lang="ar" dir="rtl">` في `index.html` + Tailwind logical properties | مطلوب؛ كل النصوص عربية |
| State | React Context فقط (`src/auth/AuthContext.tsx`) | ممنوع state library |
| Auth | Sanctum bearer tokens فقط في `localStorage` | لا cookie/SPA mode، لا CSRF |
| API base | `VITE_API_BASE_URL=/api/v1` (نسبي) | عبر Vite dev proxy؛ لا CORS في التطوير |

## 3. هيكل المجلدات

```
basma-noor-frontend/
├── index.html                  # lang="ar" dir="rtl"
├── vite.config.ts              # Tailwind plugin + /api proxy (API_PROXY_TARGET)
├── .env.example / .env         # VITE_API_BASE_URL (‎.env‎ مُستثنى من git)
├── docs/FRONTEND_HANDOFF.md    # هذا الملف
└── src/
    ├── api/
    │   ├── client.ts           # fetch wrapper + ApiError + منطق 401
    │   ├── token.ts            # tokenStorage — localStorage key: `basma_noor_token`
    │   ├── types.ts            # Envelope + User + LoginResponse types
    │   ├── auth.ts             # authApi: login / me / logout
    │   └── index.ts            # exports
    ├── auth/AuthContext.tsx    # user/loading/login/logout context
    ├── components/ProtectedRoute.tsx
    ├── layouts/AdminLayout.tsx # sidebar + header + nav + logout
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

1. **P-32 — endpoint دخول الموظفين غير موجود.** لا يوجد `POST /api/v1/login`
   في `routes/api.php` ولا أي `createToken` في `app/`. قرار P-32 ما زال معلقًا
   (email أم mobile كـ identifier). الواجهة موصولة بالعقد المفترض
   `{ identifier, password }` → `data.token` (**افتراض غير مُتحقق** —
   يجب تأكيد شكل الاستجابة عند تنفيذ الـ endpoint). تسجيل الدخول **محظور
   فعليًا** حتى يُبنى في الـ backend — لا توجد mock tokens.
2. **بوابة ولي الأمر** (parent portal) — غير موجودة في الـ backend بعد (P-01).
3. **واجهة التقييمات** — الـ endpoints موجودة في الـ backend لكن لا UI بعد.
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
