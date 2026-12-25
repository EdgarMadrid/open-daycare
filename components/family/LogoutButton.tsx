"use client";

// Botón "Cerrar sesión" de /family/account (SPEC 15). Mismo patrón del
// Sidebar: signOut + redirect a /auth/login.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export function LogoutButton() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  return (
    <button
      type="button"
      disabled={signingOut}
      onClick={async () => {
        setSigningOut(true);
        try {
          await createClient().auth.signOut();
          router.replace("/auth/login");
        } catch (error) {
          console.error("sign out", error);
        } finally {
          setSigningOut(false);
        }
      }}
      className="block w-full rounded-[14px] border-[1.5px] border-[#F2C4B6] bg-[#FBEAE3] px-4 py-[14px] text-center text-[15px] font-extrabold text-[#D9583C] disabled:opacity-60"
    >
      {signingOut ? "Cerrando sesión…" : "Cerrar sesión"}
    </button>
  );
}
