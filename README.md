# [2000hours.org](https://2000hours.org)

A site on making an AI pause happen and making it work.

- `index.html`: the homepage
- `tree.html`: the goal tree, a map of the work that needs doing
- `goals.json`: the goals themselves
- `build.mjs`: writes the goals into the tree page and makes a page for each goal when the site is published

To suggest a change, [open an issue](https://github.com/oskarkraak/2000hours.org/issues/new) or edit `goals.json` and open a pull request. Never change or reuse a goal's `id`. To move a goal, change its `parent`.

To help keep the map up to date, just point your AI agent at [AGENTS.md](AGENTS.md). It tells the agent how to check goals for new developments and update them. Then open a pull request with the changes.

To run it locally: `python3 -m http.server`, then open http://localhost:8000/tree.html.
