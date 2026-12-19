import Link from "next/link";
import type { Metadata } from "next";
import { approvedVideos, disciplines } from "@/lib/content";

export const metadata: Metadata = { title: "Videos | StreamEquestrian", description: "Replays and videos from official equestrian channels." };

export default function Videos() {
  const all = approvedVideos();
  return (
    <>
      <h1>Videos</h1>
      <p>Replays and videos from official channels. Each one plays from its owner&apos;s YouTube channel and is credited to them.</p>
      {disciplines.map((discipline) => {
        const list = all.filter((video) => video.discipline === discipline.slug);
        if (list.length === 0) return null;
        return (
          <section className="panel" key={discipline.slug} aria-label={`${discipline.name} videos`}>
            <h2><Link href={`/disciplines/${discipline.slug}`}>{discipline.name}</Link></h2>
            <ul>
              {list.map((video) => (
                <li key={video.videoId}>
                  <Link href={`/videos/${video.videoId}`}>{video.title}</Link>
                  <small> · {video.credit}</small>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
