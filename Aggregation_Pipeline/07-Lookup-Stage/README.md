# 07 — The `$lookup` Stage (Joining Collections)

## 1. What Does `$lookup` Do?

In `orders`, each order only stores `userId` (an ObjectId), **not** the user's name or city.
`$lookup` lets you **join** another collection (like `users` or `products`) to bring that matching document right into your result!

In SQL, this is a `LEFT OUTER JOIN`.

---

## 2. Raw Syntax

```javascript
db.orders.aggregate([
  {
    $lookup: {
      from: "<otherCollection>",     // Collection to join with (e.g., "users")
      localField: "<fieldInHere>",   // Field in current collection (e.g., "userId")
      foreignField: "<fieldInThere>",// Matching field in other collection (e.g., "_id")
      as: "<outputArrayField>"       // Name of the new array field to store matches
    }
  }
])
```

> **Crucial Detail:** `$lookup` **always** puts the matched document(s) inside an **array** (even if there is only 1 match!).
> That's why we almost always follow `$lookup` with `$unwind`!

---

## 3. Examples

### Example 1: Join `orders` with `users` to see who placed each order
**Raw MongoDB Query (run in `>_ MONGOSH`):**
```javascript
db.orders.aggregate([
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "customer"
    }
  },
  {
    $unwind: "$customer"
  },
  {
    $project: {
      _id: 0,
      orderNumber: 1,
      status: 1,
      customerName: "$customer.name",
      customerCity: "$customer.city"
    }
  }
])
```

**In MongoDB Compass (Aggregations Tab):**
1. Open `aggregation_bootcamp` -> `orders` -> **Aggregations** tab.
2. **Stage 1 (`$lookup`):**
   ```json
   {
     "from": "users",
     "localField": "userId",
     "foreignField": "_id",
     "as": "customer"
   }
   ```
3. **Stage 2 (`$unwind`):** `"$customer"`
4. **Stage 3 (`$project`):**
   ```json
   {
     "_id": 0,
     "orderNumber": 1,
     "status": 1,
     "customerName": "$customer.name",
     "customerCity": "$customer.city"
   }
   ```

---

### Example 2: Join `orders` with `products` (after unwinding `items`)
Since `items` is an array of `{ productId, quantity, price }`, we unwind `items` first, then `$lookup` `products`:

```javascript
db.orders.aggregate([
  { $unwind: "$items" },
  {
    $lookup: {
      from: "products",
      localField: "items.productId",
      foreignField: "_id",
      as: "productInfo"
    }
  },
  { $unwind: "$productInfo" },
  {
    $project: {
      _id: 0,
      orderNumber: 1,
      productTitle: "$productInfo.title",
      category: "$productInfo.category",
      quantity: "$items.quantity",
      lineTotal: { $multiply: ["$items.quantity", "$items.price"] }
    }
  }
])
```

---

## 4. Practice Exercises

1. From `users`, `$lookup` all `orders` placed by each user (`localField: "_id"`, `foreignField: "userId"`, `as: "userOrders"`), and project `name` and `orderCount` (`{ $size: "$userOrders" }`).
2. Find all `delivered` orders with the customer's `name` and `email` attached.

<details>
<summary>Click to see answers</summary>

```javascript
// 1. Users with their total order count
db.users.aggregate([
  {
    $lookup: {
      from: "orders",
      localField: "_id",
      foreignField: "userId",
      as: "userOrders"
    }
  },
  {
    $project: {
      _id: 0,
      name: 1,
      orderCount: { $size: "$userOrders" }
    }
  },
  { $sort: { orderCount: -1 } }
])

// 2. Delivered orders with customer name & email
db.orders.aggregate([
  { $match: { status: "delivered" } },
  {
    $lookup: {
      from: "users",
      localField: "userId",
      foreignField: "_id",
      as: "customer"
    }
  },
  { $unwind: "$customer" },
  {
    $project: {
      _id: 0,
      orderNumber: 1,
      paymentMethod: 1,
      customerName: "$customer.name",
      customerEmail: "$customer.email"
    }
  }
])
```

</details>
