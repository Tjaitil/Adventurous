---
name: create-ticket
description: Create a Trello card on the Adventurous board through the Trello MCP. Use whenever the user asks to create, add, file or log a ticket, Trello ticket or card, including "make a ticket for this", "put this in the backlog" or "we should track this", even if Trello isn't named. Clarifies vague requests and offers to split large ones into subtasks.
---

# Create ticket

Board: **Adventurous** (https://trello.com/b/32GrJC0Z/adventurous). List: **Ready for work**, unless the user asks for Backlog or another status (status = list on the board). This includes `Epic` parents and subtasks. Updating an existing card doesn't move it unless asked. Look up list and label IDs by name each time.

## Required

Never create or update a card without all four:

- **Title**: short, says what changes. Optional prefix as on the board: `[Bug]`, `[Map]`.
- **Description**: what and why.
- **Definition of done**: observable outcomes, at the end of the description.
- **Tag**: at least one label describing the kind of work.

Use what the user and conversation already give. Draft the title and description yourself; don't ask the user to write them. Don't invent requirements or done criteria.

## 0. Check for duplicates

Before asking or creating anything, search open cards on the board (`trelloSearch` `search_cards`) for the main terms. If one covers the same or overlapping work, link it and ask what to do:

- **Same work**: update that card (`update`, `attach_label`) instead of creating one. Keep what's already in its description.
- **Part of a larger request**: use it as the `Epic` parent, or as one of the subtasks.
- **Different after all**: create the new card.

Nothing similar: continue without mentioning the search.

## 1. Clarify

Ask if the request is vague (two developers could build different things) or has no definition of done (no observable way to tell it's finished). Ask only what's missing, in one round that also covers duplicates, the split and the tag, with a suggested answer where you can:

> What counts as done? Suggestion: arrow keys pan the map while it has focus.

If the ticket is already clear, don't ask.

A definition of done is mandatory, also when updating an existing card. A `DOD:` heading with nothing under it counts as missing. If the user doesn't know it or wants to skip it, suggest one and ask them to confirm or edit it. Don't create the card until they do, and never use the `DOD missing` label.

## 2. Tag

List the board's labels and pick by name. If none clearly fits, or two do, ask. Skip unnamed labels unless the user picks one by color.

`Epic` and `Subtask` describe structure, not kind of work: they don't count as the tag.

## 3. Size

Every card that leads to code must fit the Git Workflow section of `AGENTS.md`. Read it before sizing. In particular, one card is one PR:

- one concern and one commit type (`feat`, `fix`, `refactor`...)
- includes its own tests; never a separate "write tests" card
- passes checks on top of the cards before it

If the request breaks this, it must be split. Propose the subtasks (one line each, with commit type, in dependency order, saying which depend on which) and ask the user to approve or adjust. Don't create it as one card.

A large ticket that still fits one PR, but has parts that could ship separately: propose a split and ask. A single card is fine if the user says no.

Cards that produce no code, such as ideas or design decisions, are exempt.

## 4. Create

If the conversation has a plan the user accepted (e.g. from `/plan`), save it on the card so it can be implemented later without re-planning. Draft the title, description and definition of done from it. Keep its files, steps and tests, since whoever picks up the card won't have this conversation. Don't write a plan yourself if there is none, and asking for a ticket is not a request to implement.

Description format (`Plan` only if there is one):

```
<what and why>

DOD:
- <observable outcome>

Plan:
<accepted plan>
```

When split, each subtask gets its own part of the plan. A description holds 16,384 characters; condense a longer plan rather than cutting it off.

`trelloWriteCard` `create`, then `attach_label` for each label.

When unrelated parts were split (different concerns that don't serve one goal), create standalone cards: no `Epic` parent, `Subtask` label or checklist.

When one piece of work was split:

1. Create the parent with its tag plus `Epic`.
2. Create each subtask with its tag plus `Subtask`. First line of description: `Subtask of <parent url>`. Each needs its own definition of done.
3. On the parent, add a checklist `Subtasks` (`trelloWriteChecklist`), one item per subtask URL, in dependency order. If a subtask depends on another, say so in its description: `Depends on <url>`.

Reply with the card links and labels. If a step fails, say which cards exist, and don't create them again.
