import { MOCK_INVITE } from "@/data/mock-invites";
import { Avatar } from "@/components/ui/Avatar";

export function InviteeCard() {
  const invite = MOCK_INVITE;
  return (
    <div className="mb-[22px] flex items-center gap-[14px] rounded-[16px] border-[1.5px] border-[#EADFD0] bg-white px-[16px] py-[14px]">
      <Avatar
        initials={invite.kidInitial}
        bg={invite.kidAvatarColor}
        text={invite.kidAvatarTextColor}
        size={44}
        fontSize={19}
      />
      <div>
        <div className="text-[13px] text-[#94887B]">Te invitaron a seguir a</div>
        <div className="font-(family-name:--font-fredoka) text-[17px] font-semibold text-[#3F362E]">
          {invite.kidName} · {invite.kidRoom}
        </div>
      </div>
    </div>
  );
}
