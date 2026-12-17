import CommunityFeed from "@/lib/CommunityFeed";
import { getHeroPhotoFeed } from "@/lib/commons-photos";
import { createSupabaseServerClient } from "@/server/supabase/server";

export default async function CommunityPage() {
  const [photoFeed, supabase] = await Promise.all([
    getHeroPhotoFeed(),
    createSupabaseServerClient(),
  ]);
  const { data } = supabase
    ? await supabase
        .from("community_posts")
        .select("body")
        .eq("publication_state", "published")
        .order("created_at", { ascending: false })
        .limit(10)
    : { data: null };

  return (
    <>
      <h1>Community</h1>
      <CommunityFeed
        initialPosts={(data ?? []).map((post) => post.body)}
        images={photoFeed.slides.slice(0, 5).map((slide) => slide.image)}
      />
    </>
  );
}
