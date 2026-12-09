import { AppShell } from "@/components/layout/AppShell";
import { KidsBoard } from "@/components/kids/KidsBoard";
import { MOCK_KIDS } from "@/data/mock-kids";

export default function KidsPage() {
  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[880px] px-5 pb-20 pt-[34px] sm:px-10">
        <KidsBoard kids={MOCK_KIDS} />
      </div>
    </AppShell>
  );
}
