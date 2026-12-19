import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { LoginForm } from "@/components/auth/LoginForm";

export function AuthLoginScreen({ activated = false }: { activated?: boolean }) {
  return (
    <main className="grid min-h-screen bg-[#FBF4EC] lg:grid-cols-[1.05fr_1fr]">
      <AuthBrandPanel />
      <div className="flex items-center justify-center p-[40px]">
        <div className="w-full max-w-[392px]">
          {activated && (
            <div className="mb-[22px] flex gap-[11px] rounded-[14px] bg-[#CFEBD8] px-4 py-[13px]">
              <span className="text-[13.5px] leading-[1.45] font-bold text-[#3E9B6C]">
                Cuenta activada. Inicia sesión para ver el feed.
              </span>
            </div>
          )}
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
