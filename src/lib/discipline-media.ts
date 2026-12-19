import "server-only";

export type DisciplinePhoto = {
  title: string;
  image: string;
  alt: string;
  source: string;
  photographer: string;
  license: string;
  licenseUrl: string;
};

type CommonsMetadata = { value?: string };
type CommonsImageInfo = {
  thumburl?: string;
  descriptionurl?: string;
  mime?: string;
  extmetadata?: Record<string, CommonsMetadata>;
};
type CommonsPage = { ns: number; title: string; imageinfo?: CommonsImageInfo[] };
type CommonsResponse = { query?: { pages?: Record<string, CommonsPage> } };

const categories: Record<string, string[]> = {
  polo: ["Polo", "Polo in the United States", "Polo in Argentina"],
  eventing: ["Eventing", "Eventing in the United States"],
  "show-jumping": ["Show jumping", "Show jumping in the United States"],
  dressage: ["Dressage", "Dressage in the United States"],
  hunting: ["Fox hunting"],
  endurance: ["Endurance riding"],
  racing: ["Horse racing"],
  western: ["Reining"],
  other: ["Equestrian sports", "Equestrianism"],
};

function text(value: string | undefined, length = 220): string {
  return (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, length);
}

function license(value: string | undefined): { name: string; url: string } | null {
  const name = text(value).toUpperCase();
  if (/^CC0/.test(name)) return { name: "CC0", url: "https://creativecommons.org/publicdomain/zero/1.0/" };
  if (/^PUBLIC DOMAIN/.test(name)) return { name: "Public domain", url: "https://commons.wikimedia.org/wiki/Commons:Licensing" };
  const match = /^CC BY(-SA)? (\d+(?:\.\d+)?)/.exec(name);
  if (!match) return null;
  const family = match[1] ? "by-sa" : "by";
  return { name: `CC BY${match[1] ?? ""} ${match[2]}`, url: `https://creativecommons.org/licenses/${family}/${match[2]}/` };
}

function safeUrl(value: string | undefined, hosts: string[]): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && hosts.includes(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

export async function getDisciplinePhotos(slug: string): Promise<DisciplinePhoto[]> {
  const names = categories[slug] ?? categories.other;
  const photos: DisciplinePhoto[] = [];
  const categoryResults = await Promise.allSettled(names.slice(0, 5).map(async (name) => {
    const found: DisciplinePhoto[] = [];
    const url = new URL("https://commons.wikimedia.org/w/api.php");
    url.searchParams.set("action", "query");
    url.searchParams.set("generator", "categorymembers");
    url.searchParams.set("gcmtitle", `Category:${name}`);
    url.searchParams.set("gcmtype", "file");
    url.searchParams.set("gcmsort", "timestamp");
    url.searchParams.set("gcmdir", "desc");
    url.searchParams.set("gcmlimit", "30");
    url.searchParams.set("prop", "imageinfo");
    url.searchParams.set("iiprop", "url|mime|extmetadata");
    url.searchParams.set("iiurlwidth", "1600");
    url.searchParams.set("format", "json");

    try {
      const response = await fetch(url, {
        headers: { "User-Agent": "StreamEquestrian/1.0 (licensed equestrian media feed)" },
        next: { revalidate: 21600 },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return found;
      const data = await response.json() as CommonsResponse;

      for (const page of Object.values(data.query?.pages ?? {})) {
        if (page.ns !== 6) continue;
        const info = page.imageinfo?.[0];
        if (!info || !["image/jpeg", "image/png", "image/webp"].includes(info.mime ?? "")) continue;
        const metadata = info.extmetadata ?? {};
        const parsedLicense = license(metadata.LicenseShortName?.value);
        const image = safeUrl(info.thumburl, ["upload.wikimedia.org", "thumb.wikimedia.org"]);
        const source = safeUrl(info.descriptionurl, ["commons.wikimedia.org"]);
        if (!parsedLicense || !image || !source) continue;
        const description = text(metadata.ImageDescription?.value);
        const photographer = text(metadata.Artist?.value) || text(metadata.Credit?.value);
        if (!photographer) continue;
        const imageText = `${page.title} ${description}`;
        if (!/\b(?:horse|equestrian|rider|riding|polo|dressage|eventing|jumping|hunting|racing|reining)\b/i.test(imageText)) continue;
        if (/\b(?:painting|drawing|sculpture|statue|illustration|logo|poster|postcard|engraving|lithograph)\b/i.test(imageText)) continue;
        found.push({
          title: text(description) || page.title.replace(/^File:/, "").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
          image,
          alt: description || `Equestrian photography for ${slug}`,
          source,
          photographer,
          license: parsedLicense.name,
          licenseUrl: parsedLicense.url,
        });
      }
    } catch {}
    return found;
  }));
  for (const result of categoryResults) {
    if (result.status === "fulfilled") photos.push(...result.value);
  }

  return photos.filter((photo, index, list) =>
    list.findIndex((candidate) => candidate.image === photo.image) === index
  );
}
