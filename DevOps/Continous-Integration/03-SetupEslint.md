# Setup ESLint (Beginner Guide)

ESLint checks your code for bugs and bad coding practices before you run it.

---

## Step 1: Go to the `server` folder

```bash
cd server
```

---

## Step 2: Install ESLint Packages

Run this command to install ESLint, TypeScript ESLint, and Prettier compatibility:

```bash
pnpm add -D eslint @eslint/js globals typescript-eslint eslint-config-prettier jiti
```

> **Important:** `typescript-eslint` does not support TypeScript 7.0 yet. If you see `typescript-eslint does not support TS 7.0`, install TypeScript 6:
> ```bash
> pnpm add -D typescript@^6.0.3
> ```

**Why each package is needed:**
- `eslint` → Main linting tool.
- `@eslint/js` → Default JavaScript rules.
- `typescript-eslint` → Rules for TypeScript files.
- `globals` → Tells ESLint about Node.js globals like `process`.
- `eslint-config-prettier` → Turns off ESLint rules that conflict with Prettier.
- `jiti` → Lets ESLint read `eslint.config.ts`.

---

## Step 3: Create `eslint.config.ts`

Create a file named `eslint.config.ts` inside the `server` folder and paste this:

```ts
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import { defineConfig } from "eslint/config";
import eslintConfigPrettier from "eslint-config-prettier/flat";

export default defineConfig([
  {
    ignores: ["dist/**", "node_modules/**"],
  },
  // 1. Recommended Base JavaScript Rules
  js.configs.recommended,
  // 2. Recommended Base TypeScript Rules
  ...tseslint.configs.recommended,
  // 3. Custom Project Configuration & Rules
  {
    files: ["**/*.{ts,mts,cts}"],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      "no-console": "warn",
      "prefer-const": "error",
      eqeqeq: ["error", "always"],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  eslintConfigPrettier,
]);
```

**What our custom rules do:**
- `"no-console": "warn"` → Shows a warning when `console.log` is used.
- `"prefer-const": "error"` → Forces `const` if a variable is never reassigned.
- `eqeqeq: ["error", "always"]` → Forces `===` instead of `==`.
- `@typescript-eslint/no-unused-vars` → Errors on unused variables, unless the name starts with `_`.
- `eslintConfigPrettier` → Always goes last so Prettier handles formatting.

---

## Step 4: Add Scripts in `server/package.json`

Add these two lines inside `"scripts"` in `server/package.json`:

```json
"lint": "eslint",
"lint:fix": "eslint --fix"
```

---

## Step 5: Test ESLint

Run this inside `server`:

```bash
pnpm run lint
```

To auto-fix simple errors:

```bash
pnpm run lint:fix
```
