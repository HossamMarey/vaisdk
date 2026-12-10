import path from "node:path";
import { fileURLToPath } from "node:url";

import { ESLint, type Linter } from "eslint";
import ts from "typescript";

import config from "./index.js";

const REPO_ROOT = fileURLToPath(new URL("../../..", import.meta.url));

const COMPILER_OPTIONS: ts.CompilerOptions = {
  strict: true,
  noEmit: true,
  target: ts.ScriptTarget.ES2023,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  types: [],
};

/** Parsed lib files, shared between programs so each lint stays fast. */
const sourceFiles = new Map<string, ts.SourceFile | undefined>();

/** A TypeScript program in which `source` exists at `filePath`, on disk or not. */
const createInMemoryProgram = (
  filePath: string,
  source: string,
): ts.Program => {
  const target = path.resolve(REPO_ROOT, filePath);
  const isTarget = (fileName: string) => path.resolve(fileName) === target;
  const host = ts.createCompilerHost(COMPILER_OPTIONS, true);
  const { fileExists, readFile, getSourceFile } = host;

  host.fileExists = (fileName) => isTarget(fileName) || fileExists(fileName);
  host.readFile = (fileName) =>
    isTarget(fileName) ? source : readFile(fileName);
  host.getSourceFile = (fileName, languageVersion) => {
    if (isTarget(fileName)) {
      return ts.createSourceFile(fileName, source, languageVersion, true);
    }
    if (!sourceFiles.has(fileName)) {
      sourceFiles.set(fileName, getSourceFile(fileName, languageVersion));
    }
    return sourceFiles.get(fileName);
  };

  return ts.createProgram([target], COMPILER_OPTIONS, host);
};

/**
 * Lints `source` with the shared config as if it were the file at `filePath`
 * (relative to the repo root; the file need not exist).
 * Returns every finding as the developer sees it.
 */
export const lintMessages = async (
  filePath: string,
  source: string,
): Promise<Linter.LintMessage[]> => {
  const eslint = new ESLint({
    cwd: REPO_ROOT,
    overrideConfigFile: true,
    overrideConfig: [
      ...config,
      // Type-aware rules read types from disk; point them at the in-memory file.
      {
        files: ["**/*.{ts,tsx}"],
        languageOptions: {
          parserOptions: {
            projectService: false,
            programs: [createInMemoryProgram(filePath, source)],
          },
        },
      },
    ],
  });

  const [result] = await eslint.lintText(source, { filePath });

  return result?.messages ?? [];
};

/**
 * Like `lintMessages`, but returns only the id of every rule that fired,
 * or the message of a parse error.
 */
export const lintSource = async (
  filePath: string,
  source = "export {};\n",
): Promise<string[]> => {
  const messages = await lintMessages(filePath, source);

  return messages.map((message) => message.ruleId ?? message.message);
};
