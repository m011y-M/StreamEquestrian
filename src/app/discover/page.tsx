import Link from "next/link";
import { disciplines, sampleMedia, sampleEvents } from "@/lib/content";
import { createSupabaseServerClient } from "@/server/supabase/server";

export default async function Discover({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const term = (typeof q === "string" ? q : "").slice(0, 60).trim();
  const supabase = await createSupabaseServerClient();
  const { data: liveEvents } = supabase
    ? await supabase
        .from("live_events")
        .select("id, title")
        .in("state", ["scheduled", "ready", "live"])
        .order("scheduled_at", { ascending: true })
        .limit(20)
    : { data: null };
  const all = [
    ...disciplines.map((d) => ({ title: d.name, slug: d.slug, kind: "Discipline" })),
    ...sampleMedia.map((m) => ({ ...m, kind: "Media" })),
    ...sampleEvents.map((e) => ({ ...e, kind: "Event" })),
    ...(liveEvents ?? []).map((event) => ({
      title: event.title,
      slug: "live",
      kind: "Live event",
    })),
  ];
  const found = all.filter((x) => x.title.toLowerCase().includes(term.toLowerCase()));
  return (
    <>
      <h1>{term ? `Results for “${term}”` : "Discover"}</h1>
      {found.length === 0 && <p>Nothing matched. Try a discipline such as polo.</p>}
      <ul>{found.map((x) => (
        <li key={x.kind + x.title}>
          <Link href={x.kind === "Live event" ? "/live" : `/disciplines/${x.slug}`}>
            {x.title}
          </Link> ({x.kind})
        </li>
      ))}</ul>
    </>
  );
}
