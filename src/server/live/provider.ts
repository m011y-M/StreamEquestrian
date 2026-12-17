import "server-only";

export type LiveEventLifecycle =
  | "scheduled"
  | "ready"
  | "live"
  | "ended"
  | "failed";

export type LiveStreamCredentials = {
  expiresAt: string;
  ingestUrl?: string;
  ingestKey?: string;
  viewerToken?: string;
};

export interface LiveStreamProvider {
  readonly name: string;
  createEvent(input: {
    title: string;
    startsAt: string;
  }): Promise<{ providerEventId: string }>;
  createViewerToken(providerEventId: string): Promise<LiveStreamCredentials>;
  createIngestCredentials(providerEventId: string): Promise<LiveStreamCredentials>;
}

export function getLiveStreamProvider(): LiveStreamProvider | null {
  if (process.env.LIVE_STREAM_PROVIDER !== "managed") return null;
  return null;
}
