import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { isStaffRole } from "@/utils/roles";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export async function updateSession(request: NextRequest) {
  // Create an unmodified response
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    supabaseUrl!,
    supabaseKey!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    },
  );

  // getUser() (not getClaims()) contacts the Auth server so a session whose
  // user no longer exists (deleted account, revoked token) is rejected here —
  // getClaims() only verifies the JWT signature offline and would let a
  // stale session through, surfacing "No autenticado" errors on the page.
  const { data, error } = await supabase.auth.getUser();

  const PUBLIC_PATHS = ["/auth/login", "/auth/activate-account"];
  const path = request.nextUrl.pathname;
  const isPublicPath = PUBLIC_PATHS.includes(path);

  // Las rutas de API gestionan su propio auth (401/400) y no deben
  // redirigir a páginas HTML (rompería a los clientes que esperan JSON).
  if (path.startsWith("/api")) {
    return supabaseResponse;
  }

  const isAuthenticated = Boolean(data?.user) && !error;

  if (!isAuthenticated) {
    // Clear the stale session cookies so the browser stops sending a dead JWT.
    await supabase.auth.signOut();
    if (!isPublicPath) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/login";
      return NextResponse.redirect(url);
    }
    return supabaseResponse;
  }

  // /auth/activate-account must stay reachable while authenticated: revisiting
  // an already-used invite link should show "link no activo", not bounce to the feed.
  if (path === "/auth/login") {
    const { data: loginRoleRow } = await supabase
      .from("users")
      .select("role")
      .eq("id", data.user!.id)
      .maybeSingle();
    const url = request.nextUrl.clone();
    url.pathname = isStaffRole(loginRoleRow?.role) ? "/" : "/family";
    return NextResponse.redirect(url);
  }

  // Cross-role redirect (SPEC 13): staff lives on "/" and "/kids/*",
  // parents on "/family/*". A user without a row in `users` (or with an
  // unknown role) is treated as a parent — safe default.
  const { data: roleRow } = await supabase
    .from("users")
    .select("role")
    .eq("id", data.user!.id)
    .maybeSingle();
  const staff = isStaffRole(roleRow?.role);
  // `/posts/*` (detalle de publicación, SPEC 17) es compartida para ambos
  // roles: el guard por rol vive en la página (fetchPostById → 404 si el
  // post no es visible). Early-return antes del redirect cross-role.
  if (path.startsWith("/posts")) {
    return supabaseResponse;
  }
  const isStaffArea = !path.startsWith("/family") && !path.startsWith("/summary");

  if (staff === isStaffArea) {
    // IMPORTANT: You *must* return the supabaseResponse object as it is. If you
    // create a new response object with NextResponse.next() and try to copy
    // cookies, it won't work.
    return supabaseResponse;
  }

  const url = request.nextUrl.clone();
  url.pathname = staff ? "/" : "/family";
  return NextResponse.redirect(url);
}
