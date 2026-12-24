/**
 * Guards three rules from the brief:
 *  1. Phone, email, addresses and rates are typed in one content file only.
 *  2. The brochure's old numbers and old domain appear nowhere on the site.
 *  3. Every picture in content/images.ts is listed in ASSETS.md.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => readFileSync(join(root, file), "utf8");

const files = ["app", "components", "content", "lib", "public"]
  .flatMap((dir) =>
    readdirSync(join(root, dir), { recursive: true, withFileTypes: true }),
  )
  .filter((entry) => entry.isFile() && /\.(tsx?|css|svg|json|txt|md)$/.test(entry.name))
  .map((entry) =>
    relative(root, join(entry.parentPath, entry.name)).replaceAll("\\", "/"),
  );

const onlyIn = [
  ["phone number", /90621\s?75055/, "content/site.ts"],
  ["email address", /himadribasu/i, "content/site.ts"],
  ["office address", /Madan Pal|700025/i, "content/site.ts"],
  ["studio address", /P 546|700053/i, "content/floor.ts"],
  ["studio rate", /\b(6,?000|10,?000)\b/, "content/floor.ts"],
];
const nowhere = [
  ["old phone number", /32948490|9007115656/],
  ["old domain", /hbdesignskolkata/i],
];

const problems = [];
for (const file of files) {
  const text = read(file);
  for (const [name, pattern, home] of onlyIn) {
    // Comments may show an example address, so look at code only.
    const code = text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
    if (file !== home && pattern.test(code)) {
      problems.push(`${file}: ${name} belongs in ${home} only`);
    }
  }
  for (const [name, pattern] of nowhere) {
    if (pattern.test(text)) problems.push(`${file}: contains the ${name}`);
  }
}

const assets = read("ASSETS.md");
for (const [, id] of read("content/images.ts").matchAll(/pending\("([^"]+)"/g)) {
  if (!assets.includes(`\`${id}\``)) {
    problems.push(`ASSETS.md: "${id}" is missing`);
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Content check passed (${files.length} files).`);
