---
title: 'A Practical Guide to Defending Forms Against Injection'
description: 'Parameterised queries, output encoding, and the input validation that is worth doing on its own merits.'
publishDate: 2025-08-07
tags: ['security', 'backend']
---

The advice is everywhere and rarely complete: "use parameterised queries and you
will be fine." It is true, and it is also true that parameterised queries
protect your *database* and not your *page*. Injection has more than one
destination.

## The three destinations

An injected value can end up in three places, and each needs a different
defence.

**Into a query.** The classic. Parameterised queries separate the query
structure from the data, so a quote in the input is just a quote.

```php
// Vulnerable — the value is concatenated into the statement.
$sql = "SELECT * FROM users WHERE email = '$email'";

// Safe — the driver sends the statement and the value separately.
$stmt = $db->prepare('SELECT * FROM users WHERE email = ?');
$stmt->execute([$email]);
```

**Into HTML.** A value stored in the database and later rendered into a page
is an injection point too, even though it was safe on the way in. The rule is
the same: encode on the way out, in the context you are outputting into.

**Into a script or a style.** Encoding for HTML does not make a value safe
inside a `<script>` block. The safest fix is structural — do not build inline
scripts by concatenating strings, and set values as data attributes rather
than interpolating them into script source.

## Validation is worth doing anyway

Parameterised queries stop the injection. They do not stop someone submitting
`"not an email"` into an email field, or a negative quantity into a stock
adjustment. That validation has real value on its own merits — it keeps the
data layer sane and turns a confusing database error into a clear message.

The distinction worth remembering: validation is about *what the value means*,
encoding is about *where the value ends up*.

## A useful habit

Escape at the point of output, not at the point of input. Escaping on input
means storing escaped text, and then the value is escaped a second time when
it is rendered, and the stored data no longer matches what the user typed.

If a framework gives you an escaping function, use it at every output site.
The habit to build is a reflex: *does this value land in markup, in an
attribute, in a script, or in a query?* Each answer implies a different
defence.

## What this actually buys

Nothing exotic. No clever filter, no blacklist of suspicious strings. The
combination that works:

1. Parameterised queries for every database access.
2. Context-appropriate encoding for every output.
3. Validation for data integrity, with clear errors when it fails.
4. The framework's escaping helpers used by default rather than by memory.

That is the whole list. It is unglamorous, which is exactly why it holds up.
