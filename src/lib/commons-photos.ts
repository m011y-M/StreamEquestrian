import "server-only";
import type { HeroSlide, PhotoFeedStatus } from "./hero-content";

const cacheSeconds = 6 * 60 * 60;
const commonsApi = "https://commons.wikimedia.org/w/api.php";
const currentYear = new Date().getUTCFullYear();
const categories = [
  { title: "Category:Polo", label: "Polo" },
  { title: "Category:Show jumping", label: "Show jumping" },
  { title: "Category:Eventing", label: "Eventing" },
  { title: "Category:Dressage", label: "Dressage" },
  { title: "Category:Endurance riding", label: "Endurance riding" },
  { title: "Category:Combined driving", label: "Combined driving" },
  { title: "Category:Equestrian vaulting", label: "Vaulting" },
  { title: "Category:Reining", label: "Reining" },
  { title: "Category:Fox hunting", label: "Hunting" },
  { title: "Category:Horse racing", label: "Horse racing" },
  { title: `Category:${currentYear} in show jumping`, label: "Show jumping" },
  { title: `Category:${currentYear - 1} in show jumping`, label: "Show jumping" },
  { title: `Category:${currentYear - 2} in show jumping`, label: "Show jumping" },
  { title: `Category:${currentYear} in dressage`, label: "Dressage" },
  { title: `Category:${currentYear - 1} in dressage`, label: "Dressage" },
  { title: `Category:${currentYear} in eventing`, label: "Eventing" },
  { title: `Category:${currentYear - 1} in eventing`, label: "Eventing" },
  { title: `Category:${currentYear} in polo`, label: "Polo" },
  { title: `Category:${currentYear - 1} in polo`, label: "Polo" },
  { title: "Category:Show jumping in the United States", label: "Show jumping" },
  { title: "Category:Dressage in the United States", label: "Dressage" },
  { title: "Category:Eventing in the United States", label: "Eventing" },
  { title: "Category:Polo in the United States", label: "Polo" },
  { title: "Category:Polo in Argentina", label: "Polo" },
  { title: "Category:Horse shows in Argentina", label: "Horse show" },
  { title: "Category:Horse shows in the United States", label: "Horse show" },
];

type CommonsMetadata = { value?: string };
type CommonsImageInfo = {
  timestamp?: string;
  thumburl?: string;
  descriptionurl?: string;
  mime?: string;
  extmetadata?: Record<string, CommonsMetadata>;
};
type CommonsPage = {
  ns: number;
  title: string;
  imageinfo?: CommonsImageInfo[];
};
type CommonsResponse = { query?: { pages?: Record<string, CommonsPage> } };
type Candidate = {
  slide: HeroSlide;
  title: string;
  timestamp: number;
  sport: string;
  country: "United States" | "Argentina";
};

const localHeroSlides: HeroSlide[] = [
  {
    title: "Polo",
    subtitle: "Equestrian sport · local preview photograph",
    image: "/hero-polo.jpg",
    alt: "Polo players racing across a field",
    photographer: "StreamEquestrian",
    country: "United States",
    source: "/hero-polo.jpg",
    license: "Local preview",
    licenseUrl: "/",
  },
  {
    title: "Show jumping",
    subtitle: "Equestrian sport · local preview photograph",
    image: "/hero-showjump.jpg",
    alt: "A show jumping horse and rider clearing a fence",
    photographer: "StreamEquestrian",
    country: "United States",
    source: "/hero-showjump.jpg",
    license: "Local preview",
    licenseUrl: "/",
  },
  {
    title: "Eventing",
    subtitle: "Equestrian sport · local preview photograph",
    image: "/hero-eventing.jpg",
    alt: "An eventing rider jumping across country",
    photographer: "StreamEquestrian",
    country: "United States",
    source: "/hero-eventing.jpg",
    license: "Local preview",
    licenseUrl: "/",
  },
  {
    title: "Dressage",
    subtitle: "Equestrian sport · local preview photograph",
    image: "/hero.jpg",
    alt: "An equestrian rider and horse",
    photographer: "StreamEquestrian",
    country: "United States",
    source: "/hero.jpg",
    license: "Local preview",
    licenseUrl: "/",
  },
  {
    title: "Show jumping",
    subtitle: "Equestrian sport · local preview photograph",
    image: "/m1.png",
    alt: "A show jumping horse and rider in a competition",
    photographer: "StreamEquestrian",
    country: "United States",
    source: "/m1.png",
    license: "Local preview",
    licenseUrl: "/",
  },
];

function plainText(value: string | undefined, maxLength = 180): string {
  return (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function parseLicense(rawLicense: string | undefined): { name: string; url: string } | null {
  const name = plainText(rawLicense).toUpperCase().replace(/\s+/g, " ");
  if (/^CC0(?: 1\.0)?$/.test(name)) {
    return { name: "CC0 1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/" };
  }
  if (/^PUBLIC DOMAIN$/.test(name)) {
    return { name: "Public domain", url: "https://commons.wikimedia.org/wiki/Commons:Licensing#Public_domain" };
  }
  const match = /^CC BY(-SA)? (\d+(?:\.\d+)?)(?: (?:INTERNATIONAL|UNPORTED|GENERIC))?$/.exec(name);
  if (!match) return null;
  const family = match[1] ? "by-sa" : "by";
  return {
    name: `CC BY${match[1] ?? ""} ${match[2]}`,
    url: `https://creativecommons.org/licenses/${family}/${match[2]}/`,
  };
}

function safeHttpsUrl(value: string | undefined, hosts: string[]): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && hosts.includes(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

function parseOriginalDate(value: string | undefined): number | null {
  const date = Date.parse(plainText(value).replace(/^taken on\s*/i, ""));
  return Number.isFinite(date) ? date : null;
}

function findCountry(metadata: Record<string, CommonsMetadata>): Candidate["country"] | null {
  const categories = plainText(metadata.Categories?.value, 12000)
    .split("|")
    .map((category) => category.trim());
  const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const location = normalize(plainText(metadata.Location?.value, 1000));
  const locationEvidence = [...categories.map(normalize), location];

  if (/\bArgentina\b|San Antonio de Areco|Buenos Aires|Cordoba|Mendoza|Rosario|La Plata|Pilar\b/i.test(location) ||
    categories.some((value) => /\bin Argentina\b|\bArgentina photographs?\b|San Antonio de Areco|Buenos Aires|Cordoba|Mendoza|Rosario|La Plata|Pilar\b/i.test(normalize(value)))) {
    return "Argentina";
  }

  const usStates = [
    "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware",
    "Florida", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana",
    "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana",
    "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina",
    "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina",
    "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia",
    "Wisconsin", "Wyoming",
  ];
  const usStatePattern = new RegExp(`(?:\\bin|,\\s*)\\s*(?:${usStates.filter((state) => state !== "Georgia").join("|")})\\b`, "i");
  if (locationEvidence.some((value) =>
    /\bUnited States(?: of America)?\b|\bU\.S\.A?\b|\bUSA\b/i.test(value) ||
    usStatePattern.test(value) || /\bGeorgia \(U\.S\. state\)\b/i.test(value),
  )) {
    return "United States";
  }
  return null;
}

function buildCandidate(page: CommonsPage, sport: string): Candidate | null {
  if (page.ns !== 6) return null;
  const info = page.imageinfo?.[0];
  if (!info || !["image/jpeg", "image/png", "image/webp"].includes(info.mime ?? "")) return null;

  const metadata = info.extmetadata ?? {};
  const country = findCountry(metadata);
  const license = parseLicense(metadata.LicenseShortName?.value);
  const image = safeHttpsUrl(info.thumburl, ["upload.wikimedia.org", "thumb.wikimedia.org"]);
  const source = safeHttpsUrl(info.descriptionurl, ["commons.wikimedia.org"]);
  const photographer = plainText(metadata.Artist?.value) || plainText(metadata.Credit?.value);
  const description = plainText(metadata.ImageDescription?.value);
  const imageText = `${page.title} ${description}`;
  if (
    !country || !license || !image || !source || !photographer ||
    !/\b(?:horse|horses|equestrian|polo|rider|riders|riding|show jumping|eventing|dressage|horse show|jockey)\b/i.test(imageText) ||
    /\b(?:painting|drawing|sculpture|statue|illustration|logo|poster|rendering)\b/i.test(imageText)
  ) return null;

  const title = description || page.title.replace(/^File:/, "").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
  const uploadedAt = Date.parse(info.timestamp ?? "");
  const originalDate = parseOriginalDate(metadata.DateTimeOriginal?.value);
  const timestamp = originalDate ?? (uploadedAt > Date.now() - 180 * 24 * 60 * 60 * 1000 ? uploadedAt : NaN);
  const recentCutoff = Date.now() - 3 * 365 * 24 * 60 * 60 * 1000;
  if (
    !Number.isFinite(timestamp) ||
    timestamp < recentCutoff ||
    timestamp > Date.now() + 24 * 60 * 60 * 1000
  ) return null;

  return {
    title: page.title,
    sport,
    country,
    timestamp,
    slide: {
      title: sport,
      subtitle: `${country} · recent equestrian sport photography (${new Date(timestamp).getUTCFullYear()})`,
      image,
      alt: description || `${sport} competition photograph`,
      photographer,
      country,
      source,
      license: license.name,
      licenseUrl: license.url,
    },
  };
}

async function fetchCategory(category: { title: string; label: string }): Promise<Candidate[]> {
  const url = new URL(commonsApi);
  const params: Record<string, string> = {
    action: "query",
    generator: "categorymembers",
    gcmtitle: category.title,
    gcmtype: "file",
    gcmsort: "timestamp",
    gcmdir: "desc",
    gcmlimit: "20",
    prop: "imageinfo",
    iiprop: "url|mime|extmetadata|timestamp",
    iiurlwidth: "1600",
    format: "json",
  };
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  const response = await fetch(url, {
    headers: { "User-Agent": "StreamEquestrian/1.0 (Wikimedia Commons image feed)" },
    next: { revalidate: cacheSeconds },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Wikimedia Commons returned HTTP ${response.status}`);

  const data = await response.json() as CommonsResponse;
  return Object.values(data.query?.pages ?? {})
    .map((page) => buildCandidate(page, category.label))
    .filter((candidate): candidate is Candidate => candidate !== null)
    .slice(0, 8);
}

function dateStamp(date: Date): string {
  return `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}${String(date.getUTCDate()).padStart(2, "0")}00`;
}

async function getRecentViews(title: string, start: string, end: string): Promise<number> {
  const article = encodeURIComponent(title.replace(/ /g, "_"));
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/commons.wikimedia.org/all-access/user/${article}/daily/${start}/${end}`;
  const response = await fetch(url, {
    headers: { "User-Agent": "StreamEquestrian/1.0 (Wikimedia Commons image feed)" },
    next: { revalidate: cacheSeconds },
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 404) return 0;
  if (!response.ok) throw new Error(`Wikimedia pageviews returned HTTP ${response.status}`);

  const data = await response.json() as { items?: Array<{ views?: number }> };
  return (data.items ?? []).reduce((total, item) => total + (item.views ?? 0), 0);
}

export async function getHeroPhotoFeed(): Promise<{ slides: HeroSlide[]; status: PhotoFeedStatus }> {
  const candidates: Candidate[] = [];
  const results = await Promise.allSettled(
    categories.slice(0, 8).map((category) => fetchCategory(category))
  );
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      candidates.push(...result.value);
    } else {
      console.warn(`Unable to load ${categories[index].label} photos.`, result.reason);
    }
  });
  if (candidates.length === 0) {
    console.warn("No recent, attribution-ready equestrian photos from the United States or Argentina are available.");
    return { slides: localHeroSlides, status: "fallback" };
  }

  const recentCandidates = [...new Map(candidates.map((candidate) => [candidate.title, candidate])).values()]
    .sort((a, b) => b.timestamp - a.timestamp);
  if (recentCandidates.length === 0) {
    console.warn("Wikimedia Commons returned no recent, attribution-ready photos from the selected countries.");
    return { slides: localHeroSlides, status: "fallback" };
  }

  const endDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const startDate = new Date(endDate.getTime() - 29 * 24 * 60 * 60 * 1000);
  const start = dateStamp(startDate);
  const end = dateStamp(endDate);
  const candidatesToRank = recentCandidates.slice(0, 12);
  const viewResults = await Promise.allSettled(
    candidatesToRank.map((candidate) => getRecentViews(candidate.title, start, end))
  );
  const hasViewData = viewResults.every((result) => result.status === "fulfilled");

  const ranked = candidatesToRank.map((candidate, index) => ({
    ...candidate,
    views: viewResults[index].status === "fulfilled" ? viewResults[index].value : 0,
  }));
  viewResults.forEach((result, index) => {
    if (result.status === "rejected") console.warn(`Unable to rank Wikimedia image ${recentCandidates[index].title} by pageviews.`, result.reason);
  });

  const popularityRanked = ranked.sort((a, b) => b.views - a.views || b.timestamp - a.timestamp);
  const chosen: typeof ranked = [];
  const seenSports = new Set<string>();

  // Give every available discipline at least one carousel position before a
  // popular sport can occupy additional positions.
  for (const candidate of popularityRanked) {
    if (chosen.length >= 8) break;
    if (!seenSports.has(candidate.sport)) {
      chosen.push(candidate);
      seenSports.add(candidate.sport);
    }
  }

  const sportCounts = new Map<string, number>();
  for (const candidate of chosen) {
    sportCounts.set(candidate.sport, (sportCounts.get(candidate.sport) ?? 0) + 1);
  }
  for (const candidate of popularityRanked) {
    if (chosen.length >= 8) break;
    if (chosen.includes(candidate)) continue;
    const sportCount = sportCounts.get(candidate.sport) ?? 0;
    if (sportCount < 2) {
      chosen.push(candidate);
      sportCounts.set(candidate.sport, sportCount + 1);
    }
  }

  const slides = chosen.map((candidate) => candidate.slide);
  const seenImages = new Set(slides.map((slide) => slide.image));
  let addedFallback = false;
  for (const fallback of localHeroSlides) {
    if (slides.length >= 5) break;
    if (!seenImages.has(fallback.image)) {
      slides.push(fallback);
      seenImages.add(fallback.image);
      addedFallback = true;
    }
  }

  return {
    slides,
    status: addedFallback ? "fallback" : hasViewData ? "popular" : "recent",
  };
}
