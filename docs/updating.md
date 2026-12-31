# Updating

Pull the kit clone, then in the project run:

```text
/rcrdk-update-agent-kit ../agent-kit
```

`.claude/agent-kit.json` in each project records the kit commit it came from. Claude compares that commit with the current one, so it can tell the kit's changes from yours. It shows the list and waits for your approval.

| File in the project | What happens |
| --- | --- |
| New in the kit | Added |
| Not edited | Updated, or removed if the kit removed it |
| Edited, and the kit did not change it | Kept |
| Edited, and the kit changed it too | Claude asks: keep, take, or merge |
| Deleted by you | Stays deleted |

Only committed kit content is copied. Commit or stash your own `.claude/` changes first, so Git can undo the update.

## What belongs to whom

| Path | Owner |
| --- | --- |
| `.claude/**/rcrdk*`, `.claude/agent-kit.json` | Kit |
| `.claude/settings.json` | Shared |
| `CLAUDE.md`, `.claude/rules/project.md`, everything else | Project |
