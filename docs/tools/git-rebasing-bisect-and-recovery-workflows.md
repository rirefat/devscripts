---
title: 'Advanced Git Workflows: Interactive Rebase, Bisect, and Reflog Recovery'
date: '2026-12-17'
parent: null
order: 19
author: 'Rafiul Refat'
category: 'web development tools'
section: 'Tools & Resources'
tags: ['git', 'version-control', 'developer-tools', 'rebase', 'debugging', 'workflow']
---

Level up your daily Git workflow with interactive rebase for clean pull requests, automated git bisect for finding regressions in seconds, and git reflog to recover lost commits safely.

## Beyond `add`, `commit`, and `push`

Most developers know everyday Git commands, yet still freeze when a rebase goes wrong, a subtle bug sneaks into `main` two weeks ago, or someone accidentally runs `git reset --hard`. Four intermediate Git tools turn stressful history problems into routine 60-second operations.

## 1. Interactive Rebase (`git rebase -i`) for Clean Pull Requests

During active development, messy commits like `"wip"`, `"fix typo"`, and `"actually fix lint"` are totally fine locally. Before requesting code review, squash and organize your feature branch into clean, reviewable commits:

```bash
# Rebase your feature branch commits interactively onto the latest main
git fetch origin
git rebase -i origin/main
```

In your editor, choose an action for each commit:

| Action | Short | What It Does |
| --- | --- | --- |
| `pick` | `p` | Keep the commit as-is |
| `reword` | `r` | Keep changes, edit the commit message |
| `squash` | `s` | Combine with previous commit and merge messages |
| `fixup` | `f` | Combine with previous commit and discard this commit's message |
| `drop` | `d` | Remove the commit entirely |

### The Golden Rule of Rebasing

**Never rebase commits that teammates have already pulled onto a shared branch** (like `main`). When updating your *own* private feature branch after a rebase, always use `--force-with-lease` instead of `--force`:

```bash
# Fails safely if someone else pushed commits to this branch since your last fetch
git push --force-with-lease
```

## 2. Pinpointing Bugs in `O(log N)` with `git bisect`

When a bug wasn't there 200 commits ago and you have no idea which commit introduced it, manually checking commits takes hours. **`git bisect`** performs a binary search—finding the exact culprit commit in at most **8 steps** (`log2(200) ≈ 8`):

```bash
git bisect start
git bisect bad HEAD            # current commit is broken
git bisect good v1.4.0         # known working tag or commit hash

# Even better: let Git run your test script automatically at every step!
git bisect run npm test

# Always reset back to your original branch when finished
git bisect reset
```

When `git bisect run` finishes, Git prints the exact commit SHA, author, and diff that first broke your test.

## 3. Recovering "Lost" Commits with `git reflog`

Accidentally ran `git reset --hard HEAD~3` or botched a rebase? Almost nothing you committed in Git is truly gone for at least 30 days. **`git reflog`** records every single movement of `HEAD` on your local machine:

```bash
# View recent HEAD positions (even after hard resets or aborted rebases)
git reflog -n 15

# Example output:
# 9a4f2c1 HEAD@{0}: reset: moving to HEAD~3
# 4d81e0b HEAD@{1}: commit: feat: add webhook retry queue

# Recover cleanly onto a rescue branch or reset back
git checkout -b rescue-work 4d81e0b
```

## 4. Parallel Branches Without Stash Chaos (`git worktree`)

Need to urgently review a teammate's hotfix PR while your current working tree has half-finished edits and running servers? Instead of stashing everything and reinstalling dependencies, check out a second branch into a separate folder sharing the same `.git` repository:

```bash
# Create an isolated sibling working directory on branch hotfix/auth
git worktree add ../devscripts-hotfix hotfix/auth

# Remove it cleanly when done
git worktree remove ../devscripts-hotfix
```

## Quick Safety Habits

- Use `git restore --staged <file>` and `git switch <branch>` (clearer modern replacements for overloaded `git checkout`).
- Use `git commit --fixup <sha>` paired with `git rebase -i --autosquash` to fold PR review fixes straight into the exact commit they belong to.
- Before any scary history rewrite, create a disposable backup tag or branch (`git branch backup/my-feature`)—you can delete it once everything looks spotless.
