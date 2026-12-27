// Outside Lovable the sign-in broker is not available: the build sets VITE_AUTH_MODE=direct so
// Google goes straight through the auth provider and the Lovable button is hidden.
export function usesDirectSignIn(mode: unknown = import.meta.env["VITE_AUTH_MODE"]): boolean {
  return mode === "direct";
}
