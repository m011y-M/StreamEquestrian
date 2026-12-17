"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { createSupabaseAdminClient } from "@/server/supabase/admin";
import { getLiveStreamProvider } from "@/server/live/provider";
import { liveEventSchema } from "@/server/validation/live";

export type LiveActionResult = { ok: boolean; message: string };
export type LiveViewerResult =
  | { ok: true; token: string; expiresAt: string }
  | { ok: false; message: string };
export type LiveIngestResult =
  | { ok: true; expiresAt: string; ingestUrl: string }
  | { ok: false; message: string };

async function requireAdministrator() {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data: role } = await supabase
    .from("roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  return role?.role === "administrator" ? { user, supabase } : null;
}

export async function createLiveEvent(formData: FormData): Promise<LiveActionResult> {
  const authorized = await requireAdministrator();
  if (!authorized) return { ok: false, message: "Administrator access required." };

  const parsed = liveEventSchema.safeParse({
    title: formData.get("title"),
    disciplineSlug: formData.get("disciplineSlug") || undefined,
    startsAt: (() => {
      const value = formData.get("startsAt");
      if (typeof value !== "string" || !value) return "";
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? "" : date.toISOString();
    })(),
  });
  if (!parsed.success) return { ok: false, message: "Check the live event details." };

  const provider = getLiveStreamProvider();
  if (!provider) return { ok: false, message: "Live streaming is not enabled." };

  let disciplineId: string | null = null;
  if (parsed.data.disciplineSlug) {
    const { data: discipline } = await authorized.supabase
      .from("disciplines")
      .select("id")
      .eq("slug", parsed.data.disciplineSlug)
      .maybeSingle();
    if (!discipline) return { ok: false, message: "Unknown discipline." };
    disciplineId = discipline.id;
  }

  let providerEvent: { providerEventId: string };
  try {
    providerEvent = await provider.createEvent({
      title: parsed.data.title,
      startsAt: parsed.data.startsAt,
    });
  } catch {
    return { ok: false, message: "The provider could not create the live event." };
  }
  const { error } = await authorized.supabase.from("live_events").insert({
    owner_id: authorized.user.id,
    discipline_id: disciplineId,
    title: parsed.data.title,
    scheduled_at: parsed.data.startsAt,
    state: "scheduled",
    provider_name: provider.name,
    provider_event_id: providerEvent.providerEventId,
  });
  if (error) return { ok: false, message: "Live event could not be scheduled." };

  revalidatePath("/events");
  revalidatePath("/live");
  return { ok: true, message: "Live event scheduled." };
}

export async function issueLiveViewerToken(liveEventId: string): Promise<LiveViewerResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in to watch this live event." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Livestreaming is unavailable." };

  const { data: event } = await supabase
    .from("live_events")
    .select("id, state, provider_name, provider_event_id")
    .eq("id", liveEventId)
    .maybeSingle();
  if (!event || !["ready", "live"].includes(event.state)) {
    return { ok: false, message: "This live event is not currently available." };
  }

  const provider = getLiveStreamProvider();
  if (!provider || provider.name !== event.provider_name || !event.provider_event_id) {
    return { ok: false, message: "Livestreaming is not enabled for this event." };
  }

  try {
    const credentials = await provider.createViewerToken(event.provider_event_id);
    if (!credentials.viewerToken) return { ok: false, message: "Viewer access could not be created." };
    const admin = createSupabaseAdminClient();
    await admin?.from("audit_events").insert({
      actor_id: user.id,
      event_type: "live_viewer_token_issued",
      target_type: "live_event",
      target_id: event.id,
      outcome: "success",
    });
    await admin?.from("live_events")
      .update({ viewer_token_expires_at: credentials.expiresAt })
      .eq("id", event.id);
    return { ok: true, token: credentials.viewerToken, expiresAt: credentials.expiresAt };
  } catch {
    const admin = createSupabaseAdminClient();
    await admin?.from("audit_events").insert({
      actor_id: user.id,
      event_type: "live_viewer_token_issued",
      target_type: "live_event",
      target_id: event.id,
      outcome: "failure",
    });
    return { ok: false, message: "Viewer access could not be created." };
  }
}

export async function issueLiveIngestCredentials(liveEventId: string): Promise<LiveIngestResult> {
  const authorized = await requireAdministrator();
  if (!authorized) return { ok: false, message: "Administrator access required." };

  const { data: event } = await authorized.supabase
    .from("live_events")
    .select("id, owner_id, state, provider_name, provider_event_id")
    .eq("id", liveEventId)
    .maybeSingle();
  if (!event || event.owner_id !== authorized.user.id) {
    return { ok: false, message: "Live event was not found or is not owned by this administrator." };
  }

  const provider = getLiveStreamProvider();
  if (!provider || provider.name !== event.provider_name || !event.provider_event_id) {
    return { ok: false, message: "Livestreaming is not enabled for this event." };
  }

  try {
    const credentials = await provider.createIngestCredentials(event.provider_event_id);
    if (!credentials.ingestUrl) return { ok: false, message: "Ingest access could not be created." };
    const admin = createSupabaseAdminClient();
    await admin?.from("audit_events").insert({
      actor_id: authorized.user.id,
      event_type: "live_ingest_credentials_issued",
      target_type: "live_event",
      target_id: event.id,
      outcome: "success",
    });
    return { ok: true, ingestUrl: credentials.ingestUrl, expiresAt: credentials.expiresAt };
  } catch {
    const admin = createSupabaseAdminClient();
    await admin?.from("audit_events").insert({
      actor_id: authorized.user.id,
      event_type: "live_ingest_credentials_issued",
      target_type: "live_event",
      target_id: event.id,
      outcome: "failure",
    });
    return { ok: false, message: "Ingest access could not be created." };
  }
}
