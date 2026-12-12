#!/usr/bin/env node
/**
 * Fails when a file has more banned comments than .comment-baseline.json allows, or fewer (run --update to lock in).
 * Allowed: /** doc *\/ summaries, one-line "why: ..." notes, one-line "see docs/... or #123" pointers,
 * tool directives, and the header block at the top of shell, YAML and SQL files.
 * Flags: --update rewrites the baseline, --stats prints comment line counts, --list prints every banned comment.
 */
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const BASELINE = ".comment-baseline.json";
const ALLOWED_TEXT = /^(why: .+|see (docs\/\S+|#\d+)\.?|eslint-.*|@ts-.*|prettier-ignore)$/;

function jsComments(text, file) {
  const kind = file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const found = new Map();
  function visit(node) {
    if (node.kind !== ts.SyntaxKind.JsxText) {
      const ranges = [...(ts.getLeadingCommentRanges(text, node.pos) ?? []), ...(ts.getTrailingCommentRanges(text, node.end) ?? [])];
      for (const range of ranges) {
        found.set(range.pos, text.slice(range.pos, range.end));
      }
    }
    node.getChildren(source).forEach(visit);
  }
  visit(source);
  return [...found].map(([pos, raw]) => ({ pos, raw, doc: raw.startsWith("/**") }));
}

function cssComments(text) {
  return [...text.matchAll(/\/\*[\s\S]*?\*\//g)].map((m) => ({ pos: m.index, raw: m[0], doc: false }));
}

function lineComments(text, marker) {
  const comments = [];
  let pos = 0;
  let header = true;
  for (const line of text.split("\n")) {
    const at = line.indexOf(marker);
    const fullLine = at >= 0 && line.slice(0, at).trim() === "";
    const trailing = marker === "--" && at > 0 && !fullLine;
    header = header && (fullLine || line.startsWith("#!"));
    if (fullLine || trailing) {
      comments.push({ pos: pos + at, raw: line.slice(at), doc: header });
    }
    pos += line.length + 1;
  }
  return comments.filter((c) => !c.raw.startsWith("#!"));
}

function commentsIn(file) {
  const text = readFileSync(file, "utf8");
  let comments = [];
  if (/\.(ts|tsx|mjs|js)$/.test(file)) comments = jsComments(text, file);
  else if (file.endsWith(".css")) comments = cssComments(text);
  else if (/\.(sh|ya?ml)$/.test(file)) comments = lineComments(text, "#");
  else if (file.endsWith(".sql")) comments = lineComments(text, "--");
  return comments.map((c) => {
    const body = c.raw.replace(/^(\/\/|\/\*+|\{?\/\*|#|--)\s*/, "").replace(/\s*\*\/\}?$/, "").trim();
    const oneLine = !c.raw.includes("\n");
    return {
      ...c,
      line: text.slice(0, c.pos).split("\n").length,
      lines: c.raw.split("\n").length,
      allowed: c.doc || (oneLine && ALLOWED_TEXT.test(body)),
    };
  });
}

const files = execSync("git ls-files", { encoding: "utf8" })
  .split("\n")
  .filter((f) => /\.(ts|tsx|mjs|js|css|sh|ya?ml|sql)$/.test(f) && !f.endsWith(".d.ts"));
const report = Object.fromEntries(files.map((f) => [f, commentsIn(f)]));
const counts = Object.fromEntries(
  Object.entries(report)
    .map(([f, cs]) => [f, cs.filter((c) => !c.allowed).length])
    .filter(([, n]) => n > 0),
);

if (process.argv.includes("--stats")) {
  const all = Object.values(report).flat();
  const sum = (cs) => cs.reduce((n, c) => n + c.lines, 0);
  console.log(`comments: ${all.length}, comment lines: ${sum(all)}`);
  console.log(`banned: ${all.filter((c) => !c.allowed).length}, lines: ${sum(all.filter((c) => !c.allowed))}`);
}
if (process.argv.includes("--list")) {
  for (const [f, cs] of Object.entries(report)) {
    cs.filter((c) => !c.allowed).forEach((c) => console.log(`${f}:${c.line}: ${c.raw.split("\n")[0]}`));
  }
}
if (process.argv.includes("--update")) {
  writeFileSync(BASELINE, JSON.stringify(counts, null, 2) + "\n");
  console.log(`${BASELINE} written: ${Object.values(counts).reduce((a, b) => a + b, 0)} banned comments allowed.`);
  process.exit(0);
}

const baseline = JSON.parse(readFileSync(BASELINE, "utf8"));
let failed = false;
for (const file of new Set([...Object.keys(counts), ...Object.keys(baseline)])) {
  const now = counts[file] ?? 0;
  const allowed = baseline[file] ?? 0;
  if (now > allowed) {
    failed = true;
    console.error(`${file}: ${now} banned comments, baseline allows ${allowed}.`);
    report[file].filter((c) => !c.allowed).forEach((c) => console.error(`  ${file}:${c.line}: ${c.raw.split("\n")[0]}`));
  } else if (now < allowed) {
    failed = true;
    console.error(`${file}: ${now} banned comments, baseline still allows ${allowed}. Run npm run lint:comments -- --update.`);
  }
}
if (failed) {
  console.error("Comment rules: .claude/skills/delete-comment/SKILL.md");
  process.exit(1);
}
