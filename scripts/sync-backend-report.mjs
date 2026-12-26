import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "backend", "src", "report");

const files = [
  ["lib/lifestyle-questions.ts", "lifestyle-questions.js"],
  ["lib/report-content/types.ts", "types.js"],
  ["lib/report-content/copy.ts", "copy.js"],
  ["lib/report-content/food-1.ts", "food-1.js"],
  ["lib/report-content/food-2.ts", "food-2.js"],
  ["lib/report-content/lifestyle-1.ts", "lifestyle-1.js"],
  ["lib/report-content/lifestyle-2.ts", "lifestyle-2.js"],
  ["lib/report-content/index.ts", "index.js"],
  ["lib/recommendation-config.ts", "recommendation-config.js"],
  ["lib/lifestyle-report.ts", "lifestyle-report.js"],
  ["lib/report-builder.ts", "report-builder.js"],
  ["lib/report-text.ts", "report-text.js"],
];

/** Modules that live in their own folders in lib/ but are flattened in backend/src/report/. */
const flatSpecifiers = {
  "./report-content": "./index.js",
  "../lifestyle-questions": "./lifestyle-questions.js",
  "./lifestyle-questions": "./lifestyle-questions.js",
  "./recommendation-config": "./recommendation-config.js",
  "./lifestyle-report": "./lifestyle-report.js",
  "./report-builder": "./report-builder.js",
  "./report-text": "./report-text.js",
  "./types": "./types.js",
  "./copy": "./copy.js",
  "./food-1": "./food-1.js",
  "./food-2": "./food-2.js",
  "./lifestyle-1": "./lifestyle-1.js",
  "./lifestyle-2": "./lifestyle-2.js",
};

function rewriteSpecifiers(code) {
  return code.replace(
    /(\b(?:from|import)\s*["'])(\.{1,2}\/[^"']+)(["'])/g,
    (match, prefix, specifier, suffix) => {
      const mapped = flatSpecifiers[specifier] ?? `${specifier}.js`.replace(/^\.\//, "./");
      return `${prefix}${mapped}${suffix}`;
    },
  );
}

fs.mkdirSync(outDir, { recursive: true });

for (const [sourceRelative, outputName] of files) {
  const sourcePath = path.join(root, sourceRelative);
  const source = fs.readFileSync(sourcePath, "utf8");
  const result = ts.transpileModule(source, {
    fileName: sourcePath,
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      verbatimModuleSyntax: false,
      isolatedModules: true,
      removeComments: false,
    },
  });

  const banner = `// AUTO-GENERATED from ${sourceRelative} by scripts/sync-backend-report.mjs.\n// Do not edit by hand; run "node scripts/sync-backend-report.mjs" from the repo root.\n`;
  const output = `${banner}${rewriteSpecifiers(result.outputText)}`;
  fs.writeFileSync(path.join(outDir, outputName), output, "utf8");
}

console.log(`Synced ${files.length} report modules into ${path.relative(root, outDir)}`);
