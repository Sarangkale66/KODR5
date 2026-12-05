# 06 — The `$unwind` Stage (Flattening Arrays)

## 1. What Does `$unwind` Do?

Suppose a user document looks like this:
```json
{
  "name": "Aarav Sharma",
  "hobbies": ["coding", "cricket", "gaming"]
}
```
If you want to count **which hobby is most popular** across all users, you can't group directly on an array!
`$unwind` **opens up an array** and creates **one separate document for each item** in the array:

```json
{ "name": "Aarav Sharma", "hobbies": "coding" }
{ "name": "Aarav Sharma", "hobbies": "cricket" }
{ "name": "Aarav Sharma", "hobbies": "gaming" }
```

Think of `$unwind` like unpacking a suitcase onto a table so you can count every item inside!

---

## 2. Raw Syntax

```javascript
db.collection.aggregate([
  { $unwind: "$<arrayField>" }
])
```

> **Note:** If an array is empty (`[]`) or missing, `$unwind` drops that document by default. To keep it, use:
> `{ $unwind: { path: "$hobbies", preserveNullAndEmptyArrays: true } }`

---

## 3. Examples

### Example 1: Find the most popular hobbies among all users
**Raw MongoDB Query (run in `>_ MONGOSH`):**
```javascript
db.users.aggregate([
  { $unwind: "$hobbies" },
  {
    $group: {
      _id: "$hobbies",
      userCount: { $sum: 1 }
    }
  },
  { $sort: { userCount: -1 } }
])
```

**In MongoDB Compass (Aggregations Tab):**
1. Open `aggregation_bootcamp` -> `users` -> **Aggregations** tab.
2. **Stage 1 (`$unwind`):** `path: "$hobbies"` (or in text mode: `"$hobbies"`)
3. **Stage 2 (`$group`):** `{ "_id": "$hobbies", "userCount": { "$sum": 1 } }`
4. **Stage 3 (`$sort`):** `{ "userCount": -1 }`

---

### Example 2: Calculate total revenue from all `delivered` orders!
Look at an `order` document — `items` is an array of `{ productId, quantity, price }`.
To calculate total revenue, we:
1. Filter `delivered` orders (`$match`).
2. Unwind `items` (`$unwind`).
3. Multiply `items.quantity * items.price` and sum them up (`$group`).

**Raw MongoDB Query:**
```javascript
db.orders.aggregate([
  { $match: { status: "delivered" } },
  { $unwind: "$items" },
  {
    $group: {
      _id: null,
      totalRevenue: {
        $sum: { $multiply: ["$items.quantity", "$items.price"] }
      },
      totalItemsSold: { $sum: "$items.quantity" }
    }
  }
])
```

---

## 4. Practice Exercises

1. Unwind `tags` on `products` and find how many products have each tag, sorted by highest count first.
2. On `orders`, unwind `items` and calculate the **total amount spent per `orderNumber`** (group by `"$orderNumber"`).

<details>
<summary>Click to see answers</summary>

```javascript
// 1. Most common product tags
db.products.aggregate([
  { $unwind: "$tags" },
  {
    $group: {
      _id: "$tags",
      productCount: { $sum: 1 }
    }
  },
  { $sort: { productCount: -1 } }
])

// 2. Total amount per orderNumber
db.orders.aggregate([
  { $unwind: "$items" },
  {
    $group: {
      _id: "$orderNumber",
      orderTotal: {
        $sum: { $multiply: ["$items.quantity", "$items.price"] }
      }
    }
  },
  { $sort: { orderTotal: -1 } }
])
```

</details>
