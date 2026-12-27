import { useState, type FormEvent } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authDestination, customerHead } from "@/lib/customer";
import { usesDirectSignIn } from "@/lib/hosting";
export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): { redirect?: string } =>
    typeof s["redirect"] === "string" ? { redirect: authDestination(s["redirect"]) } : {},
  beforeLoad: async ({ search }) => {
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      if (search.redirect) throw redirect({ to: authDestination(search.redirect) });
      const admin = await supabase.rpc("claim_admin");
      throw redirect({ to: admin.data ? "/admin" : "/mi-cuenta" });
    }
  },
  head: () =>
    customerHead("Entrar", "Crea tu cuenta o inicia sesión para comprar y consultar tus pedidos."),
  component: AuthPage,
});
function AuthPage() {
  const { redirect: target } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const direct = usesDirectSignIn();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password") ?? "");
    try {
      if (mode === "reset") {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (result.error) throw result.error;
        setMessage(
          "Si el correo tiene una cuenta, recibirás un enlace para restablecer la contraseña.",
        );
      } else if (mode === "signup") {
        const result = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth?redirect=${encodeURIComponent(authDestination(target))}`,
          },
        });
        if (result.error) throw result.error;
        if (!result.data.session)
          setMessage(
            "Revisa tu correo y confirma tu cuenta. Después podrás iniciar sesión y continuar con tu compra.",
          );
        else await navigate({ to: authDestination(target), replace: true });
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        if (target) await navigate({ to: authDestination(target), replace: true });
        else {
          const admin = await supabase.rpc("claim_admin");
          await navigate({ to: admin.data ? "/admin" : "/mi-cuenta", replace: true });
        }
      }
    } catch {
      setError(
        mode === "login"
          ? "No pudimos entrar. Revisa el correo, la contraseña y que hayas confirmado tu cuenta."
          : "No pudimos completar la solicitud. Revisa los datos e intenta de nuevo.",
      );
    } finally {
      setPending(false);
    }
  };
  const oauth = async (provider: "google" | "lovable") => {
    setPending(true);
    setError("");
    const returnTo = `${window.location.origin}/auth${target ? `?redirect=${encodeURIComponent(authDestination(target))}` : ""}`;
    try {
      if (direct) {
        // The browser leaves for Google and comes back to /auth, whose beforeLoad continues to the destination.
        const started = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: returnTo } });
        if (started.error) throw started.error;
        return;
      }
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: returnTo });
      if (result.error) throw result.error;
      const session = await supabase.auth.getSession();
      if (session.data.session) {
        if (target) await navigate({ to: authDestination(target), replace: true });
        else {
          const admin = await supabase.rpc("claim_admin");
          await navigate({ to: admin.data ? "/admin" : "/mi-cuenta", replace: true });
        }
      }
    } catch {
      setError("No pudimos iniciar sesión. Intenta de nuevo.");
    } finally {
      setPending(false);
    }
  };
  const button =
    "w-full rounded-full border border-foreground px-5 py-3 text-sm font-semibold disabled:opacity-50";
  return (
    <section className="mx-auto max-w-md px-5 py-14 sm:py-20">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">Tu espacio Heaven</p>
      <h1 className="mt-4 text-5xl">
        {mode === "signup" ? "Crear cuenta" : mode === "reset" ? "Recuperar acceso" : "Entrar"}
      </h1>
      <p className="mt-5 text-sm text-muted-foreground">
        {target === "/pagar"
          ? "Para finalizar la compra necesitas una cuenta. Tu carrito se conserva."
          : "Consulta tus pedidos y guarda tus datos de envío."}
      </p>
      <form onSubmit={(e) => void submit(e)} className="mt-8 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Correo</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={200}
          />
        </div>
        {mode !== "reset" && (
          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={8}
              maxLength={100}
            />
            {mode === "signup" && (
              <p className="text-xs text-muted-foreground">
                Mínimo 8 caracteres. Te enviaremos un correo para confirmar tu cuenta.
              </p>
            )}
          </div>
        )}
        <button className={`${button} bg-primary text-primary-foreground`} disabled={pending}>
          {pending
            ? "Procesando…"
            : mode === "signup"
              ? "Crear cuenta"
              : mode === "reset"
                ? "Enviar enlace"
                : "Iniciar sesión"}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-5 text-sm text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mt-5 rounded-xl bg-secondary p-4 text-sm">
          {message}
        </p>
      )}
      <div className="mt-5 space-y-3">
        {mode !== "reset" && (
          <>
            <button
              type="button"
              className={button}
              disabled={pending}
              onClick={() => void oauth("google")}
            >
              Continuar con Google
            </button>
            {!direct && (
              <button
                type="button"
                className={button}
                disabled={pending}
                onClick={() => void oauth("lovable")}
              >
                Continuar con Lovable
              </button>
            )}
          </>
        )}
        <button
          type="button"
          className="block text-sm underline underline-offset-4"
          disabled={pending}
          onClick={() => {
            setMode(mode === "signup" ? "login" : "signup");
            setMessage("");
            setError("");
          }}
        >
          {mode === "signup" ? "Ya tengo cuenta" : "Crear una cuenta"}
        </button>
        <button
          type="button"
          className="block text-sm underline underline-offset-4"
          disabled={pending}
          onClick={() => {
            setMode(mode === "reset" ? "login" : "reset");
            setMessage("");
            setError("");
          }}
        >
          {mode === "reset" ? "Volver a iniciar sesión" : "Olvidé mi contraseña"}
        </button>
      </div>
    </section>
  );
}
