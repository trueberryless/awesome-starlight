import { gitFiles } from "awesome-awesome";
import { parse } from "yaml";

export const astroShowcase = gitFiles({
  id: "astro-showcase",
  paths: ["/src/content/showcase/*.yml"],
  repository: "https://github.com/withastro/astro.build",
  trusted: true,
  parse: (files) =>
    [...files.values()]
      .map((text): ShowcaseSite => parse(text))
      .filter(({ categories }) => categories?.includes("starlight"))
      .map(({ title, url }) => ({ title, url })),
});

interface ShowcaseSite {
  categories?: string[];
  title: string;
  url: string;
}
