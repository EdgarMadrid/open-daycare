import { Icon } from "@/components/ui/Icon";

export function AuthBrandPanel() {
  return (
    <div className="relative flex flex-col justify-between overflow-hidden bg-[linear-gradient(155deg,#F6A98E_0%,#F2937A_45%,#EC7E62_100%)] px-6 py-8 text-white lg:px-[60px] lg:py-[56px]">
      <div className="absolute top-[-140px] right-[-120px] h-[420px] w-[420px] rounded-full bg-white/12" />
      <div className="absolute bottom-[-110px] left-[-80px] h-[300px] w-[300px] rounded-full bg-white/10" />

      <div className="relative flex items-center gap-[13px]">
        <div className="flex h-[46px] w-[46px] flex-none items-center justify-center rounded-[14px] bg-white/22">
          <Icon name="sun" size={26} className="text-white" strokeWidth={2.2} />
        </div>
        <span className="font-(family-name:--font-fredoka) text-[21px] font-semibold tracking-[0.5px]">
          OpenDayCare
        </span>
      </div>

      <div className="relative mt-8 lg:mt-0">
        <h1 className="m-0 mb-[18px] font-(family-name:--font-fredoka) text-[28px] leading-[1.12] font-semibold lg:text-[42px]">
          El día de cada niño,
          <br />
          compartido con su familia.
        </h1>
        <p className="m-0 hidden max-w-[430px] text-[17px] leading-[1.6] text-white/92 lg:block">
          Publica momentos, gestiona las salas y mantiene a las familias cerca, desde un solo lugar.
        </p>
      </div>

      {/* Spacer: mantiene el titular en su posición original (justify-between) */}
      <div aria-hidden className="relative mt-6 hidden text-[14px] leading-[21px] text-transparent lg:block">
        ·
      </div>
    </div>
  );
}
