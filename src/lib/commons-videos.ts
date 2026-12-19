import "server-only";

export type EquestrianVideo = {
  title: string;
  description: string;
  videoUrl: string;
  posterUrl: string;
  sourceUrl: string;
  photographer: string;
  license: string;
  licenseUrl: string;
};

type CommonsMetadata = { value?: string };
type CommonsImageInfo = {
  url?: string;
  thumburl?: string;
  descriptionurl?: string;
  mime?: string;
  extmetadata?: Record<string, CommonsMetadata>;
};
type CommonsPage = { title: string; imageinfo?: CommonsImageInfo[] };
type CommonsResponse = { query?: { pages?: Record<string, CommonsPage> } };

function text(value: string | undefined): string {
  return (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export async function getEquestrianVideos(): Promise<EquestrianVideo[]> {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", "equestrian sport filetype:video");
  url.searchParams.set("gsrlimit", "12");
  url.searchParams.set("gsrnamespace", "6");
  url.searchParams.set("prop", "imageinfo");
  url.searchParams.set("iiprop", "url|mime|extmetadata");
  url.searchParams.set("iiurlwidth", "1280");
  url.searchParams.set("format", "json");

  let data: CommonsResponse;
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "StreamEquestrian/1.0 (Wikimedia Commons video feed)" },
      next: { revalidate: 21600 },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return [];
    data = await response.json() as CommonsResponse;
  } catch {
    // Network failure must not break the page or the build; the page shows a friendly message instead.
    return [];
  }
  return Object.values(data.query?.pages ?? [])
    .map((page): EquestrianVideo | null => {
      const info = page.imageinfo?.[0];
      const metadata = info?.extmetadata ?? {};
      const videoUrl = info?.url;
      if (!videoUrl || !["video/webm", "video/ogg", "video/mp4"].includes(info?.mime ?? "")) return null;
      const licenseUrl = text(metadata.LicenseUrl?.value);
      if (!licenseUrl || !licenseUrl.startsWith("https://")) return null;

      return {
        title: text(metadata.ObjectName?.value) || page.title.replace(/^File:/, "").replace(/\.(webm|ogv|mp4)$/i, ""),
        description: text(metadata.ImageDescription?.value),
        videoUrl,
        posterUrl: info?.thumburl ?? "",
        sourceUrl: info?.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
        photographer: text(metadata.Artist?.value) || text(metadata.Credit?.value) || "Wikimedia contributor",
        license: text(metadata.LicenseShortName?.value) || "Creative Commons",
        licenseUrl,
      };
    })
    .filter((video): video is EquestrianVideo => video !== null)
    .slice(0, 6);
}
