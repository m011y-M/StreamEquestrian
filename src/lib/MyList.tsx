"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { read } from "./Toggle";
import { disciplines, sampleMedia } from "./content";

export default function MyList({ list, initialIds }: { list: "saved" | "following"; initialIds?: string[] }) {
  const [ids, setIds] = useState<string[]>(initialIds ?? []);
  useEffect(() => {
    if (!initialIds) setIds(read(list));
  }, [initialIds, list]);
  const items = list === "saved"
    ? sampleMedia.filter((m) => ids.includes(m.img)).map((m) => ({ name: m.title, slug: m.slug }))
    : disciplines.filter((d) => ids.includes(d.slug));
  if (!items.length) return <p>Nothing here yet. {list === "saved" ? <Link href="/media">Save something from Media.</Link> : <Link href="/disciplines/polo">Open a discipline and press Follow.</Link>}</p>;
  return <ul>{items.map((i) => <li key={i.name}><Link href={`/disciplines/${i.slug}`}>{i.name}</Link></li>)}</ul>;
}
