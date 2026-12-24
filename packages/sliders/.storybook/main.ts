import type { StorybookConfig } from "@storybook/react-vite";
import { withoutVitePlugins } from "@storybook/builder-vite";

const config: StorybookConfig = {
  stories: ["../src/**/__docs__/*.stories.tsx", "../src/**/__docs__/*.mdx"],
  addons: [
    "@storybook/addon-links",
    "@storybook/addon-docs",
    "@chromatic-com/storybook"
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {}
  },
  viteFinal: async (config) => {
    return {
      ...config,
      // Declarations belong to the library build, not the Storybook preview.
      plugins: await withoutVitePlugins(config.plugins, ["unplugin-dts"]),
      build: {
        ...config.build,
        sourcemap: true
      }
    };
  }
};

export default config;
