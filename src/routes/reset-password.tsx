import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { customerHead } from "@/lib/customer";
export const Route = createFileRoute("/reset-password")({
  ssr: false,
  beforeLoad: ({ location }) => ({
    recovery: new URLSearchParams(location.hash.replace(/^#/, "")).get("type") === "recovery",
  }),
  head: () => customerHead("Nueva contraseña", "Restablece el acceso a tu cuenta de cliente."),
  component: ResetPassword,
});
function ResetPassword() {
  const { recovery } = Route.useRouteContext();
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (recovery || hash.get("type") === "recovery")
      void supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
  }, [recovery]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = String(data.get("password"));
    if (password !== data.get("confirm")) {
      setMessage("Las contraseñas no coinciden.");
      return;
    }
    setPending(true);
    const result = await supabase.auth.updateUser({ password });
    setPending(false);
    if (result.error) setMessage("No pudimos guardar la contraseña. Solicita un nuevo enlace.");
    else {
      setDone(true);
      setMessage("Tu contraseña se actualizó.");
    }
  };
  return (
    <section className="mx-auto max-w-md px-5 py-20">
      <h1 className="text-4xl">Nueva contraseña</h1>
      {ready && !done ? (
        <form onSubmit={(e) => void submit(e)} className="mt-8 space-y-5">
          <Label htmlFor="password">Nueva contraseña</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
          <Label htmlFor="confirm">Repetir contraseña</Label>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
          <button
            disabled={pending}
            className="rounded-full bg-primary px-6 py-3 text-primary-foreground"
          >
            Guardar contraseña
          </button>
        </form>
      ) : (
        <p className="mt-6 text-sm">
          {done
            ? "Ya puedes usar tu nueva contraseña."
            : "Abre el enlace de recuperación que recibiste por correo. Si expiró, solicita uno nuevo."}
        </p>
      )}
      {message && (
        <p role="status" className="mt-5 text-sm">
          {message}
        </p>
      )}
      <Link to={done ? "/mi-cuenta" : "/auth"} className="mt-6 inline-block underline">
        {done ? "Ir a Mi cuenta" : "Volver a entrar"}
      </Link>
    </section>
  );
}
