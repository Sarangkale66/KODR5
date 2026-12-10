# Setup CI & GitHub Rulesets (Beginner Guide)

This guide sets up:
1. **CI (Continuous Integration)** to check code on GitHub automatically.
2. **Two GitHub Rulesets** to lock `check` and `main` branches and disable the Merge button when checks fail.

---

## Part 1: Branch Flow

- Developers push code to a feature branch and open a PR to `check`.
- After `check` passes CI, you open a PR from `check` to `main`.
- Direct pushes and broken merges are blocked.

---

## Part 2: Setup CI Workflow

**What is CI?**
CI is an automated robot on GitHub that runs your checks (lint, format, build) whenever code is pushed or a Pull Request is opened.

### Step 1: Create `.github/workflows/ci.yml`

In your repo root, create `.github/workflows/ci.yml` and paste this:

```yaml
name: CI

on:
  push:
    branches:
      - check
      - main
  pull_request:
    branches:
      - check
      - main
  workflow_dispatch:

jobs:
  code-quality:
    name: Code Quality (Lint & Format)
    runs-on: ubuntu-latest

    defaults:
      run:
        working-directory: server

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Install pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 11.24.0

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: "pnpm"
          cache-dependency-path: server/pnpm-lock.yaml

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: 1. Run ESLint
        run: pnpm run lint

      - name: 2. Run Prettier Check
        run: pnpm run format:check

      - name: 3. Run Typescript Build
        run: pnpm run build
```

**Simple explanation of `ci.yml`:**
- `on: push / pull_request` → Runs CI when code is pushed or a PR is opened for `check` or `main`.
- `workflow_dispatch` → Lets you run CI manually from the GitHub Actions tab.
- `jobs: code-quality` → Defines one job named `Code Quality (Lint & Format)` running on Ubuntu Linux.
- `working-directory: server` → Runs all commands inside the `server/` folder.
- `actions/checkout@v4` → Downloads your repo code onto the GitHub runner.
- `pnpm/action-setup@v4` → Installs `pnpm` version `11.24.0`.
- `actions/setup-node@v4` → Installs Node.js `22` and caches `pnpm` packages.
- `pnpm install --frozen-lockfile` → Installs exact packages from `pnpm-lock.yaml`.
- `pnpm run lint` → Runs ESLint. Fails CI if there is an error.
- `pnpm run format:check` → Checks Prettier formatting. Fails CI if code is unformatted.
- `pnpm run build` → Compiles TypeScript (`tsc`). Fails CI if there are type errors.

---

### Step 2: Create `.github/workflows/check-main-pr.yml`

Create `.github/workflows/check-main-pr.yml` and paste this:

```yaml
name: Restrict PR to Main

on:
  pull_request:
    branches:
      - main

jobs:
  validate-source-branch:
    name: Allow Only 'check' Branch
    runs-on: ubuntu-latest

    steps:
      - name: Verify PR source branch is 'check'
        run: |
          echo "PR Target Branch (Base): ${{ github.base_ref }}"
          echo "PR Source Branch (Head): ${{ github.head_ref }}"

          if [ "${{ github.head_ref }}" != "check" ] && [ "${{ github.base_ref }}" = "main" ]; then
            echo "❌ ERROR: Pull requests into '${{ github.base_ref }}' are only accepted from the 'check' branch!"
            echo "Your PR originates from branch '${{ github.head_ref }}'."
            exit 1
          fi

          echo "✅ PR source branch verified: '${{ github.head_ref }}' -> '${{ github.base_ref }}'"
```

**What this does:**
It checks every PR targeting `main`. If the PR is not coming from the `check` branch, it fails.

---

### Step 3: Push Workflows to GitHub

Push both files to GitHub and open one test PR or run CI once.
GitHub needs to see a check run at least once before you can select it in Rulesets.

---

## Part 3: Ruleset 1 — Lock `check` Branch

This ruleset disables the Merge button on `check` if CI fails.

1. Go to your GitHub repo → **Settings** → **Rules** → **Rulesets**.
2. Click **New ruleset** → **New branch ruleset**.
3. **Ruleset Name**: `lock and disable the Merge button after check failed`
4. **Enforcement status**: Select **Active**.
5. **Bypass list**:
   - Leave empty if nobody should bypass checks.
   - *(Optional)* Add your admin username (`Sarangkale66` → **Always allow**) only if you want emergency bypass.
6. **Target branches**:
   - Click **Add target** → **Include by pattern** → type `check` → press Enter.
7. **Branch rules** (turn ON these checkboxes):
   - [x] **Restrict deletions** (stops anyone from deleting `check`)
   - [x] **Require a pull request before merging** (stops direct pushes to `check`)
   - [x] **Require status checks to pass**
     - Click **Add checks** → search and select **`Code Quality (Lint & Format)`**.
   - [x] **Block force pushes** (stops `git push --force`)
8. Click **Create** at the bottom.

---

## Part 4: Ruleset 2 — Lock `main` Branch

This ruleset keeps `main` 100% production-safe.

1. Go to **Settings** → **Rules** → **Rulesets** → **New ruleset** → **New branch ruleset**.
2. **Ruleset Name**: `lock-secure-for-main`
3. **Enforcement status**: Select **Active**.
4. **Bypass list**:
   - Leave empty for strict protection (or add `Sarangkale66` → **Always allow** only if needed).
5. **Target branches**:
   - Click **Add target** → **Include by pattern** → type `main` → press Enter.
6. **Branch rules** (turn ON these checkboxes):
   - [x] **Restrict deletions**
   - [x] **Require linear history** (keeps commit history clean, no messy merge commits)
   - [x] **Require a pull request before merging**
   - [x] **Require status checks to pass**
     - Click **Add checks** and add BOTH:
       1. **`Code Quality (Lint & Format)`**
       2. **`Allow Only 'check' Branch`**
   - [x] **Block force pushes**
7. Click **Create** at the bottom.

---

## Part 5: How to Test It

1. Create a new branch, add an unused variable (ESLint error), and open a PR to `check`.
2. CI will fail, and the **Merge pull request** button will be locked/disabled.
3. Fix the error, push again → CI passes → Merge button turns green.
4. Open a PR from `check` to `main` → both checks pass → ready to merge!
