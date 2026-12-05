# MongoDB Aggregation Pipeline — From Zero to Hero

Welcome! This repository is a **complete, beginner-friendly guide** to learning the **MongoDB Aggregation Pipeline** using **MongoDB Compass** and **raw MongoDB queries** (`db.collection.aggregate([...])`).

No Mongoose, no ORM magic — just pure MongoDB queries that work everywhere (MongoDB Compass, `mongosh`, Node.js, Python, etc.).

---

## 1. Prerequisites

1. **MongoDB Community Server** running locally (default port `27017`), or a **MongoDB Atlas** connection string.
2. **MongoDB Compass** installed ([Download here](https://www.mongodb.com/try/download/compass)).
3. **Node.js** installed (to run the seed script).

---

## 2. Seed the Practice Database

Before starting the lessons, insert the sample data into MongoDB:

```bash
# 1. Install the official MongoDB driver
npm install

# 2. Run the seeding script
npm run seed
```

> **Using MongoDB Atlas?** Pass your connection string via `MONGO_URI`:
> ```bash
> # PowerShell
> $env:MONGO_URI="mongodb+srv://<user>:<password>@cluster.mongodb.net"; npm run seed
> ```
> ```bash
> # Mac / Linux / Git Bash
> MONGO_URI="mongodb+srv://<user>:<password>@cluster.mongodb.net" npm run seed
> ```

### What Gets Created?
- **Database:** `aggregation_bootcamp`
- **Collections:**
  - `users` (10 documents) — `name`, `email`, `age`, `city`, `isActive`, `role`, `hobbies` (array), `joinedAt`
  - `products` (10 documents) — `title`, `category`, `price`, `stock`, `rating`, `tags` (array)
  - `orders` (12 documents) — `orderNumber`, `userId`, `items` (array of `{ productId, quantity, price }`), `status`, `paymentMethod`, `orderDate`

You can re-run `npm run seed` anytime to reset the database back to its original state.

---

## 3. How to Practice in MongoDB Compass

Open **MongoDB Compass**, connect to `mongodb://127.0.0.1:27017`, and open the `aggregation_bootcamp` database.

There are **two ways** to run every query in this course inside Compass — **learn both!**

### Method A: The Aggregations Tab (Visual Stage-by-Stage Builder)
1. Click on a collection (e.g., `users`).
2. Click the **Aggregations** tab at the top.
3. Click **+ Add Stage** to add stages one by one (`$match`, `$group`, `$sort`, etc.).
4. **Pro Tip:** Toggle the **Text / Pipeline** view (the `</>` button or `Text` toggle at the top-left of the pipeline builder) to paste or see the **raw pipeline array** directly!

### Method B: Built-in `MONGOSH` Shell (Raw MongoDB Queries)
1. At the bottom of MongoDB Compass, click **`>_ MONGOSH`** to open the embedded shell.
2. Switch to our database:
   ```javascript
   use aggregation_bootcamp
   ```
3. Run any raw aggregation query directly:
   ```javascript
   db.users.aggregate([
     { $match: { city: "Mumbai" } },
     { $project: { name: 1, age: 1, _id: 0 } }
   ])
   ```

---

## 4. Course Roadmap (Follow in Order!)

| # | Folder | Topic | What You Will Learn |
|---|--------|-------|---------------------|
| 1 | [01-What-Is-Aggregation-Pipeline](./01-What-Is-Aggregation-Pipeline/README.md) | Introduction | What a pipeline is, `find()` vs `aggregate()`, Compass setup |
| 2 | [02-Match-Stage](./02-Match-Stage/README.md) | `$match` | Filtering documents (`$gt`, `$lt`, `$in`, `$and`, `$or`) |
| 3 | [03-Project-Stage](./03-Project-Stage/README.md) | `$project` | Selecting, hiding, renaming, and calculating fields |
| 4 | [04-Sort-Limit-Skip](./04-Sort-Limit-Skip/README.md) | `$sort`, `$limit`, `$skip` | Sorting results, top-N queries, and pagination |
| 5 | [05-Group-Stage](./05-Group-Stage/README.md) | `$group` | Grouping data & accumulators (`$sum`, `$avg`, `$min`, `$max`, `$push`) |
| 6 | [06-Unwind-Stage](./06-Unwind-Stage/README.md) | `$unwind` | Breaking arrays into individual documents |
| 7 | [07-Lookup-Stage](./07-Lookup-Stage/README.md) | `$lookup` | Joining collections together (like SQL `JOIN`) |
| 8 | [08-AddFields-And-Count](./08-AddFields-And-Count/README.md) | `$addFields` & `$count` | Adding computed fields cleanly & counting pipeline outputs |
| 9 | [09-Real-World-Challenges](./09-Real-World-Challenges/README.md) | Capstone Challenges | Multi-stage raw queries combining everything you learned |
