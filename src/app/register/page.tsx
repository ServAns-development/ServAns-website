import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { safeNextPath } from "@/lib/next-path";
import { googleConfigured, googleOAuthMessage } from "@/lib/google-oauth";
import { AuthForm } from "@/components/auth-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; google?: string }>;
}) {
  const params = await searchParams;
  if (await getCurrentUser()) {
    redirect(safeNextPath(params.next) ?? "/dashboard");
  }
  return (
    <AuthForm
      mode="register"
      next={params.next}
      googleEnabled={googleConfigured()}
      initialError={googleOAuthMessage(params.google) ?? ""}
    />
  );
}
