// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import tailwindcss from "@tailwindcss/vite";
import react from "@astrojs/react";

// https://astro.build/config
export default defineConfig({
  site: "https://gertalot.github.io",
  base: "/sliders",
  integrations: [
    starlight({
      title: "@gertalot/sliders",
      logo: {
        src: "./src/assets/sliders-logo.png",
      },
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/gertalot/sliders" }],
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 4,
      },
      sidebar: [
        {
          label: "Getting Started",
          items: [
            // Each item here is one entry in the navigation menu.
            { label: "Quickstart", slug: "quickstart" },
          ],
        },
        {
          label: "Reference",
          items: [{ autogenerate: { directory: "reference" } }],
        },
      ],
      customCss: ["./src/custom.css"],
      components: {},
    }),
    react(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
