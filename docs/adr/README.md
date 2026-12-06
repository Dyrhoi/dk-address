# Architecture decision records

An architecture decision record (ADR) is a one-page note on a decision that shapes the repo: what we chose, why, and what it costs. `AGENTS.md`, `CONTRIBUTING.md` and the rest of `docs/` say how things are done. ADRs say why, so the reasons are still here when someone wants to change it.

## When to write one

Write an ADR when a decision is hard to reverse or likely to come up again. Any of these is a good sign:

- We picked between real alternatives, and the trade-off matters.
- It spans packages, or the packages and the docs site.
- It would surprise someone new to the repo.
- A rule in `AGENTS.md` or `CONTRIBUTING.md` exists because of it.

A decision reached in a conversation counts, whether it was with a person or an agent. Those are the ones that get lost: the PR shows the result, not the back-and-forth that led to it.

Don't write one for choices that are local, easy to reverse or obvious. A code comment or the PR description is enough for those.

## Writing one

1. Copy [`template.md`](template.md) to `NNNN-short-title.md` with the next free number (`0001`, `0002`, …). Title it with the decision itself, like a commit message: "Write the docs site in Danish", not "Docs language".
2. Fill in Context, Decision and Consequences, and keep it to a page. Leave out Alternatives considered if there was no real alternative.
3. Add it to [All decisions](#all-decisions).
4. If a rule follows from it, add the rule to `AGENTS.md` or `CONTRIBUTING.md` in a line and cite the ADR, like `(ADR-0003)`. The reasons stay in the ADR only.
5. Open a PR. Discussion happens there, and the ADR is accepted when it merges.

If two open PRs take the same number, the one that merges second renumbers.

## Status

An ADR is either:

- **Accepted**: it's how we work. An ADR is accepted once it's on `main`; one still under discussion lives in its PR.
- **Superseded by ADR-NNNN**: we've since decided otherwise. It stays in the folder, so the history of the decision stays readable.

## Changing an ADR

An ADR that isn't on `main` yet is a draft. If the decision changes before its PR merges, rewrite the draft so the branch still has one ADR. Don't add a second ADR that supersedes it: superseding is only for accepted ADRs. If the option you dropped is worth remembering, move it to Alternatives considered.

For an accepted ADR, first ask whether it recorded the decision badly, or recorded a decision we no longer hold.

- **It recorded it badly**: edit it in place. Fix facts, update stale details, or add an alternative that was weighed but never written down. If the edit touches Decision, say so in the PR description.
- **We've changed our minds**: write a new ADR that supersedes it. Set the old one's status to "Superseded by ADR-NNNN" and leave the rest of it as it was. The new one's Context says what changed.

## All decisions

| ADR                                              | Decision                                                                   | Area     |
| ------------------------------------------------ | -------------------------------------------------------------------------- | -------- |
| [0001](0001-english-docs-danish-blog.md)         | Write the docs in English, and keep a Danish blog for search               | Docs     |
| [0002](0002-one-page-per-component.md)           | Give a component one docs page, with a demo for each feature               | Docs     |
| [0003](0003-web-components-package.md)           | Ship the field as web components in `@dk-address/web`                      | Packages |
| [0004](0004-apply-address-id-when-it-changes.md) | Apply an address id only when it differs from the last one set or reported | Packages |
| [0005](0005-own-types-whatever-the-provider.md)  | Keep the public types our own, whatever the provider                       | Packages |
| [0006](0006-type-the-pick-by-kind.md)            | Type the pick by its search kind, and check what every type promises       | Packages |
| [0007](0007-deploy-docs-with-the-release.md)     | Deploy the docs to production only when `main` matches npm                 | Tooling  |
| [0008](0008-leave-out-address-washing.md)        | Leave KDS' address washing out of the packages                             | Packages |
