import type { AwesomeUserConfig } from "awesome-awesome";

type Rule = NonNullable<AwesomeUserConfig["rules"]>[number];

export const PLUGIN_SUBSECTIONS = [
  { id: "search", title: "Search" },
  { id: "i18n", title: "i18n" },
  { id: "navigation", title: "Navigation & sidebar" },
  { id: "content", title: "Content & components" },
  { id: "code", title: "Code" },
  { id: "media", title: "Diagrams & media" },
  { id: "seo", title: "SEO & feeds" },
  { id: "blog", title: "Blog & changelog" },
  { id: "api", title: "API & OpenAPI" },
  { id: "quality", title: "Quality & validation" },
  { id: "ai", title: "AI & llms.txt" },
  { id: "analytics", title: "Analytics" },
  { id: "deployment", title: "Deployment" },
  { id: "more", title: "More plugins" },
];

/** The first match wins, so narrow topics come before broad ones. */
const PLUGIN_TOPICS: { id: string; keywords: string[]; name: RegExp }[] = [
  {
    id: "ai",
    keywords: [
      "ai",
      "aeo",
      "ask-ai",
      "chatbot",
      "llm",
      "llms",
      "llms-txt",
      "llms.txt",
      "mcp",
      "skills",
    ],
    name: /\b(?:aeo|agent|agents|agentready|ai|chatbot|llms?|mcp|skills)\b/i,
  },
  {
    id: "api",
    keywords: [
      "api-reference",
      "dbt-docs",
      "openapi",
      "rustdoc",
      "swagger",
      "typedoc",
    ],
    name: /\b(?:class-browser|dbt|fsharp|openapi|polyglot|pydocs|rapidoc|rustdoc|scalar|typedoc)\b/i,
  },
  {
    id: "i18n",
    keywords: ["hreflang", "i18n", "l10n", "lunaria", "translation"],
    name: /\b(?:diglot|i18n|lunariajs|translations?)\b/i,
  },
  {
    id: "analytics",
    keywords: ["analytics", "gtm", "plausible"],
    name: /\b(?:analytics|gtm|plausible)\b/i,
  },
  {
    id: "blog",
    keywords: ["blog", "changelog", "changelogs"],
    name: /\b(?:blog|changelogs?)\b/i,
  },
  {
    id: "seo",
    keywords: ["json-ld", "og-image", "open-graph", "rss", "seo", "sitemap"],
    name: /\b(?:feed|og|rss|seo|sitemap)\b/i,
  },
  {
    id: "search",
    keywords: ["command-palette", "docsearch", "full-text search", "search"],
    name: /\b(?:docsearch|lantern|search|star-warp|telescope)\b/i,
  },
  {
    id: "quality",
    keywords: ["link-validation", "pr-review", "validation"],
    name: /\b(?:lint|review|validator)\b/i,
  },
  {
    id: "media",
    keywords: ["diagrams", "image", "media", "mermaid", "video"],
    name: /\b(?:archify|d2|diagrams?|images?|media|mermaid|plantuml|videos?)\b/i,
  },
  {
    id: "code",
    keywords: [
      "code-blocks",
      "codeblock",
      "expressive-code",
      "inline-code",
      "syntax-highlighting",
    ],
    name: /\b(?:code|codeblocks?|package-managers)\b/i,
  },
  {
    id: "navigation",
    keywords: [
      "mega-menu",
      "navigation",
      "scroll",
      "sidebar",
      "table-of-contents",
      "tags",
      "versions",
    ],
    name: /\b(?:base-path|menu|navigation|scroll|sidebar|site-graph|tags|topics|versions)\b/i,
  },
  {
    id: "deployment",
    keywords: ["cloudflare-workers", "deployment"],
    name: /\b(?:cloudflare|deploy)\b/i,
  },
  {
    id: "content",
    keywords: [
      "alerts",
      "annotations",
      "announcement",
      "badges",
      "comments",
      "component",
      "components",
      "directives",
      "file",
      "glossary",
      "keyboard",
      "markdown",
      "math",
      "obsidian",
      "quiz",
      "recipe",
    ],
    name: /\b(?:announcement|badges|components?|giscus|glossary|kbd|katex|markdoc|markdown|obsidian|quiz)\b/i,
  },
];

/** Sorts everything that matches the conditions into the subsections of the plugins. */
export function createPluginRules(conditions: Partial<Rule>): Rule[] {
  return [
    ...PLUGIN_TOPICS.flatMap(({ id, keywords, name }) => [
      { ...conditions, keywords, section: `plugins/${id}` },
      { ...conditions, name, section: `plugins/${id}` },
    ]),
    { ...conditions, section: "plugins/more" },
  ];
}
