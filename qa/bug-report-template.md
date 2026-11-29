# Bug report template

Use one block per bug (in one file `BUGS.md`, or one file per bug), plus a summary table at the top sorted from the most urgent to the least urgent.

| ID | Title | Severity | Priority |
|---|---|---|---|
| BUG-01 | ... | Critical / Major / Minor | 1 = fix first |

**Severity** is the impact if the bug reaches customers: *Critical* = money, stock or order data is wrong or can be abused; *Major* = a rule of the specification is broken but the damage is limited or easy to notice; *Minor* = small inconsistency, unclear message, no direct damage.
**Priority** is the order in which you would fix the bugs, and may differ from severity (say why in one line).

---

## BUG-01: short title (what is wrong, in one sentence)

- **Severity / Priority:** Major / 3, with one line of justification
- **Specification reference:** section and rule (for example "SPEC 4.2")
- **Steps to reproduce:** numbered, with the exact requests (curl commands or a collection), starting from `POST /reset`
- **Expected result:** what the specification says
- **Actual result:** status code and body received
- **Notes:** frequency (always / sometimes), possible cause, related bugs
