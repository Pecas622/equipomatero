import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <div className="min-h-screen bg-[#f7f6f3] md:grid md:grid-cols-[220px_1fr]">
      <AdminNav email={user.email ?? ""} />
      <div className="min-w-0 px-4 pb-24 pt-6 sm:px-8 md:pt-10">{children}</div>
    </div>
  );
}
