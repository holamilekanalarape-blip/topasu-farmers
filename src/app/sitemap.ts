import type { MetadataRoute } from "next";
import { query } from "@/lib/db";

const base = "https://topasufarmer.apps.grok.bot";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/seeds", "/market", "/loans", "/assistant", "/login", "/signup"].map((path) => ({
    url: `${base}${path || "/"}`,
    changeFrequency: "daily" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  try {
    const seeds = await query<{ id: string }>("select id from seed_products order by crop");
    const listings = await query<{ id: string; seller_id: string }>(
      "select id, seller_id from market_listings where active = true",
    );
    const farms = [...new Set(listings.rows.map((row) => row.seller_id))];
    return [
      ...pages,
      ...seeds.rows.map((seed) => ({ url: `${base}/seeds/${seed.id}`, changeFrequency: "weekly" as const, priority: 0.6 })),
      ...listings.rows.map((listing) => ({ url: `${base}/market/${listing.id}`, changeFrequency: "weekly" as const, priority: 0.6 })),
      ...farms.map((id) => ({ url: `${base}/farms/${id}`, changeFrequency: "weekly" as const, priority: 0.5 })),
    ];
  } catch {
    return pages;
  }
}
