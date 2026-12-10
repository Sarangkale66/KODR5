# Setup Husky (Beginner Guide)

Husky runs checks automatically every time you run `git commit`.
If any check fails, the commit is blocked.

> **Note:** In this project, `.git` is in the root folder, and `package.json` is inside `server/`.

---

## Step 1: Go to the `server` folder

```bash
cd server
```

---

## Step 2: Install Husky

```bash
pnpm add -D husky
```

---

## Step 3: Add `prepare` Script in `server/package.json`

Add this line inside `"scripts"` in `server/package.json`:

```json
"prepare": "cd .. && node server/node_modules/husky/bin.js"
```

Why? Because `.git` is one folder above `server/`, so `cd ..` moves to the root folder first.

Now run:

```bash
pnpm run prepare
```

This creates a `.husky/` folder in the root directory.

---

## Step 4: Configure the `pre-commit` Hook

Open `.husky/pre-commit` in the root folder and replace its content with this single line:

```bash
cd server && pnpm run lint && pnpm run format && pnpm run build && git add .
```

**What this does before every commit:**
1. `cd server` → Moves into the `server` folder.
2. `pnpm run lint` → Runs ESLint. Stops commit if there is an error.
3. `pnpm run format` → Formats code with Prettier.
4. `pnpm run build` → Runs `tsc` to check TypeScript errors.
5. `git add .` → Stages any formatted files into the commit.

---

## Step 5: Test Husky

Make a small change in `server/src/`, then run from the root folder:

```bash
git add .
git commit -m "test husky"
```

You will see ESLint, Prettier, and TypeScript build run automatically before the commit completes.
