import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { getCurrentUser, homeFor } from "@/lib/auth";

export const metadata = { title: "Create account" };

export default async function SignupPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));
  return (
    <div className="card" style={{ maxWidth: 520, margin: "0 auto" }}>
      <PageHeader title="Join Topasu" subtitle="Farmers and buyers can apply for loans and order. US farmers can sell produce." />
      <SignupForm />
      <p className="muted">Already have an account? <Link href="/login">Log in</Link></p>
    </div>
  );
}
