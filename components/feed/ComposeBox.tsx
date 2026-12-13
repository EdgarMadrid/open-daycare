"use client";

import { useNewPost } from "@/components/feed/NewPostContext";
import { Avatar } from "@/components/ui/Avatar";
import { Icon } from "@/components/ui/Icon";

export function ComposeBox() {
  const { openModal } = useNewPost();
  return (
    <button
      type="button"
      onClick={openModal}
      className="mb-6 flex w-full items-center gap-[14px] rounded-[18px] border border-[#ECE0D0] bg-[#FFFDF9] px-[18px] py-[14px] text-left shadow-[0_4px_14px_-10px_rgba(120,90,60,.4)]"
    >
      <Avatar initials="C" bg="#F2937A" text="#FFFFFF" size={40} />
      <span className="flex-1 text-[15px] text-[#A89A8B]">Compartí un momento…</span>
      <span className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-[#FBE3D8] text-[#E0654A]">
        <Icon name="camera" size={19} />
      </span>
    </button>
  );
}
