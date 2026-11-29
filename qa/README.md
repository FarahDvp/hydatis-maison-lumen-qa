# Mock API for the "Cart and promo codes" QA case study

Requires Node.js 18 or later. No installation needed.

```
node server.js
```

The API listens on http://localhost:3002 (use `PORT=4000 node server.js` to change the port). Data lives in memory.

| File | What it is |
|---|---|
| `SPEC.md` | the written specification: **your reference** |
| `server.js` | the system under test (a small Node.js server, no dependency) |
| `products.json` | the 8 products of the catalogue, loaded at start |
| `bug-report-template.md` | a template for your bug reports |

Useful to know:

- `POST /reset` restores the initial data: call it before each test, or restart the server.
- There is no authentication and no database. Ids are sequential (`c1`, `c2`, `o1`...).
- You may read `server.js`, but the specification, not the code, tells you what is right. A test that only repeats what the server currently answers proves nothing.
