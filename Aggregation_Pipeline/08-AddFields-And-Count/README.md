# 08 — `$addFields` (or `$set`) and `$count`

## 1. `$addFields` / `$set` (Add New Fields Without Losing Old Ones)

Think back to `$project` from Lesson 03:
- If you want to add **one new field** using `$project`, MongoDB **hides every other field** unless you manually list `title: 1`, `category: 1`, `price: 1`, `stock: 1`, etc.
- **`$addFields`** solves that problem! It **keeps all existing fields** untouched and simply **adds** the new fields you want (or **updates/overwrites** a field if you use an existing field name).

> **Note:** `$set` is an exact alias for `$addFields` — they work identically. Many developers prefer `$set` because it is shorter to type.

### Before & After Example

Suppose a document in `products` looks like this **before** `$addFields`:
```json
{
  "_id": "...",
  "title": "Mechanical Keyboard",
  "category": "Electronics",
  "price": 3500,
  "stock": 25,
  "rating": 4.7,
  "tags": ["keyboard", "gaming", "usb"]
}
```

Now run this raw aggregation query:
```javascript
db.products.aggregate([
  {
    $addFields: {
      inventoryValue: { $multiply: ["$price", "$stock"] },
      isExpensive: { $gte: ["$price", 3000] }
    }
  }
])
```

What each new field does:
1. `inventoryValue: { $multiply: ["$price", "$stock"] }` -> multiplies `3500 * 25` to get `87500`.
2. `isExpensive: { $gte: ["$price", 3000] }` -> checks if `price >= 3000` and returns `true` or `false`.

**After** `$addFields`, every original field is still there, plus the two new fields:
```json
{
  "_id": "...",
  "title": "Mechanical Keyboard",
  "category": "Electronics",
  "price": 3500,
  "stock": 25,
  "rating": 4.7,
  "tags": ["keyboard", "gaming", "usb"],
  "inventoryValue": 87500,
  "isExpensive": true
}
```

> **Bonus Tip:** If you pass an existing field name inside `$addFields` (for example, `price: { $multiply: ["$price", 0.9] }`), it **overwrites** the old `price` in the pipeline output (without modifying the actual database).

---

## 2. `$count` (Count How Many Documents Reached This Stage)

Instead of manually writing `{ $group: { _id: null, total: { $sum: 1 } } }`, you can use `$count`:

```javascript
db.users.aggregate([
  { $match: { isActive: true } },
  { $count: "activeUserCount" }
])
```
Output:
```json
[ { "activeUserCount": 8 } ]
```

---

## 3. In MongoDB Compass (Aggregations Tab)

1. Open `aggregation_bootcamp` -> `products` -> **Aggregations** tab.
2. **Stage 1 (`$addFields`):**
   ```json
   {
     "inventoryValue": { "$multiply": ["$price", "$stock"] }
   }
   ```
3. **Stage 2 (`$match`):**
   ```json
   {
     "inventoryValue": { "$gt": 50000 }
   }
   ```
4. **Stage 3 (`$count`):** `"highValueProductCount"`

---

## 4. Practice Exercises

1. On `users`, use `$addFields` to add `hobbyCount: { $size: "$hobbies" }`, then `$match` users with `hobbyCount >= 3`.
2. On `orders`, count how many orders were paid using `"UPI"`.

<details>
<summary>Click to see answers</summary>

```javascript
// 1. Users with 3 or more hobbies
db.users.aggregate([
  {
    $addFields: {
      hobbyCount: { $size: "$hobbies" }
    }
  },
  {
    $match: {
      hobbyCount: { $gte: 3 }
    }
  },
  {
    $project: {
      _id: 0,
      name: 1,
      hobbies: 1,
      hobbyCount: 1
    }
  }
])

// 2. Count of UPI orders
db.orders.aggregate([
  { $match: { paymentMethod: "UPI" } },
  { $count: "upiOrders" }
])
```

</details>
