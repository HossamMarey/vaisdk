import path from "node:path";
import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "eslint/config";

const REPO_ROOT = fileURLToPath(new URL("../../..", import.meta.url));

/** The apps' own package names. */
const APP_PACKAGE = /^@sahm\/(web|mobile)(?=\/|$)/;

/**
 * The folders of an app, lowest layer first: `app/` → `modules/` → `common/`
 * (and the other shared folders) → `packages/*`. Imports only point downwards.
 */
const APP_LAYERS = new Map([
  ["common", 1],
  ["config", 1],
  ["i18n", 1],
  ["lib", 1],
  ["services", 1],
  ["modules", 2],
  ["app", 3],
]);

/** `apps/web/modules/…`, or `apps/mobile/src/modules/…`. */
const APP_PATH = /^apps\/(?<app>[^/]+)\/(?:src\/)?(?<inApp>.*)$/;

/** @param {string} filePath Relative to the repo root, with forward slashes. */
const locate = (filePath) => {
  const { app, inApp = "" } = APP_PATH.exec(filePath)?.groups ?? {};
  const [folder = "", name, ...internals] = inApp.split("/").filter(Boolean);
  const module = folder === "modules" && name ? `${app}/${name}` : undefined;

  return { app, folder, name, module, internals };
};

/**
 * Where an import points, worked out from its text alone, so a file that does
 * not exist yet is judged the same way. Packages other than the apps resolve
 * to nothing: any file may import them.
 *
 * @param {string} importer Relative to the repo root, with forward slashes.
 * @param {string} specifier
 */
const resolveSpecifier = (importer, specifier) => {
  if (specifier.startsWith(".")) {
    return path.posix.join(path.posix.dirname(importer), specifier);
  }
  if (specifier.startsWith("@/")) {
    // Outside an app the alias still means app code, just no app in particular.
    const app = locate(importer).app ?? "*";
    return path.posix.join("apps", app, specifier.slice(2));
  }
  if (APP_PACKAGE.test(specifier)) {
    return specifier.replace(APP_PACKAGE, "apps/$1");
  }
  return undefined;
};

/**
 * Calls `check` for every import in the file that points inside the repo.
 *
 * @param {import("eslint").Rule.RuleContext} context
 * @param {(importer: string, target: string, node: import("eslint").Rule.Node) => void} check
 *   Both paths are relative to the repo root.
 * @returns {import("eslint").Rule.RuleListener}
 */
const onEachImport = (context, check) => {
  const importer = path
    .relative(REPO_ROOT, context.filename)
    .replaceAll("\\", "/");

  /** @param {any} node An import, or a re-export; its `source` may be absent. */
  const visit = ({ source }) => {
    if (typeof source?.value !== "string") {
      return;
    }
    const target = resolveSpecifier(importer, source.value);

    if (target) {
      check(importer, target, source);
    }
  };

  return {
    ImportDeclaration: visit,
    ExportNamedDeclaration: visit,
    ExportAllDeclaration: visit,
    ImportExpression: visit,
    TSImportType: visit,
  };
};

/** The Public API is the Module folder itself, or its index file. */
const isPublicApi = (/** @type {string[]} */ internals) =>
  internals.length === 0 ||
  (internals.length === 1 && /^index(\.[jt]sx?)?$/.test(internals[0] ?? ""));

/** @type {import("eslint").Rule.RuleModule} */
const publicApi = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      internals:
        "Import the `{{name}}` Module through its Public API (`@/modules/{{name}}`), not its internals.",
    },
  },
  create: (context) =>
    onEachImport(context, (importer, target, node) => {
      const { module, name = "", internals } = locate(target);

      if (
        module &&
        module !== locate(importer).module &&
        !isPublicApi(internals)
      ) {
        context.report({ node, messageId: "internals", data: { name } });
      }
    }),
};

/**
 * The two layers of an import that points upwards, or nothing if it is allowed.
 *
 * @param {string} importer
 * @param {string} target
 */
const findReversedLayers = (importer, target) => {
  if (importer.startsWith("packages/")) {
    return target.startsWith("apps/")
      ? { from: "packages", to: "apps" }
      : undefined;
  }
  const from = locate(importer).folder;
  const to = locate(target).folder;
  // A file outside the layers (`next.config.ts`) may import anything.
  const isUpwards =
    (APP_LAYERS.get(from) ?? Infinity) < (APP_LAYERS.get(to) ?? 0);

  return isUpwards ? { from, to } : undefined;
};

/** @type {import("eslint").Rule.RuleModule} */
const dependencyDirection = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      reversed:
        "`{{from}}/` must not import from `{{to}}/`: dependencies point app/ → modules/ → common/ → packages/*.",
    },
  },
  create: (context) =>
    onEachImport(context, (importer, target, node) => {
      const layers = findReversedLayers(importer, target);

      if (layers) {
        context.report({ node, messageId: "reversed", data: layers });
      }
    }),
};

/** Module boundaries (plan.md section 3.2, ADR 0007). */
export default defineConfig({
  files: ["{apps,packages}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
  plugins: {
    modules: {
      rules: {
        "dependency-direction": dependencyDirection,
        "public-api": publicApi,
      },
    },
  },
  rules: {
    "modules/dependency-direction": "error",
    "modules/public-api": "error",
  },
});
