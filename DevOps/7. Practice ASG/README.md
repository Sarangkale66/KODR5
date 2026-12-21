# E-Commerce App (Local Setup)

Is folder me ek **Express.js E-Commerce Application** hai jisme:
- `GET /` — E-Commerce Storefront UI (server ka hostname aur cart dikhata hai)
- `GET /health` — Health check endpoint (`200 OK`)
- `GET /api/products` — Products JSON API
- `GET /stress?seconds=120` — `child_process.spawn` se CPU stress route

---

## Option 1: Docker Se Locally Run Karein (Recommended)

### Step 1: Docker Image Build Karein
```bash
docker build -t ecommerce-asg-app .
```

### Step 2: Container Run Karein
```bash
docker run -d --name ecommerce-app -p 3000:3000 ecommerce-asg-app
```

---

## Option 2: Node.js Se Directly Run Karein

```bash
npm install
npm start
```

---

## Verify Karein

1. Browser me open karein:
   ```text
   http://localhost:3000
   ```
2. Endpoints check karein:
   ```bash
   curl http://localhost:3000/health
   curl http://localhost:3000/api/products
   curl "http://localhost:3000/stress?seconds=10"
   ```

---

## Useful Docker Commands

```bash
docker ps
docker logs -f ecommerce-app
docker stop ecommerce-app
docker rm ecommerce-app
```
