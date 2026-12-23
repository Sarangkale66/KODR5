# Docker Basics — Step by Step Guide

> Simple aur beginner-friendly guide. Is project me hum **Node.js (Express) backend + MongoDB** ko Docker se chalana seekhenge — pehle **Docker commands** se, aur last me **Docker Compose** se.

---

## 1. Docker Kya Hai? (Short Me)

- **Image**: App ka blueprint / template (jaise `node:22-alpine`, `mongo:latest`, `backend:v1`).
- **Container**: Image se chalta hua real app.
- **Volume**: Container delete hone ke baad bhi data safe rakhne ke liye.
- **Network**: Do containers ko aapas me baat karwane ke liye.
- **Port Mapping (`-p 8000:8000`)**: Apne laptop ke port ko container ke port se jodne ke liye.

---

## 2. `.dockerignore` File

Yeh batata hai ki Docker image banate waqt **kaunsi files copy nahi karni hai**.

```dockerignore
node_modules
.env
```

- `node_modules` ignore karte hain kyunki container ke andar fresh Linux `node_modules` install honge.
- `.env` ignore karte hain kyunki secrets image me nahi dalne chahiye (run karte waqt `--env-file` se denge).

---

## 3. `Dockerfile` (Image Banane Ki Recipe)

```dockerfile
# Base image (Node.js 22 on lightweight Alpine Linux)
FROM node:22-alpine

# Container ke andar working folder
WORKDIR /app

# pnpm enable aur activate karna
RUN corepack enable && corepack prepare pnpm@11.24.0 --activate

# Pehle sirf package files copy karo (caching ke liye fast)
COPY package.json pnpm-lock.yaml ./

# Packages install karo
RUN pnpm install --frozen-lockfile

# Baaki saara project code copy karo
COPY . .

# Container start hone par yeh command chalegi
CMD ["pnpm", "dev"]
```

---

## 4. Docker Commands Se Operate Karna (Step by Step)

### Step 1: Backend Image Banao
```bash
docker build -t backend:v1 .
```
- `-t backend:v1` → image ka naam (`backend`) aur tag (`v1`).
- `.` → Dockerfile isi folder me hai.

Images check karo:
```bash
docker images
```

---

### Step 2: Docker Network Banao
Backend aur MongoDB containers ek dusre ko naam se dhoond sake, iske liye ek bridge network banate hain:

```bash
docker network create prakhar-bridge
```

Networks check karo:
```bash
docker network ls
```

---

### Step 3: MongoDB Container Chalao (With Volume)
```bash
docker run -d --name prakhar-mongodb --network prakhar-bridge -v mongo_data:/data/db -v mongo_config:/data/configdb mongo:latest
```
- `-d` → background (detached mode) me chalao.
- `--name prakhar-mongodb` → container ka naam (yahi naam `.env` me use hoga).
- `--network prakhar-bridge` → same network par rakho.
- `-v mongo_data:/data/db` → database data safe rahega.

---

### Step 4: `.env` File Check Karo
```env
PORT=8000
MONGODB_URL=mongodb://prakhar-mongodb:27017/test
```

> **Important:** `--env-file` ke saath `.env` me **quotes (`"` ya `'`) mat lagana**, warna Docker quotes ko value ka part maan leta hai aur `MongoParseError` aata hai.

---

### Step 5: Backend Container Chalao

**Simple run:**
```bash
docker run --name prakhar-backend --env-file .env --network prakhar-bridge -p 8000:8000 backend:v1
```

**Live code reload ke saath (Bind Mount):**
```powershell
docker run --name prakhar-backend --env-file .\.env --network prakhar-bridge -v ./:/app -v /app/node_modules -p 8000:8000 backend:v1
```
- `-v ./:/app` → host code change karte hi container me update ho jayega (`nodemon` restart karega).
- `-v /app/node_modules` → host folder container ke `node_modules` ko overwrite nahi karega.
- `-p 8000:8000` → `localhost:8000` → container port `8000`.

---

### Step 6: API Test Karo (`curl`)

> Windows PowerShell me `curl` ki jagah `curl.exe` use karo.

```bash
# Health check
curl http://localhost:8000/health

# Create user
curl -X POST http://localhost:8000/users -H "Content-Type: application/json" -d '{"name":"Prakhar","email":"prakhar@example.com"}'

# Get all users
curl http://localhost:8000/users

# Get single user
curl http://localhost:8000/users/<USER_ID>

# Update user
curl -X PUT http://localhost:8000/users/<USER_ID> -H "Content-Type: application/json" -d '{"name":"Prakhar Updated","email":"prakhar.new@example.com"}'

# Delete user
curl -X DELETE http://localhost:8000/users/<USER_ID>
```

---

### Step 7: Useful Docker Commands (Cheat Sheet)

| Command | Kya karta hai |
| :--- | :--- |
| `docker ps` | Running containers dikhata hai |
| `docker ps -a` | Saare containers (running + stopped) dikhata hai |
| `docker logs prakhar-backend` | Container ke logs dekhne ke liye |
| `docker stop prakhar-backend` | Container band karne ke liye |
| `docker start prakhar-backend` | Band container wapas start karne ke liye |
| `docker rm prakhar-backend` | Stopped container delete karne ke liye |
| `docker rm -f prakhar-backend` | Running container force delete karne ke liye |
| `docker rmi backend:v1` | Image delete karne ke liye |
| `docker volume ls` | Saare volumes dikhata hai |
| `docker network ls` | Saare networks dikhata hai |
| `docker exec -it prakhar-backend sh` | Container ke andar terminal kholne ke liye |

---

## 5. Docker Compose (Sabse Easy Tarika!)

Itni lambi `docker run` commands baar-baar likhne ke bajay hum ek **`docker-compose.yml`** file bana dete hain. Ek command se **backend + mongodb + network + volumes** sab start ho jaate hain!

### Hamari `docker-compose.yml`

```yaml
version: "1.0"

services:
  backend:
    build: .
    container_name: prakhar-backend
    ports:
      - "3000:8000"
      - "8000:8000"
    depends_on:
      - mongodb
    env_file:
      - .env
    networks:
      - prakhar-network

  mongodb:
    image: mongo:latest
    container_name: prakhar-mongodb
    networks:
      - prakhar-network
    volumes:
      - mongo_data:/data/db
      - mongo_config:/data/configdb

networks:
  prakhar-network:
    driver: bridge

volumes:
  mongo_data:
  mongo_config:
```

**Short explanation:**
- `services:` → kaun-kaun se containers chalane hain (`backend`, `mongodb`).
- `build: .` → current folder ke `Dockerfile` se image banao.
- `depends_on:` → pehle `mongodb` start karo, phir `backend`.
- `env_file:` → `.env` ke variables container ko do.
- `networks:` → dono containers ko same network (`prakhar-network`) par rakho.
- `volumes:` → MongoDB ka data permanently save rakho.

### Docker Compose Commands

```bash
# Build karke saare containers background me start karo
docker compose up -d --build

# Running compose containers check karo
docker compose ps

# Logs dekho (live)
docker compose logs -f

# Saare containers band + remove karo (data volumes safe rahenge)
docker compose down

# Agar volumes (DB data) bhi delete karne ho
docker compose down -v
```

---

## Common Mistakes (Dhyan Rakhna!)

1. **`.env` me quotes mat lagao** → `MONGODB_URL=mongodb://prakhar-mongodb:27017/test` (bina `"` ke).
2. **Dono containers same network par hon** → warna backend ko `prakhar-mongodb` nahi milega.
3. **"name already in use" error** → purana container pehle `docker rm -f <name>` se hatao.
4. **Package add karne ke baad image rebuild karo** → `docker build -t backend:v1 .` ya `docker compose up -d --build`.
5. **Port already allocated** → koi aur container ya local app usi port (`8000`) par chal raha hai; use stop karo ya port change karo.
