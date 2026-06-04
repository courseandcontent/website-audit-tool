export default function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center text-sm text-slate-500 sm:flex-row sm:px-6 sm:text-left">
        <p>
          © {new Date().getFullYear()} Course &amp; Content. All rights
          reserved.
        </p>
        <p>Free Website SEO Audit Tool</p>
      </div>
    </footer>
  );
}
