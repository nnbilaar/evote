import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Masuk admin", robots: { index: false } };

export default async function AdminLoginPage() {
  if (await isAdmin()) redirect("/admin");
  return (
    <div className="narrow stack" style={{ "--gap": "1.25rem" } as React.CSSProperties}>
      <h1 style={{ fontSize: "2rem" }}>Masuk admin</h1>
      <LoginForm />
    </div>
  );
}
