---
name: implement
description: Pick up a Trello card from "Ready for work" on the Adventurous board and build it through to a pull request. Use when the user asks to implement, work on, pick up, start or grab a ticket or card, including "implement the top one", "implement 55" or "what's next on the board, do it", or gives a Trello card URL to build. Not for implementation requests that don't refer to a Trello card.
---

# Implement

Board: **Adventurous** (https://trello.com/b/32GrJC0Z/adventurous). Look up list and label IDs by name each time.

## 1. Pick the card

The user can point to a card by:

- **URL or title**
- **Number** ("implement 55", "#55"): the card's number on the board, which is the one in its URL (`/c/<id>/55-...`). It is not its position in a list. Find it with `trelloReadCard` `list_by_board`.
- **Position** ("the top one", "the next one"): first card in **Ready for work**, in board order. Take it without asking.

If **Ready for work** is empty, say so and ask which card. Never pick from Backlog or another list on your own.

If the card isn't in **Ready for work**, say where it is and ask before continuing. If the user points to no card, list the cards in Ready for work in board order, each with its number, and let them pick.

An `Epic` means all its unfinished subtasks, built as one `gh stack` (see the `gh-stack` skill): one layer per subtask. Order by real dependencies first, then by the parent's subtask checklist (usually `Subtasks`, but take whichever checklist links the subtask cards). Show the layer list and get approval first. Subtasks that don't depend on each other get separate branches, not stack layers.

## 2. Read it

Get the card with its description, checklists and comments, plus any linked parent card.

- `DOD:` is the finish line. An empty `DOD:` heading counts as missing.
- `Plan:`, if present, is the approach. Follow it without asking for approval.
- No plan: build from the description and definition of done. Don't stop to present one.

A card must fit one PR under the Git Workflow section of `AGENTS.md`. If it doesn't, propose a split before moving it.

A card that `Depends on` an unmerged PR stacks on that PR's branch. If the dependency has no branch yet, say so and ask.

Ask before starting only if there is no definition of done, or the card leaves a decision open that changes what gets built. Also ask if the code has changed so much that the plan no longer works. Put all questions in one round, including the split or layer list and, for an `Epic`, each subtask's missing definition of done.

## 3. Start

Move the card to **In progress**. Then follow the project's git workflow in `AGENTS.md`: a new worktree and a `<type>/<kebab-desc>` branch from the up-to-date default branch.

If the work needs stacked PRs, `AGENTS.md` requires approval of the layer list first. That still applies.

For a stack, steps 3 to 6 apply per layer: move each subtask to **In progress** when its layer starts, and give it its own tests, checks, review, PR and card comment.

## 4. Build

Follow `AGENTS.md`, including its checks before finalizing. Verify each line of the definition of done and note how. Stay within the card; mention unrelated problems to the user instead of fixing them.

## 5. Review

Run the `code-review` skill on the branch's changes. Fix the findings that are real, then rerun the affected checks. Tell the user about any you left unfixed and why.

## 6. Deliver

Commit, push and open a PR using `.github/PULL_REQUEST_TEMPLATE.md`, with the card URL in the body. Never merge.

Comment the PR link on the card. The card stays in **In progress**; never move it to **Done** or mark it complete.

Report the PR link, how each definition-of-done line was verified, and anything not verified. Don't report a line as met if it wasn't checked.

## If stuck

If you can't finish (missing decision the user can't give now, missing access, a dependency on other work), move the card to **Blocked** and comment the reason and what would unblock it. Leave the branch as it is and tell the user. A failing test or a hard bug is work to do, not a reason to block.
