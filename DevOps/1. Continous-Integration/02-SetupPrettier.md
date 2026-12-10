# Setup Prettier (Beginner Guide)

Prettier formats your code automatically (spaces, quotes, semicolons).

---

## Step 1: Go to the `server` folder

```bash
cd server
```

---

## Step 2: Install Prettier

```bash
pnpm add -D prettier
```

---

## Step 3: Create `.prettierrc`

Create a file named `.prettierrc` inside the `server` folder and paste this:

```json
{
  "semi": true,
  "singleQuote": false,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 80
}
```

**What these options mean:**
- `"semi": true` → Adds `;` at the end of lines.
- `"singleQuote": false` → Uses double quotes `""` instead of single quotes `''`.
- `"tabWidth": 2` → Uses 2 spaces for indentation.
- `"trailingComma": "es5"` → Adds a trailing comma where valid in JS/TS.
- `"printWidth": 80` → Wraps lines longer than 80 characters.

---

## Step 4: Create `.prettierignore`

Create a file named `.prettierignore` inside the `server` folder and paste this:

```text
node_modules
dist
.pnpm-store
pnpm-lock.yaml
```

This tells Prettier to skip generated or dependency folders.

---

## Step 5: Add Scripts in `server/package.json`

Add these two lines inside `"scripts"` in `server/package.json`:

```json
"format": "prettier --write .",
"format:check": "prettier --check ."
```

- `format` → Fixes formatting in all files.
- `format:check` → Checks formatting without changing files (used in CI).

---

## Step 6: Test Prettier

Run these commands inside `server`:

```bash
pnpm run format:check
```

To auto-format your code:

```bash
pnpm run format
```
