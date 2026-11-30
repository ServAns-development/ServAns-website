import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { AuthForm } from "@/components/auth-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string }>;
}) {
  const user = await getCurrentUser();
  // Signed-in users can still open this page to add another account.
  const adding = (await searchParams).add === "1" && Boolean(user);
  if (!adding && user) {
    redirect("/dashboard");
  }
  return <AuthForm mode="login" adding={adding} />;
}
