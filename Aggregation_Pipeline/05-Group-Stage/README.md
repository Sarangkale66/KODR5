# 05 — The `$group` Stage (Grouping & Accumulators)

## 1. What Does `$group` Do?

`$group` is the **heart** of MongoDB aggregation! It groups documents together by a key (like `city` or `category`) and calculates summary values (totals, counts, averages, min, max).

In SQL, this is `GROUP BY`.

{
  "eletronics":19,
  "usb":80,
  "tv:89
}

---

## 2. Raw Syntax

```javascript
db.collection.aggregate([
  {
    $group: {
      _id: "$<groupByField>",          // Required! What to group by
      <outputField>: { <accumulator>: <expression> }
    }
  }
])
```

### Understanding `_id` in `$group`
- `_id: "$city"` -> Creates **one document per unique city**.
- `_id: null` -> Puts **ALL documents into one single group** (useful for grand totals / overall averages).

### Common Accumulators
| Accumulator | What it does | Example |
|-------------|--------------|---------|
| `$sum: 1` | Counts documents in each group | `totalUsers: { $sum: 1 }` |
| `$sum: "$price"` | Adds up a numeric field | `totalPrice: { $sum: "$price" }` |
| `$avg: "$age"` | Calculates the average | `avgAge: { $avg: "$age" }` |
| `$min: "$price"` | Finds the smallest value | `cheapest: { $min: "$price" }` |
| `$max: "$price"` | Finds the largest value | `mostExpensive: { $max: "$price" }` |
| `$push: "$name"` | Collects values into an array (allows duplicates) | `names: { $push: "$name" }` |
| `$addToSet: "$city"` | Collects **unique** values into an array | `cities: { $addToSet: "$city" }` |

---

## 3. Examples

### Example 1: Count how many users live in each city
**Raw MongoDB Query (run in `>_ MONGOSH`):**
```javascript
db.users.aggregate([
  {
    $group: {
      _id: "$city",
      totalUsers: { $sum: 1 },
      averageAge: { $avg: "$age" }
    }
  },
  {
    $sort: { totalUsers: -1 }
  }
])
```

**In MongoDB Compass (Aggregations Tab):**
1. Open `aggregation_bootcamp` -> `users` -> **Aggregations** tab.
2. **Stage 1 (`$group`):**
   ```json
   {
     "_id": "$city",
     "totalUsers": { "$sum": 1 },
     "averageAge": { "$avg": "$age" }
   }
   ```
3. **Stage 2 (`$sort`):**
   ```json
   {
     "totalUsers": -1
   }
   ```

---

### Example 2: Total stock and average price per product category
**Raw MongoDB Query:**
```javascript
db.products.aggregate([
  {
    $group: {
      _id: "$category",
      productCount: { $sum: 1 },
      totalStock: { $sum: "$stock" },
      avgPrice: { $avg: "$price" },
      maxPrice: { $max: "$price" }
    }
  }
])
```

---

### Example 3: Grand total across ALL products (`_id: null`)
**Raw MongoDB Query:**
```javascript
db.products.aggregate([
  {
    $group: {
      _id: null,
      totalProducts: { $sum: 1 },
      totalStockUnits: { $sum: "$stock" },
      avgRating: { $avg: "$rating" }
    }
  }
])
```

---

## 4. Practice Exercises

1. Group `orders` by `status` and count how many orders are in each status (`delivered`, `pending`, `cancelled`).
2. Group `users` by `role` and list all user names in each role using `$push`.
3. Group `orders` by `paymentMethod`, but **only for `delivered` orders** (hint: `$match` first, then `$group`).

<details>
<summary>Click to see answers</summary>

```javascript
// 1. Orders count by status
db.orders.aggregate([
  {
    $group: {
      _id: "$status",
      count: { $sum: 1 }
    }
  }
])

// 2. User names grouped by role
db.users.aggregate([
  {
    $group: {
      _id: "$role",
      members: { $push: "$name" },
      count: { $sum: 1 }
    }
  }
])

// 3. Delivered orders grouped by paymentMethod
db.orders.aggregate([
  { $match: { status: "delivered" } },
  {
    $group: {
      _id: "$paymentMethod",
      orderCount: { $sum: 1 }
    }
  }
])
```

</details>
