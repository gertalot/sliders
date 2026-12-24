import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const packageRoot = new URL("../packages/sliders/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("package.json", packageRoot), "utf8"));
const entry = manifest.exports["."];

test("every advertised module and declaration entry exists", () => {
  for (const condition of ["import", "require"]) {
    for (const kind of ["default", "types"]) {
      assert.ok(
        existsSync(new URL(entry[condition][kind], packageRoot)),
        `${condition}.${kind}: ${entry[condition][kind]}`,
      );
    }
  }
});

test("ESM and CommonJS consumers receive the same public hooks", async () => {
  const esm = await import(new URL(entry.import.default, packageRoot));
  const commonjs = createRequire(import.meta.url)(fileURLToPath(new URL(entry.require.default, packageRoot)));
  assert.deepEqual(Object.keys(esm).sort(), Object.keys(commonjs).sort());
  for (const hook of ["useDial", "useDragToAdjust", "useDragToMove", "useSlider", "useWheelToAdjust"]) {
    assert.equal(typeof esm[hook], "function", hook);
    assert.equal(typeof commonjs[hook], "function", hook);
  }
});

// Install the packed artifact rather than linking the workspace: this gives each
// consumer its own React version and catches missing published files/declarations.
for (const reactVersion of ["18.3.1", "19.3.1"]) {
  test(
    `packed library supports React ${reactVersion} runtime and module declarations`,
    { timeout: 180000 },
    async () => {
      const { execFileSync } = await import("node:child_process");
      const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
      const { tmpdir } = await import("node:os");
      const { join } = await import("node:path");
      const directory = mkdtempSync(join(tmpdir(), "sliders-consumer-"));
      const root = fileURLToPath(new URL("../", import.meta.url));
      try {
        const archive = join(directory, "sliders.tgz");
        execFileSync("yarn", ["workspace", "@gertalot/sliders", "pack", "--out", archive], {
          cwd: root,
          stdio: "pipe",
        });
        const major = reactVersion.split(".")[0];
        execFileSync(
          "npm",
          [
            "install",
            "--prefix",
            directory,
            "--ignore-scripts",
            "--no-package-lock",
            "--no-audit",
            "--no-fund",
            "--registry=https://registry.npmjs.org",
            archive,
            `react@${reactVersion}`,
            `react-dom@${reactVersion}`,
            `@types/react@${major}`,
            `@types/react-dom@${major}`,
          ],
          { stdio: "pipe", timeout: 90000 },
        );
        const consumer = `import { useRef } from 'react';
import { useDial, useDragToAdjust, useDragToMove, useSlider, useWheelToAdjust } from '@gertalot/sliders';
export function HooksConsumer() {
  const targetRef = useRef<HTMLDivElement>(null);
  useDial({ targetRef, dragAreaRef: targetRef });
  useDragToAdjust({ dragAreaRef: targetRef });
  useDragToMove({ targetRef, dragAreaRef: targetRef });
  useSlider({ targetRef, dragAreaRef: targetRef });
  useWheelToAdjust({ dragAreaRef: targetRef });
  return null;
}
`;
        writeFileSync(join(directory, "consumer.mts"), consumer);
        writeFileSync(join(directory, "consumer.cts"), consumer);
        writeFileSync(
          join(directory, "tsconfig.json"),
          JSON.stringify({
            compilerOptions: {
              strict: true,
              noEmit: true,
              module: "NodeNext",
              moduleResolution: "NodeNext",
              target: "ES2020",
              lib: ["ES2020", "DOM"],
              types: ["react"],
            },
            files: ["consumer.mts", "consumer.cts"],
          }),
        );
        for (const moduleResolution of ["Node16", "NodeNext"]) {
          execFileSync(
            process.execPath,
            [
              join(root, "node_modules/typescript/bin/tsc"),
              "--project",
              join(directory, "tsconfig.json"),
              "--module",
              moduleResolution,
              "--moduleResolution",
              moduleResolution,
            ],
            { stdio: "pipe", timeout: 30000 },
          );
        }
        writeFileSync(
          join(directory, "consumer.mjs"),
          `import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useWheelToAdjust } from '@gertalot/sliders';
import { createRequire } from 'node:module';
function Consumer() {
  const { wheelDelta } = useWheelToAdjust({ dragAreaRef: React.useRef(null) });
  return React.createElement('output', null, wheelDelta);
}
assert.equal(renderToStaticMarkup(React.createElement(Consumer)), '<output>0</output>');
assert.equal(typeof createRequire(import.meta.url)('@gertalot/sliders').useWheelToAdjust, 'function');
`,
        );
        execFileSync(process.execPath, [join(directory, "consumer.mjs")], { stdio: "pipe", timeout: 10000 });
      } catch (error) {
        throw new Error(error.stdout?.toString() || error.stderr?.toString() || error.message, { cause: error });
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    },
  );
}
