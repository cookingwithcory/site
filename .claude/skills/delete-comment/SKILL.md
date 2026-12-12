---
name: delete-comment
description: Audit every code comment in this repo, delete tautologies and stale notes, file GitHub issues for excuses, move decisions into ADRs, and lower the comment lint baseline. Use for /delete-comment, "clean up comments", or when `npm run lint:comments` fails.
---

# Delete comments

The comment lint (`scripts/lint-comments.mjs`, run by `npm run lint:comments` and `.github/workflows/lint.yml`) allows only these comments:

- `/** ... */` summaries of a function, component, type, prop or constant.
- One-line `// why: ...` notes for business logic the code cannot show.
- One-line pointers: `// see docs/adr/NNNN-name.md` or `// see #123`.
- Tool directives (`eslint-`, `@ts-`, `prettier-ignore`) and the header block at the top of shell, YAML and SQL files.

The same markers work with `#`, `--` and `/* */`. Every other comment counts against `.comment-baseline.json`. The lint fails when a file has more banned comments than its baseline, and also when it has fewer, so the baseline only goes down.

## Steps

1. Run `npm run lint:comments -- --stats --list`. Record the comment count and comment line count for the report.
2. Read every comment the list prints. Also read the allowed ones in the files you touch: a `why:` or `/** */` can still be stale or a tautology.
3. Sort each comment into one category and act:

| Category | Test | Action |
|---|---|---|
| Tautology | The next line of code says the same thing. | Delete it. |
| Stale | It names code, columns, tools or behavior that no longer exist. Check with grep, the schema, and `package.json`. | Delete it. |
| Excuse | It admits a hack, a copy, a shortcut, or a disabled check ("shortcut:", "for now", "same rule as X", "see X in Y" for duplicated code). | Delete it. File a GitHub issue with `gh issue create` naming the files, the limit, and a fix. Leave `// see #N` in its place. |
| Decision record | It explains a choice that spans files, or a workaround for an outside system (Instagram, Supabase, Vercel, GitHub Actions). | Add it to an ADR in `docs/adr/` (new file `NNNN-kebab-title.md` with Status, Context, Decision, Consequences, or a bullet in the matching ADR). Leave one `// see docs/adr/NNNN-....md` at the main code site. |
| Local why | It explains one line's business reason in one line. | Keep it as `// why: ...`. |
| Summary | It sits on a declaration and says what it does or returns. | Keep it as `/** ... */`. |

4. Before deleting a stale comment, check whether the code it describes is stale too. Report that code; do not change behavior in this pass.
5. Run `npm run lint:comments -- --update`, then `npm run lint:comments`, `npm test`, and `npx tsc --noEmit`.
6. Report: comments before and after, lines removed (`git diff --stat`), issues filed, ADRs added, and what is left in the baseline.

## Estimating lines shed

`--stats` prints the comment line count. Deleting every comment sheds about that many lines, minus trailing comments that share a line with code (the SQL column notes in `supabase/schema.sql`).
