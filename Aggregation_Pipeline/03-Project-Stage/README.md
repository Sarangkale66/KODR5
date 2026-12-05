# 03 — The `$project` Stage (Reshaping Documents)

## 1. What Does `$project` Do?

`$project` controls **which fields appear** in the output documents. You can:
1. **Include** only the fields you want (`1`)
2. **Exclude** fields you don't want (`0`, especially `_id: 0`)
3. **Rename** a field (`newName: "$oldName"`)
4. **Create computed fields** (like multiplying or joining strings)

In SQL, this is similar to `SELECT col1, col2 AS alias`.

---

## 2. Raw Syntax

```javascript
db.collection.aggregate([
  {
    $project: {
      _id: 0,              // Hide _id (it is shown by default!)
      name: 1,             // Include 'name'
      userCity: "$city"    // Rename 'city' -> 'userCity'
    }
  }
])
```

> **Important Rule:**
> - You **cannot** mix `1` (include) and `0` (exclude) in the same `$project`, **except** for `_id: 0`.
> - Notice the `$` sign in `"$city"`: whenever you read the **value of an existing field**, put `$` in front of its name!

---

## 3. Examples

### Example 1: Show only `name`, `city`, and hide `_id` for all users
**Raw MongoDB Query (run in `>_ MONGOSH`):**
```javascript
db.users.aggregate([
  {
    $project: {
      _id: 0,
      name: 1,
      city: 1
    }
  }
])
```

**In MongoDB Compass (Aggregations Tab):**
1. Open `aggregation_bootcamp` -> `users` -> **Aggregations** tab.
2. Click **+ Add Stage** -> choose **`$project`**.
3. Enter:
   ```json
   {
     "_id": 0,
     "name": 1,
     "city": 1
   }
   ```

---

### Example 2: Combine `$match` and `$project` (Active users with renamed fields)
**Raw MongoDB Query:**
```javascript
db.users.aggregate([
  {
    $match: { isActive: true }
  },
  {
    $project: {
      _id: 0,
      fullName: "$name",
      userRole: "$role",
      hobbyCount: { $size: "$hobbies" }
    }
  }
])
```
Here, `{ $size: "$hobbies" }` counts how many items are in each user's `hobbies` array!

---

### Example 3: Calculate total inventory value per product (`price * stock`)
**Raw MongoDB Query:**
```javascript
db.products.aggregate([
  {
    $project: {
      _id: 0,
      title: 1,
      price: 1,
      stock: 1,
      inventoryValue: { $multiply: ["$price", "$stock"] }
    }
  }
])
```

---

## 4. Practice Exercises

Q1. On `products`, show only `title`, `category`, and `price` (hide `_id`).
Q2. On `users`, filter only `"student"` roles (`$match`), then project `studentName` (renamed from `name`) and `age` (hide `_id`).
Q3. On `products`, calculate a `discountedPrice` field that is `90%` of `price` (`{ $multiply: ["$price", 0.9] }`).

<details>
<summary>Click to see answers</summary>

```javascript
// 1. Products title, category, price
db.products.aggregate([
  {
    $project: {
      _id: 0,
      title: 1,
      category: 1,
      price: 1
    }
  }
])

// 2. Students with renamed name
db.users.aggregate([
  { $match: { role: "student" } },
  {
    $project: {
      _id: 0,
      studentName: "$name",
      age: 1
    }
  }
])

// 3. 10% discounted price
db.products.aggregate([
  {
    $project: {
      _id: 0,
      title: 1,
      originalPrice: "$price",
      discountedPrice: { $multiply: ["$price", 0.9] }
    }
  }
])
```

</details>
