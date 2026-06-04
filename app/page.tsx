import AuditTool from "@/components/AuditTool";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-white font-sans text-slate-900">
      <SiteHeader />
      <main className="flex-1">
        <AuditTool />
      </main>
      <SiteFooter />
    </div>
  );
}
