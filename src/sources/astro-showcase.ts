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
      .map(({ title, url }) => ({ title, url: toCurrentUrl(url) })),
});

// astro.build still lists these sites under a domain that only redirects.
function toCurrentUrl(url: string) {
  return url.replace(
    /^https:\/\/(starlight-[\w-]+)\.trueberryless\.org\/?$/,
    "https://$1.netlify.app"
  );
}

interface ShowcaseSite {
  categories?: string[];
  title: string;
  url: string;
}
