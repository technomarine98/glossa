import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
const manifest = JSON.parse(await readFile(resolve(root, "public/manifest.json"), "utf8"));
if (pkg.version !== manifest.version) throw new Error("Package and extension versions must match.");

await import("./build.mjs");
const directory = resolve(root, "releases");
await mkdir(directory, { recursive: true });
const name = `selection-translator-${pkg.version}`;
function archive(cwd, entries) {
  return execFileSync("zip", ["-q", "-X", "-r", "-", ...entries, "-x", "*.DS_Store"], { cwd, maxBuffer: 16 * 1024 * 1024 });
}

const extensionPath = resolve(directory, `${name}.zip`);
const sourcePath = resolve(directory, `${name}-source.zip`);
await writeFile(extensionPath, archive(resolve(root, "dist"), ["."]));
await writeFile(sourcePath, archive(root, [
  "src", "public", "scripts", "tests", "package.json", "package-lock.json", "tsconfig.json", "README.md", "CHANGELOG.md", "LICENSE",
]));
console.log(`Created ${extensionPath} (unsigned) and ${sourcePath} (source for Mozilla review).`);
