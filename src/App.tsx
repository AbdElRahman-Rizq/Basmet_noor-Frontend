function App() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <h1 className="text-3xl font-bold text-slate-900">بصمة نور</h1>
        <p className="mt-3 text-slate-600">
          لوحة الإدارة — قيد الإنشاء. هذه الصفحة للتأكد من أن الواجهة تعمل
          بالاتجاه من اليمين إلى اليسار (RTL).
        </p>
        <p dir="ltr" className="mt-4 font-mono text-sm text-slate-400">
          Basma Noor Admin — RTL smoke page
        </p>
      </div>
    </main>
  )
}

export default App
