import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { approvedVideos, disciplines } from "@/lib/content";
import { createYouTubeEmbed } from "@/server/embeds/youtube";

export const dynamicParams = false;
export function generateStaticParams() {
  return approvedVideos().map((video) => ({ videoId: video.videoId }));
}

export async function generateMetadata({ params }: { params: Promise<{ videoId: string }> }): Promise<Metadata> {
  const { videoId } = await params;
  const video = approvedVideos().find((item) => item.videoId === videoId);
  return { title: video ? `${video.title} | StreamEquestrian` : "Video | StreamEquestrian" };
}

export default async function VideoPage({ params }: { params: Promise<{ videoId: string }> }) {
  const { videoId } = await params;
  const video = approvedVideos().find((item) => item.videoId === videoId);
  const embed = video ? createYouTubeEmbed(video.videoId) : null;
  if (!video || !embed) notFound();
  const discipline = disciplines.find((item) => item.slug === video.discipline);
  const related = approvedVideos().filter((item) => item.discipline === video.discipline && item.videoId !== video.videoId).slice(0, 4);

  return (
    <>
      <p><Link href="/videos">All videos</Link>{discipline && <> · <Link href={`/disciplines/${discipline.slug}`}>{discipline.name}</Link></>}</p>
      <h1>{video.title}</h1>
      <figure>
        <iframe
          src={embed.embedUrl}
          title={video.title}
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
        <figcaption>
          Source: {video.credit}. <a href={embed.watchUrl} target="_blank" rel="noreferrer">Watch on YouTube</a> if the player does not load. Owners can disable embedding or remove videos at any time.
        </figcaption>
      </figure>
      {discipline && <p>{discipline.about}</p>}
      {related.length > 0 && (
        <section className="panel" aria-label="More videos">
          <h2>More {discipline?.name ?? ""} videos</h2>
          <ul>{related.map((item) => <li key={item.videoId}><Link href={`/videos/${item.videoId}`}>{item.title}</Link></li>)}</ul>
        </section>
      )}
    </>
  );
}
