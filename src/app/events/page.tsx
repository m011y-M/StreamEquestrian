import Link from "next/link";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { sampleEvents } from "@/lib/content";

export default async function EventsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: liveEvents } = supabase
    ? await supabase
        .from("live_events")
        .select("id, title, state, scheduled_at")
        .order("scheduled_at", { ascending: true })
    : { data: null };

  return (
    <>
      <h1>Events</h1>
      <section className="panel">
        <h2>Livestream schedule</h2>
        {!liveEvents?.length && <p>No live events are currently scheduled.</p>}
        {liveEvents?.map((event) => (
          <article key={event.id}>
            <strong>{event.title}</strong>
            <p>{event.state} · {new Date(event.scheduled_at).toLocaleString()}</p>
            <Link className="button" href="/live">Open livestream page</Link>
          </article>
        ))}
      </section>
      <section className="panel">
        <h2>Upcoming equestrian events</h2>
        <ul>
          {sampleEvents.map((event) => (
            <li key={event.title}>
              <strong>{event.title}</strong> · {event.date}
              {" "}
              <Link href={`/disciplines/${event.slug}`}>View discipline</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
