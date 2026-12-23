import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/account", "/admin", "/cart", "/checkout", "/orders", "/sell", "/market/checkout", "/market/orders"],
    },
    sitemap: "https://topasufarmer.apps.grok.bot/sitemap.xml",
  };
}
