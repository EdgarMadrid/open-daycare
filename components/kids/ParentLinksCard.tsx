"use client";

import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { buildMockParent, type MockKid } from "@/data/mock-kids";
import { LinkParentModal } from "@/components/kids/LinkParentModal";

interface ParentLinksCardProps {
  kid: MockKid;
}

export function ParentLinksCard({ kid }: ParentLinksCardProps) {
  const [parents, setParents] = useState(kid.parents);
  const [modalOpen, setModalOpen] = useState(false);

  const handleSubmit = (input: Parameters<typeof buildMockParent>[0]) => {
    setParents((prev) => [...prev, buildMockParent(input, prev)]);
    // El modal NO se cierra aquí: muestra la vista de éxito con el código
    // devuelto por el server; el usuario cierra con "Listo" / X / Esc.
  };

  return (
    <div className="rounded-2xl border border-[#ECE0D0] bg-[#FFFDF9] px-[18px] py-4">
      <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[.8px] text-[#8A7C6D]">
        PADRES VINCULADOS
      </div>
      <div className="flex flex-col gap-[14px]">
        {parents.map((parent) => (
          <div key={parent.id} className="flex items-center gap-3">
            <Avatar initials={parent.initials} bg={parent.avatarColor} text="#FFFFFF" size={40} />
            <div className="min-w-0 flex-1">
              <div className="text-[14.5px] font-extrabold text-[#3F362E]">{parent.name}</div>
              <div className="text-[12.5px] text-[#A89A8B]">
                {parent.relation} · {parent.note}
              </div>
            </div>
            <Badge
              size="small"
              bg={parent.status === "active" ? "#CFEBD8" : "#F7E7A6"}
              text={parent.status === "active" ? "#3E9B6C" : "#9A7B1E"}
            >
              {parent.status === "active" ? "ACTIVA" : "PENDIENTE"}
            </Badge>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex cursor-pointer items-center gap-3 border-none bg-transparent p-0 pb-0 pt-2 text-left"
        >
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full border-[1.5px] border-dashed border-[#D8CBBA] text-[#B0A290]">
            <Icon name="plus" size={18} strokeWidth={2.2} />
          </span>
          <span className="text-[14.5px] font-extrabold text-[#C5503A]">
            Vincular otro padre
          </span>
        </button>
      </div>
      <LinkParentModal
        childId={kid.id}
        kidFullName={kid.fullName}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
