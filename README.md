# Oregon Trail Studio

Private development workspace for the Windows mod editor, native campaigns, stories and family events.

On the configured PC, run **launch.bat** from the original folder. Git tracks source in place. Use [the collaboration guide](docs/COLLABORATION.md) before editing.

## Development notes

- [Gameplan: make your own story](docs/GAMEPLAN.md), the goals and the order of work
- [Idea: a story walkthrough](docs/STORY_WALKTHROUGH.md), a guided way to make a story, its actions and its screens (not built)
- [Story scripts](docs/stories/README.md): every scene, choice, branch and ending of the ten planned stories, with dialogue
- [Studio and campaign handoff](CLAUDE_HANDOFF.md) and [campaign progress](CLAUDE_PROGRESS.md)
- [Families and relationships](FAMILY_PROGRESS.md) and [design](DESIGN_OUTLINE.md)
- [Original architecture and engine rules](README_HANDOFF.md)

A fresh checkout needs local setup. Game assets, extracted cache, repak and its dependencies, UE4SS, lab environments, personal profiles, saves and packaged builds stay local. Back up personal projects separately. Some lab scripts reference the original Windows paths. Review paths before running them in another checkout.

The optional GitHub Actions syntax workflow is in docs/syntax.yml. Activation requires workflow authorization. Run git ls-files -z '*.js' '*.mjs' '*.cjs' | xargs -0 -n1 node --check in Git Bash for local checks. Run native and offscreen tests separately on a configured Windows machine.

