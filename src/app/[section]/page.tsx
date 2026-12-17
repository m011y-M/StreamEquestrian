import MediaCard from "@/lib/MediaCard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { sampleMedia, sampleEvents } from "@/lib/content";
import UploadMedia from "@/lib/UploadMedia";
import { getHeroPhotoFeed } from "@/lib/commons-photos";

const pages = {
  media: { title: "Media", note: "Published media and approved uploads. Pending submissions require moderation.", items: sampleMedia },
  events: { title: "Events", note: "Upcoming equestrian events and managed livestream schedule.", items: sampleEvents },
  coaches: { title: "Coaches", note: "A directory of verified coaches is coming later.", items: [] },
  community: { title: "Community", note: "Community posts are submitted for moderation before publication.", items: [] },
};

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(pages).map((section) => ({ section }));
}

export default async function Section({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!Object.hasOwn(pages, section)) notFound();
  const page = pages[section as keyof typeof pages];
  const photoFeed = section === "media" ? await getHeroPhotoFeed() : null;
  return (
    <>
      <h1>{page.title}</h1>
      <p>{page.note}</p>
      {section === "media" ? (
        <>
          <div className="cards">
            {(photoFeed?.slides.length ? photoFeed.slides.slice(0, 3) : sampleMedia).map((slide, index) => {
              const source = "image" in slide
                ? { title: slide.title, slug: "other", img: slide.image, meta: `${slide.title} · Featured photography` }
                : slide;
              return <MediaCard key={"image" in slide ? slide.image : slide.img} {...source} />;
            })}
          </div>
          <section className="panel"><h2>Submit media</h2><UploadMedia /></section>
        </>
      ) : <ul>{page.items.map((i) => <li key={i.title}><Link href={`/disciplines/${i.slug}`}>{i.title}</Link></li>)}</ul>}
    </>
  );
}
