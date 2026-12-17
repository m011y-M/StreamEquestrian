import "server-only";

import { createSupabaseServerClient } from "@/server/supabase/server";

export type SessionUser = {
  id: string;
  email: string | undefined;
  displayName: string | null;
};

export async function getCurrentUser(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", data.user.id)
    .maybeSingle();

  return {
    id: data.user.id,
    email: data.user.email,
    displayName: profile?.display_name ?? null,
  };
}
