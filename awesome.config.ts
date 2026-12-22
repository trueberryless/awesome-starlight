import { defineConfig } from "awesome-awesome";

import { createPluginRules, PLUGIN_SUBSECTIONS } from "./src/sections.ts";
import { astroShowcase } from "./src/sources/astro-showcase.ts";
import { npmCompatible, npmIncompatible } from "./src/sources/npm.ts";
import { starlightDocs } from "./src/sources/starlight-docs.ts";

const docs = starlightDocs.id;

export default defineConfig({
  markers: { docs: "📘", incompatible: "⚠️" },
  name: "Awesome Starlight",
  repository: "https://github.com/trueberryless/awesome-starlight",
  rules: [
    { section: "official", source: docs, sourceSection: "Official plugins" },
    {
      section: "tools",
      source: docs,
      sourceSection: "Community tools and integrations",
    },
    { section: "themes", source: docs, sourceSection: "Community Themes" },
    ...createPluginRules({ source: docs, sourceSection: "Community plugins" }),
    { section: "recipes", source: docs, sourceSection: "Recipes and Guides" },
    {
      section: "articles",
      source: docs,
      sourceSection: "Articles and Reviews",
    },
    {
      section: "videos",
      source: docs,
      sourceSection: ["Official Videos", "Community Videos and Streams"],
    },
    { section: "showcase", source: docs, sourceSection: "Showcase" },
    { section: "showcase", source: astroShowcase.id },
    { keywords: "starlight-theme", section: "themes" },
    { name: /starlight-theme/, section: "themes" },
    ...createPluginRules({ peerDependencies: "@astrojs/starlight" }),
    { bin: true, section: "tools" },
  ],
  sections: [
    { id: "official", title: "Official plugins" },
    { id: "plugins", subsections: PLUGIN_SUBSECTIONS, title: "Plugins" },
    { id: "themes", title: "Themes" },
    { id: "tools", title: "Tools & integrations" },
    { id: "showcase", title: "Showcase" },
    {
      id: "recipes",
      subsections: [
        { id: "official-docs", title: "Official documentation" },
        { id: "community", title: "Community channels" },
      ],
      title: "Recipes & guides",
    },
    { id: "articles", title: "Articles & reviews" },
    { id: "videos", title: "Videos" },
  ],
  sortPrefixes: ["@scope/", "starlight-"],
  sources: [starlightDocs, astroShowcase, npmCompatible, npmIncompatible],
});
