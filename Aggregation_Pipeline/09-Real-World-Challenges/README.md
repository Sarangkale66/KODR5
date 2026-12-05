# 09 — Real-World Aggregation Challenges (Capstone)

You now know the core building blocks of the MongoDB Aggregation Pipeline:
`$match` · `$project` · `$sort` · `$limit` · `$skip` · `$group` · `$unwind` · `$lookup` · `$addFields` · `$count`

Try solving these **4 real-world business questions** using **raw MongoDB queries** in `>_ MONGOSH` or the **Aggregations** tab in MongoDB Compass!

---

## Challenge 1: Top 3 Best-Selling Products (by Quantity Sold)
From `orders` (excluding `"cancelled"` orders), find the **top 3 products** by total quantity sold. Show `productTitle`, `category`, and `totalQuantitySold`.

<details>
<summary>Click to see solution</summary>

```javascript
db.orders.aggregate([
  { $match: { status: { $ne: "cancelled" } } },
  { $unwind: "$items" },
  {
    $group: {
      _id: "$items.productId",
      totalQuantitySold: { $sum: "$items.quantity" }
    }
  },
  { $sort: { totalQuantitySold: -1 } },
  { $limit: 3 },
  {
    $lookup: {
      from: "products",
      localField: "_id",
      foreignField: "_id",
      as: "product"
    }
  },
  { $unwind: "$product" },
  {
    $project: {
      _id: 0,
      productTitle: "$product.title",
      category: "$product.category",
      totalQuantitySold: 1
    }
  }
])
```

</details>

---

## Challenge 2: Revenue by City (Delivered Orders Only)
Find how much **total revenue** came from each `city` for `"delivered"` orders, sorted from highest revenue to lowest.

<details>
<summary>Click to see solution</summary>

```javascript
db.orders.aggregate([
  { $match: { status: "delivered" } },
  { $unwind: "$items" },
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
    $group: {
      _id: "$customer.city",
      totalRevenue: {
        $sum: { $multiply: ["$items.quantity", "$items.price"] }
      },
      totalItems: { $sum: "$items.quantity" }
    }
  },
  { $sort: { totalRevenue: -1 } }
])
```

</details>

---

## Challenge 3: Top Spending Customer
Who is the **#1 highest-spending customer** (across `"delivered"` orders)? Return their `name`, `email`, `city`, and `totalSpent`.

<details>
<summary>Click to see solution</summary>

```javascript
db.orders.aggregate([
  { $match: { status: "delivered" } },
  { $unwind: "$items" },
  {
    $group: {
      _id: "$userId",
      totalSpent: {
        $sum: { $multiply: ["$items.quantity", "$items.price"] }
      }
    }
  },
  { $sort: { totalSpent: -1 } },
  { $limit: 1 },
  {
    $lookup: {
      from: "users",
      localField: "_id",
      foreignField: "_id",
      as: "user"
    }
  },
  { $unwind: "$user" },
  {
    $project: {
      _id: 0,
      name: "$user.name",
      email: "$user.email",
      city: "$user.city",
      totalSpent: 1
    }
  }
])
```

</details>

---

## Challenge 4: Revenue Breakdown by Product Category
Calculate total revenue and total units sold for each **product category** (`Electronics`, `Books`, `Clothing`, `Accessories`) from `"delivered"` orders.

<details>
<summary>Click to see solution</summary>

```javascript
db.orders.aggregate([
  { $match: { status: "delivered" } },
  { $unwind: "$items" },
  {
    $lookup: {
      from: "products",
      localField: "items.productId",
      foreignField: "_id",
      as: "product"
    }
  },
  { $unwind: "$product" },
  {
    $group: {
      _id: "$product.category",
      totalRevenue: {
        $sum: { $multiply: ["$items.quantity", "$items.price"] }
      },
      unitsSold: { $sum: "$items.quantity" }
    }
  },
  { $sort: { totalRevenue: -1 } }
])
```

</details>
