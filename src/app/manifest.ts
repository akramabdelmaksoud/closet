import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RR Closet — Your Personal AI Luxury Stylist",
    short_name: "RR Closet",
    description: "Luxury digital wardrobe with an AI stylist.",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FBFAF7",
    theme_color: "#0A7C61",
    categories: ["lifestyle", "shopping", "productivity"],
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/512?maskable=1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "AI Stylist", url: "/stylist", description: "Ask your stylist" },
      { name: "Wardrobe", url: "/wardrobe", description: "Browse your pieces" },
      { name: "Planner", url: "/planner", description: "Plan your looks" },
    ],
  };
}
