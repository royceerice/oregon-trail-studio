# Working together

**Since 2026-12-22 the owner no longer uses Codex.** What is said about it below is history. Claude has taken over its part. The rules still count for several sessions of Claude at once.

Use the original folder on main for running the Studio. Keep its untracked assets and profiles in place. The initial commit records the current working source, including known limitations in the progress notes.

## Before editing

1. Read CLAUDE_PROGRESS.md, FAMILY_PROGRESS.md and [FINDINGS.md](FINDINGS.md), which lists what is already verified, ruled out or still open. Check git status -sb, git worktree list and git remote -v. If origin is missing, keep commits local and flag that publishing is pending. Once connected, git fetch origin.
2. Use the matching sibling worktree listed below. Check its status before touching files. Keep unrelated edits. Never switch branches under another session.
   - oregon-trail-claude uses claude/native-trails for routes, maps, campaigns, stories and their editors.
   - oregon-trail-codex uses codex/relationships for family systems, dashboard and tests.
3. Start from develop. Merge origin/develop into your clean feature branch before integration. Coordinate changes to server.mjs, public/index.html, pack generation, quest registration and shared event files. Review the other branch's changes before resolving conflicts.

## Delivering changes

- Stage files by name and inspect git diff --cached. Check git status --ignored for new files outside the allowlist. Extend .gitignore selectively for new source. Keep binaries, credentials, game data, local settings and personal projects out of commits.
- Record changes, test evidence and unresolved issues in your own progress document. Commit and push your feature branch to the private origin. Open a pull request into develop. Use a separate review of develop into main after combined verification. Avoid force pushes.
- Update the original clean main checkout with git pull --ff-only origin main after merge. Existing launches keep using that checkout. No reclone needed.

- Every time you settle what something is or is not, add it to [FINDINGS.md](FINDINGS.md) with how it was tested, and commit and push it then. This is the owner's rule for every AI on the project. Write down dead ends too, so nobody repeats them.

## Tests

Run node --check on changed JavaScript. The proposed GitHub workflow is inactive and covers external scripts only. Use one disposable native lab session at a time. Coordinate lab access before starting. Verify absolute paths, cache inputs and the tested revision. A worktree lacks local lab files and some scripts point back to the original checkout. Keep live saves, the installed game and user profiles untouched during tests. Document which screens were rendered and which paths were simulated.
