# 01 — What Is the MongoDB Aggregation Pipeline?

## 1. The Simple Idea (Think of a Factory Assembly Line)

Imagine a car factory assembly line:
1. **Station 1:** Pick only the red cars (`$match`).
2. **Station 2:** Paint the roof black (`$addFields`).
3. **Station 3:** Count how many cars are ready (`$group` or `$count`).

Each station takes documents in, does **one job**, and passes the result to the **next station**.

In MongoDB, that assembly line is called an **Aggregation Pipeline**, and each station is called a **Stage**.

```
[ Collection Documents ]
         │
         ▼
   Stage 1: { $match: ... }      <-- Filter documents
         │
         ▼
   Stage 2: { $group: ... }      <-- Group & calculate totals
         │
         ▼
   Stage 3: { $sort: ... }       <-- Sort final output
         │
         ▼
[ Final Result ]
```

---

## 2. `find()` vs `aggregate()`

You already know `db.users.find({ city: "Mumbai" })`.
- `find()` is great for **simple filtering and fetching**.
- `aggregate([...])` takes an **array `[ ... ]` of stages** and can filter, reshape, calculate averages, split arrays, join collections, and much more!

```javascript
// Regular find()
db.users.find({ city: "Mumbai" })

// Raw Aggregation Pipeline (array of stages)
db.users.aggregate([
  { $match: { city: "Mumbai" } }, 
])
```

Notice the square brackets `[ ... ]`! Every aggregation pipeline is an **array of stage objects**.

---

## 3. How to Run This in MongoDB Compass

### Option A: Using the Aggregations Tab (Visual)
1. Open **MongoDB Compass** and connect to `mongodb://127.0.0.1:27017`.
2. Click on the **`aggregation_bootcamp`** database -> click **`users`**.
3. Click the **`Aggregations`** tab (next to `Documents`).
4. Click **`+ Add Stage`**.
5. In the dropdown, select **`$match`**.
6. Inside the curly braces `{ }`, type:
   ```json
   {
     "city": "Mumbai"
   }
   ```
7. Look at the **Output** preview on the right — you immediately see only the 3 users from Mumbai (`Aarav Sharma`, `Kabir Khan`, `Dev Patel`)!

### Option B: Using `>_ MONGOSH` in Compass (Raw Query)
1. Click **`>_ MONGOSH`** at the bottom of MongoDB Compass.
2. Type these commands and press **Enter**:
   ```javascript
   use aggregation_bootcamp
   ```
   ```javascript
   db.users.aggregate([
     { $match: { city: "Mumbai" } }
   ])
   ```

---

## 4. Key Rule to Remember

**Order matters!**
If you filter (`$match`) first, fewer documents travel down the pipeline, which makes your query **much faster**.

---

## 5. Quick Practice

Try running this in `MONGOSH` (or in the Aggregations tab on `products`):
- Write an aggregation pipeline on `products` that returns all documents (hint: an empty array `[]` or a single `$match: {}`).

<details>
<summary>Click to see answer</summary>

```javascript
db.products.aggregate([
  { $match: {} }
])
```

</details>
