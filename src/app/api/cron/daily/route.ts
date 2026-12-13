import { runDailyCron } from "@/server/services/daily-cron";

export const maxDuration = 60;

export async function GET(request: Request) {
  // Reading request headers makes this dynamic with Next.js Cache Components.
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Tidak diizinkan." }, { status: 401 });
  }
  return Response.json(await runDailyCron(), {
    headers: { "Cache-Control": "no-store" },
  });
}
