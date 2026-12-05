const { MongoClient, ObjectId } = require("mongodb");

// Change this URI if you are using MongoDB Atlas instead of local MongoDB
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const DB_NAME = "aggregation_bootcamp";

async function seedDatabase() {
  const client = new MongoClient(MONGO_URI);

  try {
    console.log("Connecting to MongoDB...");
    await client.connect();
    console.log("Connected successfully!\n");

    const db = client.db(DB_NAME);

    // Clear existing data so you can re-run this script anytime to reset
    await db.collection("users").deleteMany({});
    await db.collection("products").deleteMany({});
    await db.collection("orders").deleteMany({});
    console.log("Cleared old collections (if any).");

    // ---------------------------------------------------------
    // 1. USERS COLLECTION
    // ---------------------------------------------------------
    const users = [
      {
        _id: new ObjectId(),
        name: "Aarav Sharma",
        email: "aarav@example.com",
        age: 22,
        city: "Mumbai",
        isActive: true,
        role: "student",
        hobbies: ["coding", "cricket", "gaming"],
        joinedAt: new Date("2025-01-15"),
      },
      {
        _id: new ObjectId(),
        name: "Priya Verma",
        email: "priya@example.com",
        age: 26,
        city: "Bengaluru",
        isActive: true,
        role: "developer",
        hobbies: ["reading", "coding", "travel"],
        joinedAt: new Date("2025-02-10"),
      },
      {
        _id: new ObjectId(),
        name: "Rohan Mehta",
        email: "rohan@example.com",
        age: 19,
        city: "Delhi",
        isActive: false,
        role: "student",
        hobbies: ["gaming", "music"],
        joinedAt: new Date("2025-03-05"),
      },
      {
        _id: new ObjectId(),
        name: "Sneha Nair",
        email: "sneha@example.com",
        age: 29,
        city: "Bengaluru",
        isActive: true,
        role: "designer",
        hobbies: ["sketching", "photography", "travel"],
        joinedAt: new Date("2025-01-25"),
      },
      {
        _id: new ObjectId(),
        name: "Kabir Khan",
        email: "kabir@example.com",
        age: 24,
        city: "Mumbai",
        isActive: true,
        role: "developer",
        hobbies: ["coding", "fitness", "music"],
        joinedAt: new Date("2025-04-12"),
      },
      {
        _id: new ObjectId(),
        name: "Ananya Joshi",
        email: "ananya@example.com",
        age: 21,
        city: "Pune",
        isActive: true,
        role: "student",
        hobbies: ["reading", "coding"],
        joinedAt: new Date("2025-05-01"),
      },
      {
        _id: new ObjectId(),
        name: "Vikram Singh",
        email: "vikram@example.com",
        age: 34,
        city: "Delhi",
        isActive: false,
        role: "manager",
        hobbies: ["cricket", "travel"],
        joinedAt: new Date("2024-11-20"),
      },
      {
        _id: new ObjectId(),
        name: "Meera Iyer",
        email: "meera@example.com",
        age: 27,
        city: "Pune",
        isActive: true,
        role: "developer",
        hobbies: ["cooking", "reading", "yoga"],
        joinedAt: new Date("2025-02-18"),
      },
      {
        _id: new ObjectId(),
        name: "Dev Patel",
        email: "dev@example.com",
        age: 20,
        city: "Mumbai",
        isActive: true,
        role: "student",
        hobbies: ["gaming", "coding", "cricket"],
        joinedAt: new Date("2025-06-03"),
      },
      {
        _id: new ObjectId(),
        name: "Neha Gupta",
        email: "neha@example.com",
        age: 31,
        city: "Bengaluru",
        isActive: true,
        role: "manager",
        hobbies: ["yoga", "travel", "reading"],
        joinedAt: new Date("2024-12-10"),
      },
    ];

    await db.collection("users").insertMany(users);
    console.log(`Inserted ${users.length} users.`);

    // ---------------------------------------------------------
    // 2. PRODUCTS COLLECTION
    // ---------------------------------------------------------
    const products = [
      {
        _id: new ObjectId(),
        title: "Mechanical Keyboard",
        category: "Electronics",
        price: 3500,
        stock: 25,
        rating: 4.7,
        tags: ["keyboard", "gaming", "usb"],
      },
      {
        _id: new ObjectId(),
        title: "Wireless Mouse",
        category: "Electronics",
        price: 1200,
        stock: 50,
        rating: 4.4,
        tags: ["mouse", "wireless", "office"],
      },
      {
        _id: new ObjectId(),
        title: "Noise Cancelling Headphones",
        category: "Electronics",
        price: 7500,
        stock: 15,
        rating: 4.8,
        tags: ["audio", "wireless", "music"],
      },
      {
        _id: new ObjectId(),
        title: "Clean Code Book",
        category: "Books",
        price: 650,
        stock: 40,
        rating: 4.9,
        tags: ["programming", "bestseller"],
      },
      {
        _id: new ObjectId(),
        title: "MongoDB Basics Book",
        category: "Books",
        price: 500,
        stock: 30,
        rating: 4.5,
        tags: ["database", "programming"],
      },
      {
        _id: new ObjectId(),
        title: "Developer Hoodie",
        category: "Clothing",
        price: 1800,
        stock: 20,
        rating: 4.6,
        tags: ["apparel", "winter", "cotton"],
      },
      {
        _id: new ObjectId(),
        title: "Coding T-Shirt",
        category: "Clothing",
        price: 799,
        stock: 60,
        rating: 4.2,
        tags: ["apparel", "summer", "cotton"],
      },
      {
        _id: new ObjectId(),
        title: "Laptop Stand",
        category: "Accessories",
        price: 1500,
        stock: 35,
        rating: 4.5,
        tags: ["desk", "ergonomic", "aluminum"],
      },
      {
        _id: new ObjectId(),
        title: "USB-C Hub",
        category: "Accessories",
        price: 2200,
        stock: 18,
        rating: 4.3,
        tags: ["usb", "adapter", "office"],
      },
      {
        _id: new ObjectId(),
        title: "27-inch Monitor",
        category: "Electronics",
        price: 18500,
        stock: 8,
        rating: 4.9,
        tags: ["display", "gaming", "office"],
      },
    ];

    await db.collection("products").insertMany(products);
    console.log(`Inserted ${products.length} products.`);

    // ---------------------------------------------------------
    // 3. ORDERS COLLECTION
    // ---------------------------------------------------------
    const orders = [
      {
        orderNumber: "ORD-1001",
        userId: users[0]._id, // Aarav
        items: [
          { productId: products[0]._id, quantity: 1, price: 3500 },
          { productId: products[3]._id, quantity: 2, price: 650 },
        ],
        status: "delivered",
        paymentMethod: "UPI",
        orderDate: new Date("2025-07-01"),
      },
      {
        orderNumber: "ORD-1002",
        userId: users[1]._id, // Priya
        items: [
          { productId: products[2]._id, quantity: 1, price: 7500 },
          { productId: products[7]._id, quantity: 1, price: 1500 },
        ],
        status: "delivered",
        paymentMethod: "Card",
        orderDate: new Date("2025-07-03"),
      },
      {
        orderNumber: "ORD-1003",
        userId: users[0]._id, // Aarav
        items: [{ productId: products[6]._id, quantity: 3, price: 799 }],
        status: "pending",
        paymentMethod: "COD",
        orderDate: new Date("2025-07-05"),
      },
      {
        orderNumber: "ORD-1004",
        userId: users[3]._id, // Sneha
        items: [
          { productId: products[9]._id, quantity: 1, price: 18500 },
          { productId: products[8]._id, quantity: 1, price: 2200 },
        ],
        status: "delivered",
        paymentMethod: "Card",
        orderDate: new Date("2025-07-06"),
      },
      {
        orderNumber: "ORD-1005",
        userId: users[4]._id, // Kabir
        items: [
          { productId: products[1]._id, quantity: 2, price: 1200 },
          { productId: products[5]._id, quantity: 1, price: 1800 },
        ],
        status: "cancelled",
        paymentMethod: "UPI",
        orderDate: new Date("2025-07-08"),
      },
      {
        orderNumber: "ORD-1006",
        userId: users[5]._id, // Ananya
        items: [
          { productId: products[4]._id, quantity: 1, price: 500 },
          { productId: products[3]._id, quantity: 1, price: 650 },
        ],
        status: "delivered",
        paymentMethod: "UPI",
        orderDate: new Date("2025-07-10"),
      },
      {
        orderNumber: "ORD-1007",
        userId: users[1]._id, // Priya
        items: [{ productId: products[0]._id, quantity: 1, price: 3500 }],
        status: "delivered",
        paymentMethod: "Card",
        orderDate: new Date("2025-07-12"),
      },
      {
        orderNumber: "ORD-1008",
        userId: users[7]._id, // Meera
        items: [
          { productId: products[7]._id, quantity: 2, price: 1500 },
          { productId: products[1]._id, quantity: 1, price: 1200 },
        ],
        status: "pending",
        paymentMethod: "UPI",
        orderDate: new Date("2025-07-14"),
      },
      {
        orderNumber: "ORD-1009",
        userId: users[8]._id, // Dev
        items: [
          { productId: products[0]._id, quantity: 1, price: 3500 },
          { productId: products[9]._id, quantity: 1, price: 18500 },
        ],
        status: "delivered",
        paymentMethod: "Card",
        orderDate: new Date("2025-07-15"),
      },
      {
        orderNumber: "ORD-1010",
        userId: users[9]._id, // Neha
        items: [
          { productId: products[2]._id, quantity: 1, price: 7500 },
          { productId: products[4]._id, quantity: 2, price: 500 },
        ],
        status: "delivered",
        paymentMethod: "UPI",
        orderDate: new Date("2025-07-18"),
      },
      {
        orderNumber: "ORD-1011",
        userId: users[2]._id, // Rohan
        items: [{ productId: products[6]._id, quantity: 1, price: 799 }],
        status: "cancelled",
        paymentMethod: "COD",
        orderDate: new Date("2025-07-19"),
      },
      {
        orderNumber: "ORD-1012",
        userId: users[4]._id, // Kabir
        items: [
          { productId: products[8]._id, quantity: 1, price: 2200 },
          { productId: products[3]._id, quantity: 1, price: 650 },
        ],
        status: "delivered",
        paymentMethod: "UPI",
        orderDate: new Date("2025-07-20"),
      },
    ];

    await db.collection("orders").insertMany(orders);
    console.log(`Inserted ${orders.length} orders.`);

    console.log("\n==========================================");
    console.log("Seeding complete!");
    console.log(`Database   : ${DB_NAME}`);
    console.log("Collections: users, products, orders");
    console.log("Open MongoDB Compass and connect to:");
    console.log(`  ${MONGO_URI}`);
    console.log("==========================================");
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

seedDatabase();
