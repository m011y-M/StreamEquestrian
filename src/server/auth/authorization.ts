import "server-only";

import { getCurrentUser } from "@/server/auth/session";

export type PlatformRole = "member" | "contributor" | "moderator" | "administrator";

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Authentication required");
  return user;
}
