import type { MetadataRoute } from "next";
import { clientEnv } from "@/lib/env/client";
import { PUBLIC_ROUTES } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_ROUTES.map((path) => ({
    url: new URL(path, clientEnv.NEXT_PUBLIC_APP_URL).toString(),
  }));
}
