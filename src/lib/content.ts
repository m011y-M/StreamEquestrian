export const disciplines = [
  { slug: "polo", name: "Polo", about: "Two teams on horseback drive a ball through goals, playing in timed periods called chukkas." },
  { slug: "eventing", name: "Eventing", about: "One horse and rider complete dressage, cross-country and show jumping." },
  { slug: "show-jumping", name: "Show jumping", about: "Riders jump a course of fences, aiming to stay clear and within the time." },
  { slug: "dressage", name: "Dressage", about: "Horse and rider perform set movements that judges score for accuracy and harmony." },
  { slug: "hunting", name: "Hunting", about: "Riders follow hounds across country, often along a laid scent trail." },
  { slug: "endurance", name: "Endurance", about: "Long-distance rides where the horse's health is checked along the way." },
  { slug: "other", name: "More disciplines", about: "Endurance, driving, vaulting, reining and other equestrian sports." },
];

// Add only videos you have the right to embed. videoId is the 11 characters after "v=".
export const videos: { title: string; discipline: string; videoId: string; credit: string }[] = [];

// Sample entries copied from the design. Check or replace before publishing.
export const sampleMedia = [
  { title: "Grand Prix Highlights", slug: "show-jumping", img: "m1", meta: "Show Jumping • 2 days ago" },
  { title: "Sunset Polo Match", slug: "polo", img: "m2", meta: "Polo • 3 days ago" },
  { title: "Eventing: Cross Country Course Walk", slug: "eventing", img: "m3", meta: "Eventing • 5 days ago" },
];
export const sampleEvents = [
  { title: "Westchester Polo Cup", slug: "polo", date: "May 17 – 19" },
  { title: "Tryon Spring Classic", slug: "show-jumping", date: "May 23 – 26" },
  { title: "Kentucky Three-Day Event", slug: "eventing", date: "Jun 6 – 9" },
];
