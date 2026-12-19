import Link from "next/link";
import MediaCard from "@/lib/MediaCard";
import Icon, { type IconName } from "@/lib/Icon";
import { sampleMedia, sampleEvents } from "@/lib/content";
import CommunityFeed from "@/lib/CommunityFeed";
import HeroSlideshow from "@/lib/HeroSlideshow";
import { getHeroPhotoFeed } from "@/lib/commons-photos";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const revalidate = 21600;

const tiles: [string, string, IconName, string][] = [["Polo", "polo", "polo", "#fae6da"], ["Show Jumping", "show-jumping", "jump", "#e9ebe0"], ["Eventing", "eventing", "flag", "#e2ebd2"], ["Dressage", "dressage", "shoe", "#f4e3e8"], ["Hunting", "hunting", "horse", "#f8e6c3"], ["Endurance", "endurance", "mountain", "#dde7ee"], ["Racing", "racing", "horse", "#efe3d6"], ["Western", "western", "horse", "#e8dfcf"]];
const icon: Record<string, IconName> = { polo: "polo", "show-jumping": "jump", eventing: "flag", dressage: "shoe", racing: "horse", western: "horse" };

export default async function Home() {
  const photoFeed = await getHeroPhotoFeed();
  let publishedPosts: string[] = [];
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data } = await supabase
      .from("community_posts")
      .select("body")
      .eq("publication_state", "published")
      .order("created_at", { ascending: false })
      .limit(10);
    publishedPosts = (data ?? []).map((post) => post.body);
  }
  const { data: liveEvents } = supabase
    ? await supabase
        .from("live_events")
        .select("id, title, scheduled_at, state")
        .in("state", ["scheduled", "ready", "live"])
        .order("scheduled_at", { ascending: true })
        .limit(3)
    : { data: null };
  return (
    <>
      <HeroSlideshow slides={photoFeed.slides} status={photoFeed.status} />
      <div className="columns">
        <div className="left">
          <section className="widget discipline-widget" aria-label="Browse disciplines">
            <div className="tiles">{tiles.map(([n, s, i, c]) => <Link key={s} href={`/disciplines/${s}`} style={{ background: c }}><Icon name={i} size={40} />{n}</Link>)}</div>
          </section>
          <section className="widget featured-widget">
            <div className="row"><h2>Featured Media</h2><Link href="/media">View All →</Link></div>
            <div className="cards">
              {photoFeed.slides.slice(0, 3).map((slide) => {
                return (
                  <MediaCard
                    key={slide.image}
                    title={slide.title}
                    slug="other"
                    img={slide.image}
                    meta={`${slide.title} · Featured photography`}
                  />
                );
              })}
            </div>
          </section>
          <CommunityFeed
            initialPosts={publishedPosts}
            images={photoFeed.slides.slice(0, 4).map((slide) => slide.image)}
          />
        </div>
        <div className="right-widgets">
          <section className="panel">
            <div className="row"><h2><Icon name="calendar" /> Upcoming Events</h2><Link href="/events">View Calendar →</Link></div>
            {liveEvents?.length ? liveEvents.map((event) => (
              <Link className="event" key={event.id} href="/live">
                <span><Icon name="calendar" /></span>
                <div><strong>{event.title}</strong><br />{new Date(event.scheduled_at).toLocaleString()} · {event.state}</div>
              </Link>
            )) : sampleEvents.map((event) => (
              <Link className="event" key={event.title} href={`/disciplines/${event.slug}`}>
                <span><Icon name={icon[event.slug] ?? "horse"} /></span>
                <div><strong>{event.title}</strong><br />{event.date}</div>
              </Link>
            ))}
          </section>
          <section className="panel">
            <div className="row"><h2><Icon name="cap" /> Find a Coach</h2><Link href="/coaches">View All →</Link></div>
            <img src="/map.png" alt="Sample map of coach locations" className="map" />
            <Link href="/coaches" className="button dark wide"><Icon name="search" size={20} /> Search Coaches Near You</Link>
          </section>
          <p className="note"><strong>Development stage:</strong> Discovery, community, approved media, moderation, and the livestream foundation are implemented.</p>
        </div>
      </div>
    </>
  );
}
