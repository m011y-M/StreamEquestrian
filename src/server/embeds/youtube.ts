export type YouTubeEmbed = {
  provider: "youtube";
  videoId: string;
  embedUrl: string;
  watchUrl: string;
};

export function parseYouTubeVideoId(value: string): string | null {
  const trimmed = value.trim();
  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    if (!["www.youtube.com", "youtube.com", "m.youtube.com", "youtu.be"].includes(url.hostname)) return null;
    const id = url.hostname === "youtu.be"
      ? url.pathname.slice(1).split("/")[0]
      : url.searchParams.get("v");
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function createYouTubeEmbed(value: string): YouTubeEmbed | null {
  const videoId = parseYouTubeVideoId(value);
  if (!videoId) return null;
  return {
    provider: "youtube",
    videoId,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
  };
}

export type InstagramEmbed = {
  provider: "instagram";
  shortcode: string;
  embedUrl: string;
  postUrl: string;
};

export function parseInstagramShortcode(value: string): string | null {
  const trimmed = value.trim();
  if (/^[A-Za-z0-9_-]{5,30}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(url.hostname)) return null;
    const match = /^\/p\/([A-Za-z0-9_-]{5,30})\/?/.exec(url.pathname);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export function createInstagramEmbed(value: string): InstagramEmbed | null {
  const shortcode = parseInstagramShortcode(value);
  if (!shortcode) return null;
  return {
    provider: "instagram",
    shortcode,
    embedUrl: `https://www.instagram.com/p/${shortcode}/embed/captioned/`,
    postUrl: `https://www.instagram.com/p/${shortcode}/`,
  };
}

