"use client";

import { useState } from "react";
import type { MockKid } from "@/data/mock-kids";
import { buildMockKid } from "@/data/mock-kids";
import { KidsPageHeader } from "./KidsPageHeader";
import { KidsBrowser } from "./KidsBrowser";
import { AddKidModal } from "./AddKidModal";

interface KidsBoardProps {
  kids: MockKid[];
}

export function KidsBoard({ kids: initialKids }: KidsBoardProps) {
  const [kids, setKids] = useState(initialKids);
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <KidsPageHeader onAddKid={() => setModalOpen(true)} />
      <KidsBrowser kids={kids} />
      <AddKidModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={(input) => {
          setKids((prev) => [...prev, buildMockKid(input, prev)]);
          setModalOpen(false);
        }}
      />
    </>
  );
}
