import { parse as parseAstro } from "@astrojs/compiler";
import type { AttributeNode, Node as AstroNode } from "@astrojs/compiler/types";
import type { Source, SourceItem } from "awesome-awesome";
import type { Expression, Program } from "estree";
import type { Nodes, Root } from "mdast";
import type { MdxJsxAttribute, MdxJsxFlowElement } from "mdast-util-mdx-jsx";
import { toString } from "mdast-util-to-string";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";

const RESOURCES = "docs/src/content/docs/resources";
const SHOWCASE = "docs/src/components/showcase-sites.astro";
const SITE_URL = "https://starlight.astro.build";

const PAGES = ["community-content", "plugins", "themes"].map(
  (name) => `${RESOURCES}/${name}.mdx`,
);
/** Components that take their entries as an array, and the attribute it is in. */
const GRIDS = new Map([
  ["ThemeGrid", "themes"],
  ["YouTubeGrid", "videos"],
]);

const processor = unified()
  .use(remarkParse)
  .use(remarkFrontmatter)
  .use(remarkMdx);

export const starlightDocs: Source = {
  flags: ["docs"],
  id: "starlight-docs",
  trusted: true,
  async discover({ git }) {
    const files = await git.readFiles({
      paths: [...PAGES, SHOWCASE].map((path) => `/${path}`),
      repository: "https://github.com/withastro/starlight",
    });
    const missing = [...PAGES, SHOWCASE].filter((path) => !files.has(path));

    const items = await Promise.all(
      [...files].map(([path, text]) =>
        path === SHOWCASE ? parseShowcase(text) : parsePage(text),
      ),
    );

    return {
      ...(missing.length > 0 && { degraded: `no ${missing.join(", ")}` }),
      items: items.flat(),
    };
  },
};

/** Reads the cards of a page, with the closest heading as their section. */
function parsePage(mdx: string): SourceItem[] {
  const root: Root = processor.parse(mdx);
  let section = "";

  function visit(node: Nodes): SourceItem[] {
    if (node.type === "heading") {
      section = toString(node);
      return [];
    }
    if (node.type === "mdxJsxFlowElement") {
      const entries = getEntries(node);
      if (entries) return entries.map((entry) => toItem(entry, section));
    }

    return "children" in node ? node.children.flatMap(visit) : [];
  }

  return visit(root);
}

async function parseShowcase(astro: string): Promise<SourceItem[]> {
  const { ast } = await parseAstro(astro);

  function visit(node: AstroNode): SourceItem[] {
    if (node.type === "component" && node.name === "Card") {
      const entry = Object.fromEntries(
        node.attributes
          .filter(({ kind }: AttributeNode) => kind === "quoted")
          .map(({ name, value }: AttributeNode) => [name, value]),
      );
      return [toItem(entry, "Showcase")];
    }

    return "children" in node ? node.children.flatMap(visit) : [];
  }

  return visit(ast);
}

function getEntries({
  attributes,
  name,
}: MdxJsxFlowElement): unknown[] | undefined {
  const named = attributes.filter(
    (attribute): attribute is MdxJsxAttribute =>
      attribute.type === "mdxJsxAttribute",
  );
  if (name === "LinkCard") {
    return [
      Object.fromEntries(
        named.map((attribute) => [attribute.name, attribute.value]),
      ),
    ];
  }

  const grid = GRIDS.get(name ?? "");
  if (grid === undefined) return undefined;

  const value = named.find((attribute) => attribute.name === grid)?.value;
  const entries =
    typeof value === "object" ? evaluate(value?.data?.estree) : undefined;
  if (!Array.isArray(entries)) {
    throw new Error(`\`${name}\` has no literal \`${grid}\`.`);
  }

  return entries;
}

function toItem(entry: unknown, section: string): SourceItem {
  const { description, href, title } = entry as Record<string, unknown>;
  if (typeof href !== "string" || typeof title !== "string") {
    throw new Error(`An entry in \`${section}\` has no literal link or title.`);
  }

  return {
    description: typeof description === "string" ? description : undefined,
    section,
    title,
    url: new URL(href, SITE_URL).href,
  };
}

function evaluate(program: Program | null | undefined): unknown {
  const [statement] = program?.body ?? [];
  if (statement?.type !== "ExpressionStatement") {
    throw new Error("Expected an expression.");
  }

  return evaluateLiteral(statement.expression);
}

function evaluateLiteral(node: Expression): unknown {
  if (node.type === "Literal") return node.value;
  if (node.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked;
  }
  if (node.type === "ArrayExpression") {
    return node.elements.map((element) => {
      if (!element || element.type === "SpreadElement") {
        throw new Error("Only literal arrays are supported.");
      }
      return evaluateLiteral(element);
    });
  }
  if (node.type === "ObjectExpression") {
    return Object.fromEntries(
      node.properties.map((property) => {
        if (property.type !== "Property" || property.computed) {
          throw new Error("Only literal objects are supported.");
        }
        const { key, value } = property;
        const name =
          key.type === "Identifier"
            ? key.name
            : evaluateLiteral(key as Expression);
        return [name, evaluateLiteral(value as Expression)];
      }),
    );
  }

  throw new Error(`\`${node.type}\` isn't a literal.`);
}
