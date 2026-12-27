import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { refreshBcvRate } from "@/lib/bcv.server";

export const Route = createFileRoute("/api/public/jobs/bcv")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const failure = await authenticateCronRequest(request);
        if (failure) return failure;
        const result = await refreshBcvRate();
        return Response.json(result, { status: result.ok ? 200 : 502 });
      },
    },
  },
});