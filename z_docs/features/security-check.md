# Security Check

A health check of your saved passwords.

**Files:** `src/app/dashboard/security/page.tsx`, `src/lib/security/audit.ts`
**Open from:** menu, then **Security**.

## Score

A score from 0 to 100 shown in a ring:

- 80 and above: green, "Your vault looks healthy"
- 50 to 79: amber, "A few things to clean up"
- Below 50: red, "Several issues need attention"

Score = 100 minus the percent of items that have at least one problem.

## Checks (all run in your browser)

| Check | Flags an item when |
| --- | --- |
| Weak passwords | Strength score is 1 or below (see [password-generator.md](./password-generator.md)) |
| Reused passwords | The same password is used by more than one item |
| Old passwords | Item was created 180 or more days ago |
| Insecure URL | URL starts with `http://` |
| Duplicate sites | Same site name (ignoring case) appears more than once |

Each check has a section. If none are found it shows a green "all good" row. Otherwise it lists the items.

## Breach check (optional)

A button: **Run breach check**. It is opt-in because it calls an outside service.

- Service: Have I Been Pwned "Pwned Passwords".
- It uses **k-anonymity**: the app makes a SHA-1 hash of the password and sends only the **first 5 characters**. The password and the full hash never leave the browser.
- The service returns matching hashes and the app compares the rest locally.
- Each different password is checked once (reused passwords share a result).
- Checks run one at a time to be gentle on the service. Progress shows as "Checking 3/10".
- Result: a list of breached items with "seen N times", or "None of your passwords were found in known breaches".
- Offline or failure shows an error with a retry button.
- Breached items also lower the score.

## Notes

- "Old" uses the created date because the app does not read the updated date.
- Strength is a simple estimate, not a full strength library.
- Results are not saved. They are computed each time you open the page.
