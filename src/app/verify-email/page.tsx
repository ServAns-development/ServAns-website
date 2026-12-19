import type { Metadata } from "next";
import { VerifyEmail } from "@/components/verify-email";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Confirm email",
  robots: { index: false, follow: false },
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  return <VerifyEmail token={token} />;
}
