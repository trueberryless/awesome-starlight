import {
  npmSearch,
  type HttpClient,
  type HttpResult,
  type Source,
  type SourceContext,
  type SourceItem,
  type SourceResult,
} from "awesome-awesome";
import { compare, prerelease } from "semver";

import { isIncompatible, type Release } from "../compatibility.ts";

const GITHUB_REPOSITORY_RE = /^https:\/\/github\.com\/[^/]+\/[^/#?]+/;
const REGISTRY_URL = "https://registry.npmjs.org";
const SEARCHES = [
  "keywords:starlight",
  "keywords:starlight-plugin",
  "keywords:starlight-theme",
  "starlight-",
];
const STARLIGHT = "@astrojs/starlight";

const searches = new WeakMap<HttpClient, Promise<Search>>();

/** Packages that work with the latest Starlight version, or don't declare which versions they work with. */
export const npmCompatible: Source = {
  id: "npm",
  discover: (context) => discover(context, false),
};

export const npmIncompatible: Source = {
  flags: ["incompatible"],
  id: "npm-incompatible",
  thresholds: { pushedDays: { enter: 730, exit: 730 } },
  discover: (context) => discover(context, true),
};

async function discover(
  context: SourceContext,
  isWanted: boolean,
): Promise<SourceResult> {
  // Both sources run in the same update.
  const search = searches.get(context.http) ?? findPackages(context);
  searches.set(context.http, search);
  const { degraded, packages, releases } = await search;

  const directories = groupDirectories(packages);

  return {
    ...(degraded !== undefined && { degraded }),
    items: packages
      .filter(({ manifest }) => {
        const range = manifest.peerDependencies?.[STARLIGHT];
        const isBroken =
          range !== undefined && isIncompatible(range, releases, context.now);
        return isBroken === isWanted;
      })
      .map((entry) => toItem(entry, directories)),
  };
}

async function findPackages(context: SourceContext): Promise<Search> {
  const { http } = context;
  const [starlight, ...results] = await Promise.all([
    readPackument(http, STARLIGHT),
    ...SEARCHES.map((query) => npmSearch({ query }).discover(context)),
  ]);
  if (starlight.kind !== "ok") {
    throw new Error(`no releases of Starlight, ${starlight.reason}`);
  }

  const candidates = new Map(
    results.flatMap(({ items }) =>
      items.map((item) => [item.title ?? "", item] as const),
    ),
  );
  const lookups = await Promise.all(
    [...candidates].map(([name, item]) => findPackage(http, name, item)),
  );
  const failures = [
    ...results.flatMap(({ degraded }) => degraded ?? []),
    ...lookups.flatMap((lookup) =>
      typeof lookup === "string" ? [lookup] : [],
    ),
  ];

  return {
    degraded: failures[0],
    packages: lookups.filter((lookup) => typeof lookup === "object"),
    releases: getReleases(starlight.packument),
  };
}

/** Returns nothing for packages that don't use Starlight, and the reason when npm doesn't answer. */
async function findPackage(
  http: HttpClient,
  name: string,
  item: SourceItem,
): Promise<Package | string | undefined> {
  const lookup = await readPackument(http, name);
  if (lookup.kind === "gone") return undefined;
  if (lookup.kind === "unknown") return `${name}: ${lookup.reason}`;

  const manifest = getLatest(lookup.packument);
  const { dependencies, peerDependencies } = manifest ?? {};
  const usesStarlight =
    dependencies?.[STARLIGHT] ?? peerDependencies?.[STARLIGHT];

  return manifest && usesStarlight ? { item, manifest } : undefined;
}

async function readPackument(
  http: HttpClient,
  name: string,
): Promise<
  { kind: "ok"; packument: Packument } | Exclude<HttpResult, { kind: "ok" }>
> {
  const result = await http.request(
    `${REGISTRY_URL}/${name.replace("/", "%2f")}`,
  );

  return result.kind === "ok"
    ? { kind: "ok", packument: JSON.parse(result.text) }
    : result;
}

function getLatest({
  "dist-tags": tags,
  versions,
}: Packument): Manifest | undefined {
  return versions?.[tags?.["latest"] ?? ""];
}

/** Stable releases up to the latest one. */
function getReleases({
  "dist-tags": tags,
  time = {},
  versions = {},
}: Packument): Release[] {
  const latest = tags?.["latest"] ?? "";

  return Object.keys(versions).flatMap((version) => {
    const date = time[version];
    const isCounted =
      prerelease(version) === null && compare(version, latest) <= 0;
    return isCounted && date ? [{ date, version }] : [];
  });
}

/** Finds the directories of all Starlight packages in each repository. */
function groupDirectories(packages: Package[]) {
  const directories = new Map<string, Set<string>>();

  for (const { item, manifest } of packages) {
    const repository = getRepository(item);
    const directory = getDirectory(manifest);
    if (!repository || !directory) continue;

    const known = directories.get(repository) ?? new Set();
    directories.set(repository, known.add(directory));
  }

  return directories;
}

function toItem(
  { item, manifest }: Package,
  directories: Map<string, Set<string>>,
): SourceItem {
  const { bin, deprecated, peerDependencies = {} } = manifest;
  const repository = getRepository(item);
  const directory = getDirectory(manifest);
  // Only needed to tell packages apart, because many packages declare an outdated directory.
  const isShared = (directories.get(repository ?? "")?.size ?? 0) > 1;
  const url =
    repository && directory && isShared
      ? `${repository}/tree/HEAD/${directory}`
      : repository;

  return {
    ...item,
    links: (item.links ?? []).filter(
      (link) => !GITHUB_REPOSITORY_RE.test(link),
    ),
    signals: {
      ...item.signals,
      bin: bin !== undefined,
      peerDependencies: Object.keys(peerDependencies),
    },
    status: deprecated
      ? { kind: "gone", reason: "deprecated on npm" }
      : { kind: "ok" },
    url,
  };
}

function getRepository({ links = [] }: SourceItem) {
  return links
    .flatMap((link) => GITHUB_REPOSITORY_RE.exec(link)?.[0] ?? [])
    .at(0);
}

function getDirectory({ repository }: Manifest) {
  return typeof repository === "object"
    ? repository.directory?.replace(/^[./]+|\/+$/g, "")
    : undefined;
}

interface Manifest {
  bin?: unknown;
  dependencies?: Record<string, string>;
  deprecated?: boolean | string;
  peerDependencies?: Record<string, string>;
  repository?: string | { directory?: string };
}

interface Package {
  item: SourceItem;
  manifest: Manifest;
}

interface Packument {
  "dist-tags"?: Record<string, string>;
  time?: Record<string, string>;
  versions?: Record<string, Manifest>;
}

interface Search {
  degraded: string | undefined;
  packages: Package[];
  releases: Release[];
}
