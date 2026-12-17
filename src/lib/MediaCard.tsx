import Link from "next/link";
import Toggle from "./Toggle";

export default function MediaCard({ title, slug, img, meta }: { title: string; slug: string; img: string; meta: string }) {
  const imageSource = img.startsWith("/") || img.startsWith("http")
    ? img
    : `/${img}.png`;
  return (
    <div className="card">
      <Link href={`/disciplines/${slug}`}><img src={imageSource} alt={title} /><strong>{title}</strong><small>{meta}</small></Link>
      <Toggle list="saved" id={img} on="Saved" off="Save" />
    </div>
  );
}
