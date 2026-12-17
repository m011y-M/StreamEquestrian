"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { communityPostSchema } from "@/server/validation/community";

export type CommunityActionResult = {
  ok: boolean;
  message: string;
};

export async function createCommunityPost(formData: FormData): Promise<CommunityActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in before creating a post." };

  const parsed = communityPostSchema.safeParse({
    body: formData.get("body"),
    disciplineSlug: formData.get("disciplineSlug") || undefined,
  });
  if (!parsed.success) return { ok: false, message: "Check the post text and try again." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Community features are not configured." };

  let disciplineId: string | null = null;
  if (parsed.data.disciplineSlug) {
    const { data: discipline, error } = await supabase
      .from("disciplines")
      .select("id")
      .eq("slug", parsed.data.disciplineSlug)
      .maybeSingle();
    if (error || !discipline) return { ok: false, message: "Unknown discipline." };
    disciplineId = discipline.id;
  }

  const { error } = await supabase.from("community_posts").insert({
    author_id: user.id,
    discipline_id: disciplineId,
    body: parsed.data.body,
    publication_state: "pending",
  });

  if (error) {
    return { ok: false, message: "You do not have permission to publish posts." };
  }

  revalidatePath("/");
  revalidatePath("/discover");
  return { ok: true, message: "Your post was submitted for review." };
}

export async function toggleDisciplineFollow(disciplineSlug: string): Promise<CommunityActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sign in before following a discipline." };

  const slug = disciplineSlug.trim().slice(0, 100);
  if (!slug) return { ok: false, message: "Unknown discipline." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, message: "Community features are not configured." };

  const { data: discipline, error: disciplineError } = await supabase
    .from("disciplines")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (disciplineError || !discipline) return { ok: false, message: "Unknown discipline." };

  const { data: existing } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", user.id)
    .eq("discipline_id", discipline.id)
    .maybeSingle();

  const result = existing
    ? await supabase
        .from("follows")
        .delete()
        .eq("follower_id", user.id)
        .eq("discipline_id", discipline.id)
    : await supabase.from("follows").insert({
        follower_id: user.id,
        discipline_id: discipline.id,
      });

  if (result.error) return { ok: false, message: "Follow status could not be updated." };

  revalidatePath("/");
  revalidatePath(`/disciplines/${slug}`);
  revalidatePath("/following");
  return { ok: true, message: existing ? "Unfollowed discipline." : "Following discipline." };
}
