import type { MockKid } from "@/data/mock-kids";

interface KidInfoTableProps {
  kid: MockKid;
}

export function KidInfoTable({ kid }: KidInfoTableProps) {
  const rows: Array<{ label: string; value: string }> = [
    { label: "Fecha de nacimiento", value: kid.birthDate },
    { label: "Sala", value: kid.room },
    { label: "Ingreso", value: kid.admission },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-[#ECE0D0] bg-[#FFFDF9]">
      {rows.map((row, index) => (
        <div
          key={row.label}
          className={`flex justify-between px-[18px] py-[15px] ${
            index < rows.length - 1 ? "border-b border-[#F0E6D8]" : ""
          }`}
        >
          <span className="text-[14.5px] text-[#94887B]">{row.label}</span>
          <span className="text-[14.5px] font-extrabold text-[#3F362E]">{row.value}</span>
        </div>
      ))}
    </div>
  );
}
