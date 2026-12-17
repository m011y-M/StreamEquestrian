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

