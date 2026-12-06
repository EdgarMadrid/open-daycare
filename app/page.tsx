import { Sidebar } from "@/components/layout/Sidebar";

export default function Home() {
  return (
    <div className="flex min-h-screen bg-[#F6ECDF]">
      <div className="hidden md:block">
        <Sidebar />
      </div>
      <main className="min-w-0 flex-1 md:h-screen md:overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-5 pb-20 pt-[34px] sm:px-10">
          <p className="text-[#3F362E]">Feed (próximos pasos)</p>
        </div>
      </main>
    </div>
  );
}
