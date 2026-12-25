// Placeholder SPEC 15: pantalla "Resumen del día" para parents.
// La pantalla real depende de `daily_summaries` (spec futuro).
export default function FamilySummaryPage() {
  return (
    <div className="mx-auto w-full max-w-[880px] px-5 pb-20 pt-[34px] sm:px-10">
      <div className="mb-6">
        <div className="mb-1 text-[12.5px] font-extrabold tracking-[.8px] text-[#D9583C]">
          FAMILIA
        </div>
        <h1 className="m-0 font-(family-name:--font-fredoka) text-[30px] font-semibold text-[#3F362E]">
          Resumen del día
        </h1>
        <p className="m-0 mt-[5px] text-[14.5px] text-[#94887B]">
          Próximamente vas a ver el resumen del día de tus pequeños aquí
        </p>
      </div>
    </div>
  );
}
