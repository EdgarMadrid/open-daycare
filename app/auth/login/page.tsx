import { AuthLoginScreen } from "@/components/auth/AuthLoginScreen";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ activated?: string }>;
}) {
  const { activated } = await searchParams;
  return <AuthLoginScreen activated={activated === "1"} />;
}
