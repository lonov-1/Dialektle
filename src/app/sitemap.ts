import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://dialektle.com";
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/how-to-play`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/imprint`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
