import "server-only";

type ServerEnvironment = {
  appEnvironment: "development" | "preview" | "production";
  supabaseUrl: string | undefined;
  supabasePublishableKey: string | undefined;
  supabaseSecretKey: string | undefined;
};

function appEnvironment(): ServerEnvironment["appEnvironment"] {
  if (process.env.VERCEL_ENV === "production") return "production";
  if (process.env.VERCEL_ENV === "preview") return "preview";
  return "development";
}

export function getServerEnvironment(): ServerEnvironment {
  return {
    appEnvironment: appEnvironment(),
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    supabaseSecretKey: process.env.SUPABASE_SECRET_KEY,
  };
}
