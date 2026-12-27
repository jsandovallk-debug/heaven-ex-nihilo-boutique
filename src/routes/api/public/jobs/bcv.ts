import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { refreshBcvRate } from "@/lib/bcv.server";

async function run({ request }: { request: Request }) {
  const failure = await authenticateCronRequest(request);
  if (failure) return failure;
  const result = await refreshBcvRate();
  return Response.json(result, { status: result.ok ? 200 : 502, headers: { "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/public/jobs/bcv")({
  server: {
    // Lovable's scheduler calls with POST; Vercel Cron can only send GET. Both carry the same bearer secret.
    handlers: { POST: run, GET: run },
  },
});