"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { createSupabaseAdminClient } from "@/server/supabase/admin";

export type ModerationResult = { ok: boolean; message: string };

async function requireModerator() {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data: role } = await supabase
    .from("roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!role || !["moderator", "administrator"].includes(role.role)) return null;
  return user;
}

export async function moderateMedia(input: {
  mediaId: string;
  decision: "publish" | "reject";
}): Promise<ModerationResult> {
  const user = await requireModerator();
  if (!user) return { ok: false, message: "Moderator access required." };
  const admin = createSupabaseAdminClient();
  if (!admin) return { ok: false, message: "Moderation is not configured." };
  if (!["publish", "reject"].includes(input.decision)) {
    return { ok: false, message: "Unknown moderation decision." };
  }

  const { data: media, error: mediaError } = await admin
    .from("media_items")
    .select("id, owner_id, object_key, publication_state, media_kind")
    .eq("id", input.mediaId)
    .maybeSingle();
  if (mediaError || !media) return { ok: false, message: "Media item was not found." };
  if (!["draft", "pending"].includes(media.publication_state)) {
    return { ok: false, message: "This media has already been moderated." };
  }

  if (input.decision === "publish" && media.media_kind === "upload") {
    const { data: intent } = await admin
      .from("upload_intents")
      .select("id")
      .eq("owner_id", media.owner_id)
      .eq("object_key", media.object_key)
      .eq("processing_state", "uploaded")
      .maybeSingle();
    if (!intent) return { ok: false, message: "Upload is not ready for approval." };

    const copy = await admin.storage
      .from("media-original")
      .copy(media.object_key, media.object_key, {
        destinationBucket: "media-approved",
      });
    if (copy.error) return { ok: false, message: "Approved media could not be promoted." };
    await admin
      .from("upload_intents")
      .update({ processing_state: "approved" })
      .eq("id", intent.id);
  }

  const { error: updateError } = await admin
    .from("media_items")
    .update({
      publication_state: input.decision === "publish" ? "published" : "rejected",
    })
    .eq("id", media.id);
  if (updateError) return { ok: false, message: "Moderation decision could not be saved." };

  await admin.from("audit_events").insert({
    actor_id: user.id,
    event_type: input.decision === "publish" ? "media_published" : "media_rejected",
    target_type: "media_item",
    target_id: media.id,
    outcome: "success",
  });

  revalidatePath("/moderation");
  revalidatePath("/media");
  revalidatePath("/discover");
  return {
    ok: true,
    message: input.decision === "publish" ? "Media published." : "Media rejected.",
  };
}

