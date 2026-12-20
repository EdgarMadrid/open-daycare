import { Suspense } from "react";
import { AuthLoginScreen } from "@/components/auth/AuthLoginScreen";
import { io } from "next/cache";

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ activated?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ activated?: string }>;
}) {
  // Suspend prerender before reading searchParams (same pattern as the
  // activate-account page).
  await io();
  const { activated } = await searchParams;
  return <AuthLoginScreen activated={activated === "1"} />;
}
