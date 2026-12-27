import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

// Gate for signed-in pages. The session lives in the browser, so this subtree never renders on the server.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user)
      throw redirect({
        to: "/auth",
        search: {
          redirect:
            location.pathname === "/pagar"
              ? "/pagar"
              : location.pathname.startsWith("/admin")
                ? "/admin"
                : "/mi-cuenta",
        },
      });
    return { user: { id: data.user.id, email: data.user.email ?? "" } };
  },
  component: () => <Outlet />,
});
