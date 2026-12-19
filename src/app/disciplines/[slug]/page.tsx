import Toggle from "@/lib/Toggle";
import { notFound } from "next/navigation";
import Link from "next/link";
import { disciplines, approvedVideos } from "@/lib/content";
import { getCurrentUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { createYouTubeEmbed } from "@/server/embeds/youtube";
import { getEquestrianVideos } from "@/lib/commons-videos";
import { getDisciplinePhotos } from "@/lib/discipline-media";

export function generateStaticParams() {
  return disciplines.map((d) => ({ slug: d.slug }));
}

export default async function Discipline({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const discipline = disciplines.find((d) => d.slug === slug);
  if (!discipline) notFound();
  const list = approvedVideos()
    .filter((v) => v.discipline === slug)
    .map((v) => ({ ...v, embed: createYouTubeEmbed(v.videoId) }))
    .filter((v) => v.embed !== null);
  const commonsVideos = await getEquestrianVideos(slug);
  const photos = await getDisciplinePhotos(slug);
  const user = await getCurrentUser();
  let following = false;
  if (user) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: disciplineRow } = await supabase
        .from("disciplines")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (disciplineRow) {
        const { data: follow } = await supabase
          .from("follows")
          .select("follower_id")
          .eq("follower_id", user.id)
          .eq("discipline_id", disciplineRow.id)
          .maybeSingle();
        following = Boolean(follow);
      }
    }
  }

  return (
    <>
      <h1>{discipline.name}</h1>
      <p>{discipline.about}</p>
      <Toggle list="following" id={slug} on="Following" off="Follow" initialActive={following} />
      {photos.length > 0 && (
        <section className="panel" aria-label={`${discipline.name} photography`}>
          <h2>Real {discipline.name} photography</h2>
          <div className="cards">
            {photos.map((photo) => (
              <article className="card" key={photo.image}>
                <a href={photo.source} target="_blank" rel="noreferrer">
                  <img src={photo.image} alt={photo.alt} />
                  <strong>{photo.title}</strong>
                </a>
                <small>
                  <a href={photo.source} target="_blank" rel="noreferrer">{photo.photographer}</a>
                  {" · "}
                  <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a>
                </small>
              </article>
            ))}
          </div>
        </section>
      )}
      <h2>Videos</h2>
      {list.length === 0 && commonsVideos.length === 0 && <p>No reusable videos are available yet.</p>}
      {list.map((v) => (
        <figure key={v.videoId}>
          <iframe
            src={v.embed!.embedUrl}
            title={v.title}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
          <figcaption>
            <Link href={`/videos/${v.videoId}`}>{v.title}</Link>. {v.credit}. <a href={v.embed!.watchUrl}>Watch on YouTube</a>
          </figcaption>
        </figure>
      ))}
      {commonsVideos.slice(0, 3).map((video) => (
        <figure key={video.videoUrl}>
          <video
            controls
            preload="metadata"
            poster={video.posterUrl || undefined}
            src={video.videoUrl}
            aria-label={video.title}
          />
          <figcaption>
            {video.title}.{" "}
            <a href={video.sourceUrl} target="_blank" rel="noreferrer">Wikimedia Commons source</a>.{" "}
            <a href={video.licenseUrl} target="_blank" rel="noreferrer">{video.license}</a>.
          </figcaption>
        </figure>
      ))}
    </>
  );
}
