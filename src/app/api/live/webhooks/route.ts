import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/server/supabase/admin";
import { z } from "zod";

const webhookSchema = z.object({
  id: z.string().min(1).max(200),
  type: z.string().min(1).max(100),
  data: z.record(z.string(), z.unknown()).optional(),
  timestamp: z.number().optional(),
});

export async function POST(request: NextRequest) {
  const secret = process.env.LIVE_STREAM_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook secret unavailable" }, { status: 503 });

  const raw = await request.text();
  const signature = request.headers.get("x-stream-signature") ?? "";
  const timestamp = request.headers.get("x-stream-timestamp");
  const expected = createHmac("sha256", secret)
    .update(`${timestamp ?? ""}.${raw}`)
    .digest("hex");
  const supplied = Buffer.from(signature);
  const digest = Buffer.from(expected);
  if (supplied.length !== digest.length || !timingSafeEqual(supplied, digest)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  if (timestamp) {
    const seconds = Number(timestamp);
    if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > 300) {
      return NextResponse.json({ error: "Stale webhook" }, { status: 401 });
    }
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const parsed = webhookSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "Webhook storage unavailable" }, { status: 503 });

  const providerName = process.env.LIVE_STREAM_PROVIDER ?? "unknown";
  const { data: existing } = await admin
    .from("live_webhook_events")
    .select("id")
    .eq("provider_name", providerName)
    .eq("provider_event_id", parsed.data.id)
    .maybeSingle();
  if (existing) return NextResponse.json({ received: true, duplicate: true });

  const { error } = await admin.from("live_webhook_events").insert({
    provider_name: providerName,
    provider_event_id: parsed.data.id,
    event_type: parsed.data.type,
    payload: parsed.data,
  });
  if (error) return NextResponse.json({ error: "Webhook could not be stored" }, { status: 500 });

  const providerEventId = typeof parsed.data.data?.provider_event_id === "string"
    ? parsed.data.data.provider_event_id
    : null;
  if (providerEventId) {
    const state = parsed.data.type.includes("live")
      ? "live"
      : parsed.data.type.includes("ended")
        ? "ended"
        : parsed.data.type.includes("ready")
          ? "ready"
          : parsed.data.type.includes("failed")
            ? "failed"
            : null;
    if (state) {
      await admin
        .from("live_events")
        .update({ state })
        .eq("provider_name", providerName)
        .eq("provider_event_id", providerEventId);
    }
  }

  await admin
    .from("live_webhook_events")
    .update({ processed_at: new Date().toISOString() })
    .eq("provider_name", providerName)
    .eq("provider_event_id", parsed.data.id);

  return NextResponse.json({ received: true });
}
