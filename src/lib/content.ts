export const disciplines = [
  { slug: "polo", name: "Polo", about: "Two teams on horseback drive a ball through goals, playing in timed periods called chukkas." },
  { slug: "eventing", name: "Eventing", about: "One horse and rider complete dressage, cross-country and show jumping." },
  { slug: "show-jumping", name: "Show jumping", about: "Riders jump a course of fences, aiming to stay clear and within the time." },
  { slug: "dressage", name: "Dressage", about: "Horse and rider perform set movements that judges score for accuracy and harmony." },
  { slug: "hunting", name: "Hunting", about: "Riders follow hounds across country, often along a laid scent trail." },
  { slug: "endurance", name: "Endurance", about: "Long-distance rides where the horse's health is checked along the way." },
  { slug: "racing", name: "Racing", about: "Thoroughbreds run flat races over set distances. The Kentucky Derby is the best-known race in the United States." },
  { slug: "western", name: "Western", about: "Disciplines rooted in ranch work, such as reining, where horses perform spins, sliding stops and lead changes in a pattern." },
  { slug: "other", name: "More disciplines", about: "Driving, vaulting and other equestrian sports." },
];

// Add only videos you have the right to embed. videoId is the 11 characters after "v=".
// status: "pending-review" until the checklist in CONTENT_POLICY.md is completed, then "approved".
// All entries play through the official YouTube embed from the owner's own channel. Nothing is re-hosted.
export type SeedVideo = { title: string; discipline: string; videoId: string; credit: string; status: "pending-review" | "approved" };
export const videos: SeedVideo[] = [
  { title: "Grand Prix, FEI Dressage World Cup 2025/26, Göteborg", discipline: "dressage", videoId: "x_fXgq5s5cA", credit: "FEI YouTube channel", status: "approved" },
  { title: "Grand Prix Freestyle, FEI Dressage Nations Cup 2026, Hagen", discipline: "dressage", videoId: "Vy4Suxxwlv4", credit: "FEI YouTube channel", status: "approved" },
  { title: "Grand Prix Freestyle, FEI Dressage Nations Cup, Hickstead", discipline: "dressage", videoId: "W_4TcsSPWZo", credit: "FEI YouTube channel", status: "approved" },
  { title: "Grand Prix Freestyle, FEI Dressage Nations Cup, Compiègne", discipline: "dressage", videoId: "ySXECig6ksU", credit: "FEI YouTube channel", status: "approved" },
  { title: "Longines Grand Prix, FEI Jumping Nations Cup 2019, Langley", discipline: "show-jumping", videoId: "ppaomtEEERw", credit: "FEI YouTube channel", status: "approved" },
  { title: "Longines Grand Prix, FEI Jumping Nations Cup 2019, St. Gallen", discipline: "show-jumping", videoId: "qO7to-xVqyE", credit: "FEI YouTube channel", status: "approved" },
  { title: "Longines Grand Prix, FEI Jumping Nations Cup 2019, Dublin", discipline: "show-jumping", videoId: "IcaUqA3rf0Y", credit: "FEI YouTube channel", status: "approved" },
  { title: "Full replay: Grand Prix, FEI Jumping Nations Cup 2018, St. Gallen", discipline: "show-jumping", videoId: "25gVVveXHjk", credit: "FEI YouTube channel", status: "approved" },
  { title: "Cross-country, FEI Eventing Nations Cup 2022, Pratoni", discipline: "eventing", videoId: "A70NcS88SeM", credit: "FEI YouTube channel", status: "approved" },
  { title: "Cross-country course walk-through, FEI World Championships 2022", discipline: "eventing", videoId: "I3mobxcAuoI", credit: "Organising committee, Pratoni 2022", status: "approved" },
  { title: "Pratoni 2022 cross-country preview", discipline: "eventing", videoId: "lFTJfNT2AdI", credit: "FEI Eventing World Championship Pratoni 2022", status: "approved" },
  { title: "Kentucky Derby 2022, full race", discipline: "racing", videoId: "wIYD42DV3Ro", credit: "NBC Sports", status: "approved" },
  { title: "Kentucky Derby 2023, full race", discipline: "racing", videoId: "aUDgaN6iHFc", credit: "NBC Sports", status: "approved" },
  { title: "Kentucky Derby 2024, full race", discipline: "racing", videoId: "C5Yb-2xEMzg", credit: "NBC Sports", status: "approved" },
  { title: "Kentucky Derby 2025, full race", discipline: "racing", videoId: "NqrDJmmh1AA", credit: "NBC Sports", status: "approved" },
];

// Sample entries copied from the design. Check or replace before publishing.
export const sampleMedia = [
  { title: "Grand Prix Highlights", slug: "show-jumping", img: "m1", meta: "Show Jumping • 2 days ago" },
  { title: "Sunset Polo Match", slug: "polo", img: "m2", meta: "Polo • 3 days ago" },
  { title: "Eventing: Cross Country Course Walk", slug: "eventing", img: "m3", meta: "Eventing • 5 days ago" },
];
// Dates change every year, so recurring events show a pattern. Check each organizer for current dates.
export const sampleEvents = [
  { title: "Kentucky Derby, Churchill Downs", slug: "racing", date: "First Saturday in May" },
  { title: "FEI Jumping Nations Cup", slug: "show-jumping", date: "Annual series" },
  { title: "FEI Dressage Nations Cup", slug: "dressage", date: "Annual series" },
  { title: "FEI Eventing Nations Cup", slug: "eventing", date: "Annual series" },
  { title: "NRHA Futurity, Oklahoma City", slug: "western", date: "Late Nov to early Dec" },
];

export const approvedVideos = (): SeedVideo[] => videos.filter((video) => video.status === "approved");
