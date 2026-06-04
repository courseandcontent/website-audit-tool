export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
            C
          </span>
          <span className="text-lg font-bold text-slate-900">
            Course <span className="text-blue-600">&amp;</span> Content
          </span>
        </a>
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 sm:flex">
          <a href="#audit-results" className="transition hover:text-blue-600">
            Report
          </a>
          <a href="#lead-form" className="transition hover:text-blue-600">
            Consultation
          </a>
        </nav>
        <a
          href="#lead-form"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Get Help
        </a>
      </div>
    </header>
  );
}
