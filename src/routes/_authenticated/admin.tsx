import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { BRAND_NAME } from "@/lib/brand";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    // Access is decided by the database; this only chooses what to show.
    const { data } = await supabase.rpc("claim_admin");
    return { isAdmin: data === true };
  },
  head: () => ({
    meta: [{ title: `Administración — ${BRAND_NAME}` }, { name: "robots", content: "noindex" }],
  }),
  component: AdminLayout,
});

const navClass =
  "border-b border-transparent pb-1 text-muted-foreground transition-colors hover:text-foreground";
const activeNav = { className: "border-foreground text-foreground" };

function AdminLayout() {
  const { isAdmin, user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  if (!isAdmin) {
    return (
      <section className="mx-auto max-w-md px-5 py-24 text-center sm:px-8">
        <h1 className="font-display text-4xl">Sin acceso</h1>
        <p className="mt-5 text-sm text-muted-foreground">
          La cuenta <span className="text-foreground">{user.email}</span> no está autorizada para
          administrar la tienda. Entra con una cuenta autorizada.
        </p>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="mt-10 inline-flex h-12 items-center justify-center border border-foreground px-9 text-xs uppercase tracking-[0.2em] hover:bg-foreground hover:text-background"
        >
          Cerrar sesión
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-col gap-5 border-b border-border/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">
            Administración
          </p>
          <nav className="mt-4 flex flex-wrap gap-x-7 gap-y-2 text-xs uppercase tracking-[0.2em]">
            <Link
              to="/admin"
              activeOptions={{ exact: true }}
              activeProps={activeNav}
              className={navClass}
            >
              Pedidos
            </Link>
            <Link to="/admin/clientes" activeProps={activeNav} className={navClass}>
              Clientes
            </Link>
            <Link to="/admin/prendas" activeProps={activeNav} className={navClass}>
              Prendas
            </Link>
            <Link to="/admin/colecciones" activeProps={activeNav} className={navClass}>
              Colecciones
            </Link>
            <Link to="/admin/taller" activeProps={activeNav} className={navClass}>
              Taller
            </Link>
            <Link to="/admin/ajustes" activeProps={activeNav} className={navClass}>
              Ajustes
            </Link>
          </nav>
        </div>
        <div className="flex min-w-0 items-center gap-4 text-xs text-muted-foreground">
          <span className="truncate">{user.email}</span>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="shrink-0 underline underline-offset-4 hover:text-foreground"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
      <div className="pt-10">
        <Outlet />
      </div>
    </section>
  );
}
