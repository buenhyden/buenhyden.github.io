import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  const siteConfig = loadSiteConfig();
  return {
    name:
      typeof siteConfig.title === "string"
        ? siteConfig.title
        : siteConfig.title.default,
    short_name:
      typeof siteConfig.title === "string"
        ? siteConfig.title
        : siteConfig.title.default,
    description:
      (typeof siteConfig.description === "string"
        ? siteConfig.description
        : siteConfig.description?.default) ?? "A technical blog",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#000000",
    icons: [
      {
        src:
          siteConfig.params.assets?.favicon16x16 ||
          "/favicons/favicon-16x16.png",
        sizes: "16x16",
        type: "image/png",
      },
      {
        src:
          siteConfig.params.assets?.favicon32x32 ||
          "/favicons/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/favicons/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/favicons/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable", // helps with PWA integrations on varying android devices
      },
    ],
  };
}
