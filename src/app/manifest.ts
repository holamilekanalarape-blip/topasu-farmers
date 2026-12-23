import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Topasu",
    short_name: "Topasu",
    description: "Farm loans, seeds, and produce from farmers in the USA.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4efe4",
    theme_color: "#1b4332",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
