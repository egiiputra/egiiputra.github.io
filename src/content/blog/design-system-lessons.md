---
title: 'What I Learned Rebuilding a Design System From Scratch'
description: 'Tokens, components, and the documentation habit that made the library usable by other teams.'
publishDate: 2025-09-15
tags: ['frontend', 'design-systems']
---

The first version of our component library was three components: a button, an
input, and a card. We built it because two products were duplicating each
other's markup. The second version had thirty. The difference was not ambition
— it was that we had learned how the library was actually used.

## Tokens came before components

We started with components and added tokens later, which meant every token
arrived as a patch on top of hardcoded values. Rewriting colour references
across thirty components was a genuinely unpleasant afternoon.

The second time we did it in the opposite order: spacing, type, colour, and
radius were defined first, as named values. Components were then only allowed
to reference tokens, never raw values.

```css
:root {
  --space-unit: 0.25rem;
  --radius-card: 0.75rem;
  --text-muted: #64748b;
}
```

The payoff showed up later, when theming arrived. Because nothing referenced a
raw hex value, a dark theme was a second set of token definitions and nothing
else.

## The documentation was the actual product

A library nobody can use does not get used. The thing that changed adoption was
a catalogue page per component showing every state: default, hover, focus,
disabled, loading, and error.

The states are what people actually need. A button is not a button until you
know what it looks like while it is disabled and what it looks like while it is
submitting.

We also documented the *do nots* — where a component should not be used, and
what to reach for instead. That section prevented more misuse than any amount
of API reference ever could.

## Accessibility was not an extra

The components were built keyboard-navigable and labelled from the start,
because retrofitting it later meant touching every usage site. Dropdown menus
that respond to arrow keys, dialogs that trap focus and return it on close,
and focus rings that were visible in both themes.

One recurring decision: focus styling came from the browser's default outline
with a colour override, rather than a custom ring. Custom rings get removed
by well-meaning resets more often than anyone expects.

## What I would do differently

**Ship fewer components for longer.** We had thirty components, and a
significant number had exactly one consumer. A component used once is usually
just markup that happens to be shared.

**Test the interaction, not the render.** Snapshot tests confirm a button looks
right. They do not confirm that pressing Enter submits the form. Testing
behaviour caught the bugs that mattered.

**Ask what people gave up.** Every request to add a variant was usually a
sign that a component was missing a property. Adding the property was often
better than adding the variant.

The library ended up being boring in the best way: a stable set of parts that
teams could assemble without thinking about it. That was the entire goal.
