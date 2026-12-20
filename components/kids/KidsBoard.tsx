"use client";

import { useState } from "react";
import type { MockKid } from "@/data/mock-kids";
import { buildMockKid } from "@/data/mock-kids";
import { KidsPageHeader } from "./KidsPageHeader";
import { KidsBrowser } from "./KidsBrowser";
import { AddKidModal } from "./AddKidModal";

interface KidsBoardProps {
  kids: MockKid[];
  rooms: string[];
}

interface KidCreatedResponse {
  child: { id: string };
}

export function KidsBoard({ kids: initialKids, rooms }: KidsBoardProps) {
  const [kids, setKids] = useState(initialKids);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<string | undefined>();

  return (
    <>
      <KidsPageHeader onAddKid={() => setModalOpen(true)} />
      <KidsBrowser kids={kids} rooms={rooms} />
      <AddKidModal
        open={modalOpen}
        rooms={rooms}
        saving={saving}
        apiError={apiError}
        onClose={() => {
          setApiError(undefined);
          setModalOpen(false);
        }}
        onSaved={async (input) => {
          setSaving(true);
          setApiError(undefined);
          try {
            const response = await fetch("/api/kids", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(input),
            });
            if (!response.ok) {
              const { error } = (await response.json()) as { error?: string };
              setApiError(error ?? "No se pudo guardar el niño");
              return;
            }
            const { child } = (await response.json()) as KidCreatedResponse;
            setKids((prev) => [
              ...prev,
              { ...buildMockKid(input, prev), id: child.id },
            ]);
            setModalOpen(false);
          } catch {
            setApiError("No se pudo guardar el niño");
          } finally {
            setSaving(false);
          }
        }}
      />
    </>
  );
}
