# agent-kit

Shared Cursor / Claude agent rules for [rcrdk](https://github.com/rcrdk) projects.

## Layout

```
rules/
├── shared/           # Identical across all projects (21 rules)
├── utils/            # Overrides for rcrdk/utils
└── saas-template/    # Overrides + extras for rcrdk/saas-template
```

At link time, each project merges **`shared/` + its project folder** into `agents/rules/` (or symlinks both into `.cursor/rules`).

| Folder | Count | Examples |
| ------ | ----- | -------- |
| `shared/` | 21 | `typescript` patterns, tests, naming, `codebase-memory-first` |
| `utils/` | 8 | `project-structure`, `utility-functions`, `imports` |
| `saas-template/` | 11 | `documentation`, `security`, `file-size-limits`, feature-based `project-structure` |

## Consumption (planned)

Each app repo will vendor this repo as a submodule (path TBD, e.g. `.agents/agent-rules/` or `agents/rules-vendor/`) and extend `setup-agent-links.mjs` to merge:

1. `rules/shared/*.mdc`
2. `rules/<project>/*.mdc` (project overrides win on name collision)

## Adding a rule

- **All projects** → `rules/shared/<name>.mdc`
- **One project only** → `rules/<project>/<name>.mdc`
- **Override shared** → add same filename under `rules/<project>/` (override wins at link time)

Follow [rules/shared/cursor-rules.mdc](rules/shared/cursor-rules.mdc) for file format.

## Remote

```bash
git remote add origin <your-repo-url>
git push -u origin main
```
