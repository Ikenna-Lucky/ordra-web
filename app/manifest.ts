import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ordra",
    short_name: "Ordra",
    description: "Connected ERP operations for stock, sales, purchasing, and finance.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fff6df",
    theme_color: "#06251b",
    icons: [
      { src: "/brand/ordra-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/ordra-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
