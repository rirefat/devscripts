---
title: 'Git Commands'
date: '2024-08-24'
parent: null
order: 16
author: Rafiul Refat
category: web development tools
section: 'Tools & Resources'
tags: ["git", "version control", "web development"]
---

## Essential Git Commands

Git is the most widely used distributed version control system for tracking code changes and collaborating with teams. Below is a practical reference of the commands you will use every day.

### 1. Configuration & Setup

```bash
# Set your global identity
git config --global user.name "Your Name"
git config --global user.email "you@example.com"

# Initialize a new local repository
git init

# Clone an existing remote repository
git clone https://github.com/username/repository.git
```

### 2. Staging & Committing

```bash
# Check working tree status
git status

# Stage a specific file or all changes
git add path/to/file
git add .

# Commit staged changes with a message
git commit -m "Add feature description"

# View unstaged or staged diffs
git diff
git diff --staged
```

### 3. Branching & Merging

```bash
# List local branches
git branch

# Create and switch to a new branch
git checkout -b feature/my-feature
# Or with modern Git syntax
git switch -c feature/my-feature

# Switch to an existing branch
git switch main

# Merge another branch into the current branch
git merge feature/my-feature

# Delete a merged local branch
git branch -d feature/my-feature
```

### 4. Working with Remotes

```bash
# Inspect configured remotes
git remote -v

# Fetch remote updates without merging
git fetch origin

# Pull latest changes from the remote branch
git pull origin main

# Push local commits and set upstream tracking
git push -u origin feature/my-feature
```

### 5. Inspecting History

```bash
# Compact commit log
git log --oneline --graph --decorate -n 15

# Show details of a specific commit
git show <commit-hash>
```

### 6. Stashing & Undoing Changes

```bash
# Temporarily save uncommitted changes
git stash
git stash pop

# Unstage a file while keeping working-tree edits
git restore --staged path/to/file

# Discard unstaged edits in a file
git restore path/to/file

# Safely undo a published commit by creating a new revert commit
git revert <commit-hash>
```
