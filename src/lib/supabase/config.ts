export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** When false the app runs in Demo Mode with on-device storage. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Routes that require a session when Supabase is configured. */
export const PROTECTED_PREFIXES = [
  "/home",
  "/hijab",
  "/streak",
  "/rate",
  "/try-on",
  "/wishlist",
  "/avatar",
  "/wardrobe",
  "/closet",
  "/stylist",
  "/outfits",
  "/planner",
  "/inspo",
  "/insights",
  "/profile",
  "/onboarding",
];

export const AUTH_ROUTES = ["/login", "/signup", "/forgot-password"];
