import { verifySession } from "@/lib/auth/session";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySession();

  if (!session || session.role !== 'admin') {
    redirect("/dashboard");
  }

  return (
    <>
      {children}
    </>
  );
}
