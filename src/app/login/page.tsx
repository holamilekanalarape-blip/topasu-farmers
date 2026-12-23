import Link from "next/link";
import { LoginForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { safeInternalPath } from "@/lib/validate";
import { redirect } from "next/navigation";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  const next = safeInternalPath((await searchParams).next ?? "") || undefined;
  return (
    <div className="card" style={{ maxWidth: 480, margin: "0 auto" }}>
      <PageHeader title="Welcome back" subtitle="Log in to apply for a loan, order seeds, or manage your farm." />
      <LoginForm next={next} />
      <p className="muted">New to Topasu? <Link href="/signup">Create an account</Link></p>
    </div>
  );
}
