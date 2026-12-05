# 02 — The `$match` Stage (Filtering Documents)

## 1. What Does `$match` Do?

`$match` **filters** documents so only the ones matching your condition move to the next stage.
- In SQL, this is `WHERE`.
- In regular MongoDB, this works just like `find({ ... })`.

> **Best Practice:** Always put `$match` as **early as possible** in your pipeline so MongoDB processes fewer documents in later stages.

---

## 2. Raw Syntax

```javascript
db.collection.aggregate([
  {
    $match: {
      <field>: <condition>
    }
  }
])
```

Common comparison operators you can use inside `$match`:
| Operator | Meaning | Example |
|----------|---------|---------|
| (none) | Equals | `{ city: "Mumbai" }` |
| `$ne` | Not equal | `{ status: { $ne: "cancelled" } }` |
| `$gt` / `$gte` | Greater than / Greater or equal | `{ age: { $gte: 25 } }` |
| `$lt` / `$lte` | Less than / Less or equal | `{ price: { $lt: 2000 } }` |
| `$in` | Matches any value in array | `{ city: { $in: ["Mumbai", "Pune"] } }` |
| `$and` / `$or` | Logical AND / OR | `{ $or: [{ city: "Delhi" }, { age: { $lt: 21 } }] }` |

---

## 3. Examples

### Example 1: Find all active users
**Raw MongoDB Query (run in `>_ MONGOSH`):**
```javascript
db.users.aggregate([
  {
    $match: { isActive: true }
  }
])
```

**In MongoDB Compass (Aggregations Tab):**
1. Open `aggregation_bootcamp` -> `users` -> **Aggregations** tab.
2. Click **+ Add Stage** -> choose **`$match`**.
3. Enter:
   ```json
   {
     "isActive": true
   }
   ```

---

### Example 2: Find Electronics products that cost 2,000 or more
**Raw MongoDB Query:**
```javascript
db.products.aggregate([
  {
    $match: {
      category: "Electronics",
      price: { $gte: 2000 }
    }
  }
])
```
*(Putting two fields in the same object automatically means **AND**!)*

---

### Example 3: Find orders that are either `pending` OR paid by `Card`
**Raw MongoDB Query:**
```javascript
db.orders.aggregate([
  {
    $match: {
      $or: [
        { status: "pending" },
        { paymentMethod: "Card" }
      ]
    }
  }
])
```

---

## 4. Practice Exercises

Try these in MongoDB Compass (`Aggregations` tab or `MONGOSH`):

1. Find all `users` who live in `"Bengaluru"` and are `25` or older.
2. Find all `products` in the `"Books"` or `"Clothing"` category (hint: `$in`).
3. Find all `orders` that are **not** `"cancelled"`.

<details>
<summary>Click to see answers</summary>

```javascript
// 1. Bengaluru users age >= 25
db.users.aggregate([
  {
    $match: {
      city: "Bengaluru",
      age: { $gte: 25 }
    }
  }
])

// 2. Books or Clothing products
db.products.aggregate([
  {
    $match: {
      category: { $in: ["Books", "Clothing"] }
    }
  }
])

// 3. Orders not cancelled
db.orders.aggregate([
  {
    $match: {
      status: { $ne: "cancelled" }
    }
  }
])
```

</details>
