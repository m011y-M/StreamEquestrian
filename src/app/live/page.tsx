import { getCurrentUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { createLiveEvent, issueLiveViewerToken, issueLiveIngestCredentials } from "./actions";

export default async function LivePage() {
  const user = await getCurrentUser();
  const supabase = await createSupabaseServerClient();
  let isAdministrator = false;
  if (user && supabase) {
    const { data: role } = await supabase
      .from("roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    isAdministrator = role?.role === "administrator";
  }

  const { data: liveEvents } = supabase
    ? await supabase
        .from("live_events")
        .select("id, title, state, scheduled_at")
        .order("scheduled_at", { ascending: true })
    : { data: null };

  return (
    <>
      <h1>Livestreams</h1>
      <p>Managed livestreaming remains disabled until a provider is configured and operationally approved.</p>
      <section className="panel">
        <h2>Schedule</h2>
        {!liveEvents?.length && <p>No live events are currently scheduled.</p>}
        {liveEvents?.map((event) => (
          <article key={event.id}>
            <strong>{event.title}</strong>
            <p>{event.state} - {new Date(event.scheduled_at).toLocaleString()}</p>
            {["ready", "live"].includes(event.state) && (
              <form action={async () => {
                "use server";
                await issueLiveViewerToken(event.id);
              }}>
                <button className="button dark" type="submit">Issue viewer access</button>
              </form>
            )}
            {isAdministrator && (
              <form action={async () => {
                "use server";
                await issueLiveIngestCredentials(event.id);
              }}>
                <button className="button" type="submit">Issue ingest access</button>
              </form>
            )}
          </article>
        ))}
      </section>
      {isAdministrator && (
        <section className="panel">
          <h2>Schedule a live event</h2>
          <form action={async (formData) => { "use server"; await createLiveEvent(formData); }} className="auth-form">
            <label>Title<input name="title" required minLength={3} maxLength={160} /></label>
            <label>Start time<input name="startsAt" type="datetime-local" required /></label>
            <label>Discipline
              <select name="disciplineSlug" defaultValue="">
                <option value="">General</option>
                <option value="polo">Polo</option>
                <option value="eventing">Eventing</option>
                <option value="show-jumping">Show jumping</option>
                <option value="dressage">Dressage</option>
              </select>
            </label>
            <button className="button dark" type="submit">Schedule</button>
          </form>
        </section>
      )}
    </>
  );
}
