# Curriculum snippets

The code blocks of the curriculum pages, one project per SDK: `evolution/` and `mesh/`. A page imports its code from here, so what a reader sees is what CI type-checks. `src/<page>/` holds one file per code block, wrapped in `// #region NAME` and `// #endregion NAME` markers, the same pattern the onboarding uses.

The snippets are fragments. A page shows `client.getUtxos(...)` and leaves the client and the address to the reader. Each file declares those names above its region, so `npm test` type-checks the snippet against the pinned SDK version. Nothing here is run.

```bash
cd evolution   # or mesh
npm install
npm test
```
