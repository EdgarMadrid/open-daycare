import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { AllergyNotice } from "@/components/kids/AllergyNotice";
import { KidActionsPanel } from "@/components/kids/KidActionsPanel";
import { KidInfoTable } from "@/components/kids/KidInfoTable";
import { KidBackLink, KidProfileHeader } from "@/components/kids/KidProfileHeader";
import { MOCK_KIDS } from "@/data/mock-kids";

interface KidProfilePageProps {
  params: Promise<{ id: string }>;
}

export const instant = false;

export function generateStaticParams() {
  return MOCK_KIDS.map((kid) => ({ id: kid.id }));
}

export async function generateMetadata({ params }: KidProfilePageProps): Promise<Metadata> {
  const { id } = await params;
  const kid = MOCK_KIDS.find((candidate) => candidate.id === id);
  return { title: kid ? `${kid.fullName} · OpenDayCare` : "OpenDayCare" };
}

export default async function KidProfilePage({ params }: KidProfilePageProps) {
  const { id } = await params;
  const kid = MOCK_KIDS.find((candidate) => candidate.id === id);
  if (!kid) notFound();

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[820px] px-5 pb-20 pt-[34px] sm:px-10">
        <KidBackLink />
        <div className="flex flex-wrap items-start gap-[26px]">
          <div className="flex min-w-[300px] max-md:min-w-0 flex-1 flex-col gap-[18px]">
            <KidProfileHeader kid={kid} />
            <AllergyNotice kid={kid} />
            <KidInfoTable kid={kid} />
          </div>
          <KidActionsPanel kid={kid} />
        </div>
      </div>
    </AppShell>
  );
}
