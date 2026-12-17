"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { createSupabaseAdminClient } from "@/server/supabase/admin";
import { mediaIntentSchema, reportSchema } from "@/server/validation/media";

export type MediaActionResult = {
  ok: boolean;
  message: string;
  upload?: {
    intentId: string;
    signedUrl: string;
    token: string;
    path: string;
  };
};

export async function createExternalVideo(input: {
  title: string;
  disciplineSlug?: string;
  videoUrl: string;
}): Promise<MediaActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in before submitting media." };

  const title = input.title.trim().slice(0, 160);
  if (title.length < 1) return { ok: false, message: "Enter a media title." };

  const { parseYouTubeVideoId, parseInstagramShortcode } = await import("@/server/embeds/youtube");
  const youtubeId = parseYouTubeVideoId(input.videoUrl);
  const instagramShortcode = parseInstagramShortcode(input.videoUrl);
  if (!youtubeId && !instagramShortcode) {
    return { ok: false, message: "Only supported YouTube or Instagram posts can be submitted." };
  }
  const externalProvider = youtubeId ? "youtube" : "instagram";
  const externalVideoId = youtubeId ?? instagramShortcode!;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Media storage is not configured." };

  const { data: role } = await supabase
    .from("roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!role || !["contributor", "moderator", "administrator"].includes(role.role)) {
    return { ok: false, message: "Only contributors can submit media." };
  }

  let disciplineId: string | null = null;
  if (input.disciplineSlug) {
    const { data: discipline } = await supabase
      .from("disciplines")
      .select("id")
      .eq("slug", input.disciplineSlug)
      .maybeSingle();
    if (!discipline) return { ok: false, message: "Unknown discipline." };
    disciplineId = discipline.id;
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, message: "Media moderation is not configured." };
  const { error } = await admin.from("media_items").insert({
    owner_id: user.id,
    discipline_id: disciplineId,
    title,
    media_kind: "external_video",
    external_provider: externalProvider,
    external_video_id: externalVideoId,
    publication_state: "pending",
  });
  if (error) return { ok: false, message: "Media could not be submitted." };

  await admin.from("audit_events").insert({
    actor_id: user.id,
    event_type: "external_video_submitted",
    target_type: "media_item",
    outcome: "success",
  });
  revalidatePath("/media");
  revalidatePath("/discover");
  return { ok: true, message: "External video submitted for review." };
}

export async function createUploadIntent(input: {
  title: string;
  disciplineSlug?: string;
  contentType: string;
  sizeBytes: number;
}): Promise<MediaActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in before uploading media." };

  const parsed = mediaIntentSchema.safeParse({
    title: input.title,
    disciplineSlug: input.disciplineSlug || undefined,
    contentType: input.contentType,
    sizeBytes: input.sizeBytes,
  });
  if (!parsed.success) return { ok: false, message: "The media title or file is not valid." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Media storage is not configured." };

  const { data: role } = await supabase
    .from("roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!role || !["contributor", "moderator", "administrator"].includes(role.role)) {
    return { ok: false, message: "Only contributors can upload media." };
  }

  let disciplineId: string | null = null;
  if (parsed.data.disciplineSlug) {
    const { data: discipline } = await supabase
      .from("disciplines")
      .select("id")
      .eq("slug", parsed.data.disciplineSlug)
      .maybeSingle();
    if (!discipline) return { ok: false, message: "Unknown discipline." };
    disciplineId = discipline.id;
  }

  const objectKey = `${user.id}/${randomUUID()}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const { data: intent, error: intentError } = await supabase
    .from("upload_intents")
    .insert({
      owner_id: user.id,
      object_key: objectKey,
      expected_content_type: parsed.data.contentType,
      expected_size_bytes: parsed.data.sizeBytes,
      expires_at: expiresAt,
      processing_state: "requested",
    })
    .select("id")
    .single();
  if (intentError || !intent) return { ok: false, message: "Upload authorization could not be created." };

  const { data: signed, error: signedError } = await supabase.storage
    .from("media-original")
    .createSignedUploadUrl(objectKey);
  if (signedError || !signed) {
    await supabase.from("upload_intents").delete().eq("id", intent.id).eq("owner_id", user.id);
    return { ok: false, message: "Upload authorization could not be created." };
  }

  const admin = createSupabaseAdminClient();
  if (admin) {
    await admin.from("media_items").insert({
      owner_id: user.id,
      discipline_id: disciplineId,
      title: parsed.data.title,
      media_kind: "upload",
      object_key: objectKey,
      publication_state: "draft",
    });
  }

  await supabase.from("audit_events").insert({
    actor_id: user.id,
    event_type: "media_upload_authorized",
    target_type: "upload_intent",
    target_id: intent.id,
    outcome: "success",
  });

  revalidatePath("/media");
  return {
    ok: true,
    message: "Upload authorized.",
    upload: {
      intentId: intent.id,
      signedUrl: signed.signedUrl,
      token: signed.token,
      path: signed.path,
    },
  };
}

export async function markUploadUploaded(intentId: string): Promise<MediaActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in before completing an upload." };
  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  if (!supabase || !admin) return { ok: false, message: "Media storage is not configured." };

  const { data: intent } = await supabase
    .from("upload_intents")
    .select("id")
    .eq("id", intentId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!intent) return { ok: false, message: "Upload intent was not found." };

  const { error } = await admin
    .from("upload_intents")
    .update({ processing_state: "uploaded" })
    .eq("id", intent.id)
    .eq("owner_id", user.id);
  if (error) return { ok: false, message: "Upload status could not be updated." };

  await admin.from("audit_events").insert({
    actor_id: user.id,
    event_type: "media_upload_completed",
    target_type: "upload_intent",
    target_id: intent.id,
    outcome: "success",
  });

  revalidatePath("/media");
  return { ok: true, message: "Upload received and awaiting inspection." };
}

export async function submitReport(formData: FormData): Promise<MediaActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in before submitting a report." };
  const parsed = reportSchema.safeParse({
    targetType: formData.get("targetType"),
    targetId: formData.get("targetId"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) return { ok: false, message: "Check the report details and try again." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Reporting is not configured." };
  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    target_type: parsed.data.targetType,
    target_id: parsed.data.targetId,
    reason: parsed.data.reason,
  });
  if (error) return { ok: false, message: "Report could not be submitted." };
  revalidatePath("/media");
  return { ok: true, message: "Report submitted for moderation." };
}
