import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { BRAND_NAME } from "@/lib/brand";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/admin" });
  },
  head: () => ({
    meta: [
      { title: `Entrar — ${BRAND_NAME}` },
      { name: "description", content: "Acceso al panel de administración de la tienda." },
      { property: "og:title", content: `Entrar — ${BRAND_NAME}` },
      { property: "og:description", content: "Acceso al panel de administración de la tienda." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [pending, setPending] = useState<"google" | "lovable" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signIn = async (provider: "google" | "lovable") => {
    setError(null);
    setPending(provider);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      setError("No pudimos iniciar sesión. Intenta de nuevo.");
      setPending(null);
    }
  };

  const buttonClass =
    "inline-flex h-12 w-full items-center justify-center gap-2 border border-foreground text-xs uppercase tracking-[0.2em] transition-colors hover:bg-foreground hover:text-background disabled:opacity-50";

  return (
    <section className="mx-auto max-w-sm px-5 py-24 text-center sm:px-8">
      <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">Administración</p>
      <h1 className="mt-5 font-display text-5xl">Entrar</h1>
      <p className="mt-5 text-sm text-muted-foreground">
        Solo las cuentas autorizadas pueden administrar la tienda.
      </p>
      <div className="mt-10 space-y-3">
        <button type="button" className={buttonClass} disabled={pending !== null} onClick={() => void signIn("google")}>
          {pending === "google" && <Loader2 className="size-4 animate-spin" />}
          Continuar con Google
        </button>
        <button type="button" className={buttonClass} disabled={pending !== null} onClick={() => void signIn("lovable")}>
          {pending === "lovable" && <Loader2 className="size-4 animate-spin" />}
          Continuar con Lovable
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-6 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
