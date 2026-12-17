import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const SITE_URL = "https://gfilter.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/` },
    { url: `${SITE_URL}/help` },
    { url: `${SITE_URL}/privacy` },
  ];
}
