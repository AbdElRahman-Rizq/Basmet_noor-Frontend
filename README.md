# بصمة نور — لوحة الإدارة (Admin Frontend)

واجهة إدارة عربية (RTL) لنظام بصمة نور، منفصلة عن الـ backend الخاص بـ Laravel.

## التقنيات

- Vite + React 18 + TypeScript
- Tailwind CSS v4 (عبر `@tailwindcss/vite`)
- react-router-dom
- خط Cairo عبر `@fontsource` (مع Tajawal كاحتياطي)
- `<html lang="ar" dir="rtl">` — كل نصوص الواجهة بالعربية

## التشغيل

```bash
npm install
npm run dev      # خادم التطوير — http://localhost:5173
```

خادم التطوير يحوّل طلبات `/api/*` تلقائيًا إلى تطبيق Laravel عبر Docker
(المنفذ الافتراضي `8000`، معرّف في ثابت `API_PROXY_TARGET` داخل `vite.config.ts`).
بهذا لا حاجة لأي تعديل CORS في الـ backend أثناء التطوير.

> **ملاحظة إنتاج:** النشر الفعلي يحتاج إعداد CORS صحيح في Laravel أو نشر
> الواجهة على نفس الأصل (same-origin).

## البناء

```bash
npm run build    # tsc -b && vite build → dist/
npm run preview  # معاينة نسخة الإنتاج محليًا
npm run lint     # oxlint
```

## متغيرات البيئة

انسخ `.env.example` إلى `.env` (مُستثنى من git):

| المتغير | الوصف |
| --- | --- |
| `VITE_API_BASE_URL` | أساس مسار الـ API. في التطوير `/api/v1` (عبر الـ proxy)، وفي الإنتاج يمكن أن يكون أصلًا مطلقًا. |

## المستندات

- `docs/FRONTEND_HANDOFF.md` — سجل القرارات وعقد الـ API وما تم/ما هو معلّق.
