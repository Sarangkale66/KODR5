# Setup Base Project (Express + TypeScript + pnpm)

This guide creates the base Express + TypeScript server from scratch.

---

## Step 1: Create Project Folders & Init Git

```bash
mkdir End-to-End-Production-Repo
cd End-to-End-Production-Repo
git init
mkdir server
cd server
```

---

## Step 2: Initialize `pnpm` & Install Packages

```bash
pnpm init
pnpm add express
pnpm add -D typescript@^6.0.3 @types/express @types/node tsx
```

**What these packages do:**
- `express` → Web server framework.
- `typescript` → Compiles `.ts` files into `.js`.
- `@types/express`, `@types/node` → TypeScript types for Express and Node.
- `tsx` → Runs TypeScript directly during development.

---

## Step 3: Update `server/package.json`

Make sure `"type": "module"` and these `"scripts"` are inside `server/package.json`:

```json
{
  "name": "server",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx --watch ./src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js"
  }
}
```

---

## Step 4: Create `server/tsconfig.json`

Run this inside `server/` to generate `tsconfig.json`:

```bash
pnpm exec tsc --init
```

Then open `server/tsconfig.json` and replace its content with this:

```json
{
  "compilerOptions": {
    "rootDir": "./src",
    "outDir": "./dist",
    "module": "nodenext",
    "target": "esnext",
    "types": [],
    "sourceMap": false,
    "declaration": false,
    "declarationMap": false,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "strict": true,
    "jsx": "react-jsx",
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "noUncheckedSideEffectImports": true,
    "moduleDetection": "force",
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

- `"rootDir": "./src"` → Source TypeScript files live in `src/`.
- `"outDir": "./dist"` → Compiled JavaScript goes into `dist/`.
- `"strict": true` → Enables strict TypeScript type checking.

---

## Step 5: Create `server/src/app.ts`

Create `server/src/app.ts` and paste this:

```ts
import express, { type Express, type Request, type Response } from "express";

const app: Express = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", (_: Request, res: Response) => {
  res.json({
    status: true,
    message: "healthy",
    uptime: process.uptime(),
  });
});

app.get("/:id", (req: Request, res: Response) => {
  const { id } = req.params as { id: string };

  console.log(id);

  return res.json({
    message: `${id}`,
    success: true,
    uptime: process.uptime(),
  });
});

export default app;
```

---

## Step 6: Create `server/src/server.ts`

Create `server/src/server.ts` and paste this:

```ts
import app from "./app.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("server running port:", PORT);
});
```

---

## Step 7: Create `.gitignore` Files

Create `server/.gitignore`:

```text
node_modules
.env
dist
```

---

## Step 8: Test the Base Server

Run inside `server/`:

```bash
pnpm run build
pnpm run dev
```

Open `http://localhost:3000/health` in your browser. You should see `{"status":true,"message":"healthy",...}`.
