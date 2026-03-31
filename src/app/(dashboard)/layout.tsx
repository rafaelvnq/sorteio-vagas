import { verifySession } from "@/lib/auth/session";
import { Sidebar } from "@/components/navigation/sidebar";
import { redirect } from "next/navigation";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySession();

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar session={session} />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
