---
name: plan-diagrams
description: Use when creating or editing a plan that contains diagrams while the project keeps diagram files in a diagrams folder (for example docs/diagrams). Keeps Mermaid source embedded in the plan and keeps any exported diagram files in sync so the plan stays self-contained.
---

# Skill: plan-diagrams

Plans are the source of truth for design decisions, and diagrams are part of that
design. When a project stores diagram files in a diagrams folder, the plan must
still contain the diagram source. A reader of the plan alone should never have to
open an external file to understand the design.

## When to use

Use this skill whenever any of these are true:

- You are creating, rewriting, or restructuring a plan file (for example under
  `.kilo/plans/`).
- The plan already contains `mermaid` (or other diagram) code blocks.
- The project has a diagrams folder such as `docs/diagrams/`, and a diagram in
  the plan is (or will be) exported there.

If none apply, do not invoke this skill.

## Core rules

1. **Keep diagram source inline in the plan.** Every diagram in the plan stays
   as a fenced `mermaid` code block with its full source. Do not replace it with
   only an image, a link, or a filename.
2. **Never drop diagrams during edits.** When rewriting or condensing a plan,
   preserve all existing diagram blocks unless the user explicitly asks to
   remove them. If a section is reorganized, move the diagram with its section.
3. **Sync the diagrams folder.** If a diagram is exported to the diagrams folder,
   the exported file and the inline block must match. Update both together; never
   let one drift.
4. **Reference the exported file.** When a diagram is also exported, add a short
   note or link next to the inline block, for example
   `Source: docs/diagrams/architecture.md`, so readers can find the file without
   losing the inline copy.
5. **One diagram, one identity.** Use the same base name for the inline block's
   heading and the exported file (for example `architecture` ->
   `docs/diagrams/architecture.md`).
6. **Export as previewable Markdown.** Store each exported diagram as a `.md`
   file that wraps the source in a `mermaid` fence, not raw `.mmd`, so IDEs and
   Markdown viewers can render it.

## Procedure

1. Locate the diagrams folder. Default to `docs/diagrams/`; if a different folder
   is already used by the project, follow it.
2. For each diagram in the plan:
   - Confirm the inline `mermaid` block exists and is valid.
   - Determine whether a matching file exists in the diagrams folder.
3. If the diagram is new or changed:
   - Write the exported file as Markdown (for example `<name>.md`) containing a
     fenced `mermaid` block with the exact inline source, so IDEs and
     GitHub/GitLab can preview it.
   - Keep the inline block as the canonical copy in the plan.
   - Add or update the `Source:` reference next to the block.
4. If only the exported file exists and the plan lacks the diagram, embed the
   file contents into the plan as a `mermaid` block before referencing it.
5. If the inline block exists but no exported file is wanted, leave the block in
   place; do not delete it.
6. After editing, re-read the plan and verify every diagram block is present,
   fenced as `mermaid`, and consistent with any exported file.

## Editing checklist

- [ ] All pre-existing diagram blocks still present.
- [ ] Each block is fenced as `mermaid` with complete, valid source.
- [ ] Exported files in the diagrams folder match the inline source.
- [ ] Each exported diagram has a nearby `Source:` reference.
- [ ] Headings, names, and file names use the same base name.
- [ ] No diagram was reduced to an image-only or link-only reference.

## Do not

- Do not delete a diagram just because it also exists as a file.
- Do not replace inline Mermaid with a screenshot or external URL only.
- Do not update the exported file without updating the plan, or the reverse.
- Do not invent diagram file names that disagree with the plan's section names.
