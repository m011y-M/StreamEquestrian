import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import SideNav from "./SideNav";
import Icon from "@/lib/Icon";
import { getCurrentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "StreamEquestrian", description: "The home of equestrian media." };
export const viewport = { viewportFit: "cover" as const };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body>
        <aside>
          <img src="/logo.png" alt="" width={82} />
          <SideNav />
        </aside>
        <div className="page">
          <header>
            <Link href="/" className="brand"><img src="/logo-header.png" alt="" />StreamEquestrian</Link>
            <nav aria-label="Disciplines">
              {[["Polo", "polo"], ["Show Jumping", "show-jumping"], ["Eventing", "eventing"], ["Dressage", "dressage"]].map(([n, v]) => <Link key={v} href={`/disciplines/${v}`}>{n}</Link>)}
              <details><summary>More ▾</summary><div>{[["Racing", "racing"], ["Western", "western"], ["Hunting", "hunting"], ["Endurance", "endurance"], ["Other", "other"]].map(([n, v]) => <a key={v} href={`/disciplines/${v}`}>{n}</a>)}</div></details>
            </nav>
            <form action="/discover"><Icon name="search" size={20} /><input name="q" type="search" maxLength={60} placeholder="Search events, people, media..." aria-label="Search" /></form>
            <details><summary aria-label="Notifications"><Icon name="bell" /></summary><div>No notifications yet.</div></details>
            {user ? (
              <form action="/auth/signout" method="post" className="me">
                <button type="submit" className="profile-signout" aria-label="Sign out">
                  <img src="/avatar.png" alt="" width={52} height={52} className="round" />
                  <span className="profile-info">
                    <strong>{user.displayName ?? "Member"}</strong>
                    <small>{user.email}</small>
                  </span>
                </button>
              </form>
            ) : (
            <Link href="/login" className="me" aria-label="Sign in or create an account">
              <img src="/avatar.png" alt="" width={52} height={52} className="round" />
              <span className="profile-info">
                <strong>Guest rider</strong>
                <small>Sign in</small>
              </span>
            </Link>
            )}
          </header>
          <main>{children}</main>
          <footer><Link href="/privacy">Privacy</Link></footer>
        </div>
      </body>
    </html>
  );
}
