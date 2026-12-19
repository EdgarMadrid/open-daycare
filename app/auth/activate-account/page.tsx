import { AuthActivateScreen } from "@/components/auth/AuthActivateScreen";

export default async function ActivateAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  return <AuthActivateScreen initialCode={code ?? ""} />;
}
