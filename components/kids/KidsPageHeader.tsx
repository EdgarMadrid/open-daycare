import { ActionButton } from "@/components/ui/ActionButton";
import { Icon } from "@/components/ui/Icon";

export function KidsPageHeader() {
  return (
    <div className="mb-[22px] flex items-end justify-between gap-4">
      <div>
        <div className="mb-1 text-[12.5px] font-extrabold tracking-[.8px] text-[#D9583C]">
          GESTIÓN
        </div>
        <h1 className="m-0 font-(family-name:--font-fredoka) text-[30px] font-semibold text-[#3F362E]">
          Niños
        </h1>
      </div>
      <ActionButton href="/agregar-nino" className="mb-0 w-auto">
        <Icon name="plus" size={17} strokeWidth={2.4} />
        Agregar niño
      </ActionButton>
    </div>
  );
}
