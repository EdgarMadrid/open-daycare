import { AppShell } from "@/components/layout/AppShell";
import { KidsPageHeader } from "@/components/kids/KidsPageHeader";
import { KidListSection } from "@/components/kids/KidListSection";
import { MOCK_KIDS } from "@/data/mock-kids";

export default function KidsPage() {
  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[880px] px-5 pb-20 pt-[34px] sm:px-10">
        <KidsPageHeader />
        <KidListSection kids={MOCK_KIDS} />
      </div>
    </AppShell>
  );
}
