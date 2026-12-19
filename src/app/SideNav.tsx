"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/lib/Icon";

const items: [IconName, string, string][] = [["home", "Home", "/"], ["search", "Discover", "/discover"], ["users", "Following", "/following"], ["calendar", "Events", "/events"], ["media", "Media", "/media"], ["media", "Videos", "/videos"], ["chat", "Livestreams", "/live"], ["chat", "Community", "/community"], ["bookmark", "Saved", "/saved"]];

export default function SideNav() {
  const path = usePathname();
  return <nav aria-label="Main">{items.map(([icon, name, href]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}><Icon name={icon} />{name}</Link>)}</nav>;
}
