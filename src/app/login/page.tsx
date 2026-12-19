import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { safeNextPath } from "@/lib/next-path";
import { googleConfigured, googleOAuthMessage } from "@/lib/google-oauth";
import { AuthForm } from "@/components/auth-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string; next?: string; google?: string }>;
}) {
  const user = await getCurrentUser();
  const params = await searchParams;
  // Signed-in users can still open this page to add another account.
  const adding = params.add === "1" && Boolean(user);
  if (!adding && user) {
    redirect(safeNextPath(params.next) ?? "/dashboard");
  }
  return (
    <AuthForm
      mode="login"
      adding={adding}
      next={params.next}
      googleEnabled={googleConfigured()}
      initialError={googleOAuthMessage(params.google) ?? ""}
    />
  );
}
