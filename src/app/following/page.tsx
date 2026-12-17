import MyList from "@/lib/MyList";
import { getCurrentUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server";

export default async function Page() {
  let ids: string[] = [];
  const user = await getCurrentUser();
  if (user) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase
        .from("follows")
        .select("disciplines(slug)")
        .eq("follower_id", user.id);
      ids = (data ?? [])
        .map((row) => (row.disciplines as unknown as { slug?: string } | null)?.slug)
        .filter((slug): slug is string => Boolean(slug));
    }
  }
  return (<><h1>Following</h1><MyList list="following" initialIds={ids} /></>);
}
