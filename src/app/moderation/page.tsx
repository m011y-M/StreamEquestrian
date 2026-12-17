import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { moderateMedia } from "./actions";

export default async function ModerationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?error=configuration");
  const { data: role } = await supabase
    .from("roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!role || !["moderator", "administrator"].includes(role.role)) {
    redirect("/");
  }

  const { data: media } = await supabase
    .from("media_items")
    .select("id, title, media_kind, publication_state, created_at")
    .in("publication_state", ["draft", "pending"])
    .order("created_at", { ascending: true });

  const { data: reports } = await supabase
    .from("reports")
    .select("id, target_type, target_id, reason, state, created_at")
    .eq("state", "open")
    .order("created_at", { ascending: true });

  async function decide(mediaId: string, decision: "publish" | "reject") {
    "use server";
    await moderateMedia({ mediaId, decision });
  }

  return (
    <>
      <h1>Content moderation</h1>
      <section className="panel">
        <h2>Media queue</h2>
        {!media?.length && <p>No media is awaiting review.</p>}
        {media?.map((item) => (
          <article key={item.id}>
            <strong>{item.title}</strong>
            <p>{item.media_kind} — {item.publication_state}</p>
            <form action={decide.bind(null, item.id, "publish")}><button className="button dark" type="submit">Approve</button></form>
            <form action={decide.bind(null, item.id, "reject")}><button className="button" type="submit">Reject</button></form>
          </article>
        ))}
      </section>
      <section className="panel">
        <h2>Open reports</h2>
        {!reports?.length && <p>No open reports.</p>}
        {reports?.map((report) => (
          <article key={report.id}>
            <strong>{report.target_type}</strong>
            <p>{report.reason}</p>
          </article>
        ))}
      </section>
    </>
  );
}
