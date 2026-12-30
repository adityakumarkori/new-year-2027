import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MMXXVII — Happy New Year 2027",
    short_name: "MMXXVII",
    description:
      "A cinematic, scroll-driven 3D celebration. Unbox a cardboard parcel and reveal a golden 2027.",
    start_url: "/",
    display: "standalone",
    background_color: "#050505",
    theme_color: "#050505",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
