# Password Generator

Makes **memorable** passwords from words, not random letters.

**Files:** `src/app/generator/page.tsx`, `src/lib/crypto/password-generator.ts`
**Route:** `/generator` (public, no login needed)

## Example

`Falcon-Amber-47!`

## Options

| Option | Choices | Default |
| --- | --- | --- |
| Prefix | up to 16 characters (letters, numbers, `-`, `_`) | empty |
| Word count | 1 to 3 | 2 |
| Separator | `-`, `_`, `.`, or none | `-` |
| Include number | 2 or 3 random digits | on |
| Include symbol | one of `! @ # $ % ^ & *` | on |
| Capitalize words | first letter upper case | on |
| Leetspeak prefix | swaps letters in the prefix (`a`→`@`, `s`→`$`, `o`→`0`, `i`→`1`, `e`→`3`) | off |

The password regenerates whenever an option changes. There are **Regenerate** and **Copy** buttons (Copy shows a check for 1.5 seconds).

## Randomness

Uses `crypto.getRandomValues`, which is secure. Words come from a small built-in word list of about 60 words.

## Strength meter

`estimateStrength()` guesses strength from length and the types of characters used.

| Estimated bits | Score | Label |
| --- | --- | --- |
| Under 40 | 1 | Weak |
| 40 to 59 | 2 | Fair |
| 60 to 79 | 3 | Strong |
| 80 and up | 4 | Very strong |

It is a simple estimate. It is also used by the [security check](./security-check.md).

## Notes

- Because the word list is small, word-based passwords have less real strength than the meter suggests. A longer password (3 words, number and symbol) is better.
- The list has a few repeated words (for example `ember`, `willow`).
- The prefix is cleaned so strange characters cannot end up in a stored field.
- The generator page is not connected to the item form. Users copy the password and paste it.
