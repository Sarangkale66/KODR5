# 04 — `$sort`, `$limit`, and `$skip` (Ordering & Pagination)

## 1. What Do These Stages Do?

- **`$sort`** — Orders documents ascending (`1`) or descending (`-1`).
- **`$limit`** — Keeps only the first `N` documents.
- **`$skip`** — Skips the first `N` documents (great for pagination!).

In SQL, these are `ORDER BY`, `LIMIT`, and `OFFSET`.

---

## 2. Raw Syntax

```javascript
db.collection.aggregate([
  { $sort: { price: -1 } },  // -1 = highest first, 1 = lowest first
  { $skip: 0 },              // skip N documents
  { $limit: 5 }              // take N documents
])
```

> **Order Matters!**
> Always put `$sort` **before** `$limit` if you want "Top N" results. If you put `$limit` first, you only sort a random subset!

---

## 3. Examples

### Example 1: Top 3 most expensive products
**Raw MongoDB Query (run in `>_ MONGOSH`):**
```javascript
db.products.aggregate([
  { $sort: { price: -1 } },
  { $limit: 3 },
  { $project: { _id: 0, title: 1, price: 1 } }
])
```

**In MongoDB Compass (Aggregations Tab):**
1. Open `aggregation_bootcamp` -> `products` -> **Aggregations** tab.
2. **Stage 1 (`$sort`):** `{ "price": -1 }`
3. **Stage 2 (`$limit`):** `3`
4. **Stage 3 (`$project`):** `{ "_id": 0, "title": 1, "price": 1 }`

---

### Example 2: Pagination (Page 2, showing 3 users per page, sorted by age)
- Page 1 = `$skip: 0`, `$limit: 3`
- Page 2 = `$skip: 3`, `$limit: 3`
- Formula: `skip = (pageNumber - 1) * pageSize`

**Raw MongoDB Query:**
```javascript
db.users.aggregate([
  { $sort: { age: 1 } },
  { $skip: 3 },
  { $limit: 3 },
  { $project: { _id: 0, name: 1, age: 1 } }
])
```

---

### Example 3: Sort by multiple fields (`category` A–Z, then `price` high–low)
```javascript
db.products.aggregate([
  { $sort: { category: 1, price: -1 } },
  { $project: { _id: 0, category: 1, title: 1, price: 1 } }
])
```

---

## 4. Practice Exercises

1. Find the **2 youngest active users** (show only `name` and `age`).
2. Find the **top 3 highest-rated products** (`rating: -1`).
3. Implement **Page 2** of `orders` (4 orders per page), sorted by `orderDate` newest first (`-1`).

<details>
<summary>Click to see answers</summary>

```javascript
// 1. 2 youngest active users
db.users.aggregate([
  { $match: { isActive: true } },
  { $sort: { age: 1 } },
  { $limit: 2 },
  { $project: { _id: 0, name: 1, age: 1 } }
])

// 2. Top 3 highest-rated products
db.products.aggregate([
  { $sort: { rating: -1 } },
  { $limit: 3 },
  { $project: { _id: 0, title: 1, rating: 1 } }
])

// 3. Page 2 of orders (4 per page, newest first)
db.orders.aggregate([
  { $sort: { orderDate: -1 } },
  { $skip: 4 },
  { $limit: 4 }
])
```

</details>
