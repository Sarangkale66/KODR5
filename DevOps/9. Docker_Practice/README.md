# Docker Practice (Beginner Step-by-Step Copy-Paste Guide)

> **Bilkul Beginner-Friendly Guide:**  
> Is folder me `frontend/` aur `backend/` ka app code pehle se maujood hai.  
> Ab aap **neeche diye gaye Steps 1 se 8 tak seedha copy-paste** karke sabhi **6 Docker services** (`Caddy`, `Frontend`, `Backend`, `MongoDB`, `Redis`, `SFU`) banana aur chalana seekhenge!

Pehle **`explain.excalidraw`** open karein taaki aapko poora diagram dikh jaye.

---

## 1. Yeh 6 Services Kya Karti Hain? (Asaan Example)

| # | Service | Container Name | Simple Kaam |
| :--- | :--- | :--- | :--- |
| **1** | **Caddy** | `caddy-proxy` | **Main Gate / Traffic Police** (`http://localhost`). Saari browser requests yahan aati hain. |
| **2** | **Frontend** | `frontend-app` | **React Website** jo browser me dikhti hai. |
| **3** | **Backend** | `backend-api` | **Manager / API** (`:5000`) — Rooms banata hai aur Video Call token deta hai. |
| **4** | **MongoDB** | `mongodb` | **Permanent Register** — Rooms yahan hamesha save rehte hain. |
| **5** | **Redis** | `redis` | **Fast Notepad (Cache)** — Rooms list fast dikhata hai aur SFU state rakhta hai. |
| **6** | **SFU** | `sfu-media` | **Video Call Tower (LiveKit)** — Live camera/mic ek se sabko bhejta hai. |

---

## 2. Step-by-Step Copy-Paste Setup

### Step 1: `frontend/` Ki Docker Files Banayein

1. **`frontend/.dockerignore`** file banayein aur paste karein:
```dockerignore
node_modules
dist
.env
```
- *Kyun?* `node_modules` aur purana `dist` container me copy nahi karna, Docker andar fresh build karega.

2. **`frontend/Dockerfile`** file banayein aur paste karein:
```dockerfile
# Stage 1: React app build karo (Kitchen)
FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
RUN npm run build

# Stage 2: Sirf 'dist' folder Nginx se serve karo (Clean Plate)
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```
- **Nayi Cheez (Multi-Stage Build):** Stage 1 (`builder`) me React build hota hai, aur Stage 2 (`nginx:alpine`) me `COPY --from=builder` se sirf chhota `dist` folder rakha jata hai taaki image bahut halki bane!

---

### Step 2: `backend/` Ki Docker Files Banayein

1. **`backend/.dockerignore`** file banayein aur paste karein:
```dockerignore
node_modules
.env
```

2. **`backend/Dockerfile`** file banayein aur paste karein:
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY src ./src
EXPOSE 5000
CMD ["npm", "start"]
```
- `COPY package.json ./` pehle isliye karte hain taaki jab tak package change na ho, Docker cache se fast build kare.
- `--omit=dev` sirf production packages install karta hai.

---

### Step 3: `sfu/` (Video Call Server) Ki Files Banayein

1. **`sfu/.dockerignore`** file banayein aur paste karein:
```dockerignore
node_modules
.env
```

2. **`sfu/livekit.yaml`** file banayein aur paste karein:
```yaml
port: 7880
log_level: info
rtc:
  port_range_start: 40000
  port_range_end: 40010
  tcp_port: 7881
  node_ip: 127.0.0.1
  use_external_ip: false
redis:
  address: redis:6379
keys:
  devkey: secret_livekit_key_1234567890123456
```
- Yahan `redis.address: redis:6379` likha hai taaki SFU seedha **Redis container** se jud sake.
- `node_ip: 127.0.0.1` local computer par video call test karne ke liye zaroori hai.

3. **`sfu/Dockerfile`** file banayein aur paste karein:
```dockerfile
FROM livekit/livekit-server:latest
COPY livekit.yaml /etc/livekit.yaml
EXPOSE 7880 7881 40000-40010/udp
CMD ["--config", "/etc/livekit.yaml"]
```

---

### Step 4: Root `.env` File Banayein

Project ke main folder (`9. Docker_Practice/.env`) me paste karein *(bina quotes `"` lagaye!)*:

```env
PORT=5000
MONGO_URI=mongodb://mongodb:27017/appdb
REDIS_URL=redis://redis:6379
SFU_URL=http://sfu:7880
LIVEKIT_API_KEY=devkey
LIVEKIT_API_SECRET=secret_livekit_key_1234567890123456
```
- **Golden Rule:** Containers ke andar **`localhost` mat likho**! `mongodb`, `redis`, aur `sfu` container/service names likhne se Docker network khud unhe dhoond leta hai.

---

### Step 5: Root `Caddyfile` Banayein

Project ke main folder (`9. Docker_Practice/Caddyfile`) me paste karein:

```caddyfile
:80 {
  handle /api/* {
    reverse_proxy backend:5000
  }

  handle_path /sfu/* {
    reverse_proxy sfu:7880
  }

  handle {
    reverse_proxy frontend:80
  }
}
```
- **`handle /api/*`** → `/api/...` wali requests **`backend:5000`** ko bhejo.
- **`handle_path /sfu/*`** → `/sfu` hata kar video call signal **`sfu:7880`** ko bhejo.
- **`handle`** → Baaki saari requests (`http://localhost/`) **`frontend:80`** ko bhejo.

---

### Step 6: Root `docker-compose.yml` Banayein

Project ke main folder (`9. Docker_Practice/docker-compose.yml`) me paste karein:

```yaml
services:
  caddy:
    image: caddy:2-alpine
    container_name: caddy-proxy
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    depends_on:
      - frontend
      - backend
      - sfu
    networks:
      - app-network
    restart: unless-stopped

  frontend:
    build: ./frontend
    container_name: frontend-app
    networks:
      - app-network
    restart: unless-stopped

  backend:
    build: ./backend
    container_name: backend-api
    env_file:
      - .env
    depends_on:
      - mongodb
      - redis
      - sfu
    networks:
      - app-network
    restart: unless-stopped

  mongodb:
    image: mongo:7
    container_name: mongodb
    volumes:
      - mongo_data:/data/db
      - mongo_config:/data/configdb
    networks:
      - app-network
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    container_name: redis
    command: ["redis-server", "--appendonly", "yes"]
    volumes:
      - redis_data:/data
    networks:
      - app-network
    restart: unless-stopped

  sfu:
    build: ./sfu
    container_name: sfu-media
    ports:
      - "7881:7881"
      - "40000-40010:40000-40010/udp"
      - "40000-40010:40000-40010/tcp"
    depends_on:
      - redis
    networks:
      - app-network
    restart: unless-stopped

networks:
  app-network:
    driver: bridge

volumes:
  caddy_data:
  caddy_config:
  mongo_data:
  mongo_config:
  redis_data:
```

#### `docker-compose.yml` Ki Nayi Settings Jo Aapne Pehle Nahi Dekhi Thin:
1. **`restart: unless-stopped`** *(Line 18)*  
   - Agar app crash ho ya aapka computer/Docker restart ho, toh container **khud wapas chalu ho jayega** — jab tak aap khud `docker compose stop` / `down` na karein.
   - *(3 options hote hain: `no`, `always`, `unless-stopped`.)*
2. **`:ro` (`./Caddyfile:/etc/caddy/Caddyfile:ro`)**  
   - `:ro` = **Read-Only**. Container aapke laptop ki `Caddyfile` sirf padh sakta hai, usmein koi badlav nahi kar sakta.
3. **`command: ["redis-server", "--appendonly", "yes"]`**  
   - Redis ki default startup command badal kar disk persistence (`--appendonly yes`) on karta hai.
4. **Bina `ports:` wali services (`frontend`, `backend`, `mongodb`, `redis`)**  
   - Inko bahar expose nahi kiya gaya hai (security!). Bahar se sirf **Caddy (`80, 443`)** aur **SFU (`7881, 40000-40010`)** khule hain.
5. **Port Range + `/udp` (`"40000-40010:40000-40010/udp"`)**  
   - Live video/audio packets tez bhejne ke liye UDP ports ka poora range open karta hai.

---

### Step 7: Run & Verify Karein!

Terminal me `9. Docker_Practice` folder ke andar yeh commands chalayein:

```bash
# 1. Sabhi 6 containers build aur start karein
docker compose up -d --build

# 2. Check karein sabhi 6 containers Up hain
docker compose ps
```

#### Browser Me Video Call Test Karein:
1. Chrome/Edge me **2 tabs** me open karein: `http://localhost/`
2. Upar 4 cards **GREEN (`connected`)** dikhenge (`Backend API`, `MongoDB`, `Redis`, `SFU Media Server`).
3. Ek room banayein (e.g. `batch-1`) aur dono tabs me **Join Video Call** click karein (ek hi laptop par Tab 2 me **Share Screen** try karein!).

#### Terminal Se Test Karein (`curl` — Windows me `curl.exe`):
```bash
# Health check
curl http://localhost/api/health

# Rooms check (1st call: "mongodb", 2nd call: "redis-cache")
curl http://localhost/api/rooms
curl http://localhost/api/rooms

# Security check: MongoDB bahar se band hona chahiye (Connection refused aayega)
curl http://localhost:27017
```

#### Band Karne Ke Commands:
```bash
# Containers band + delete karo (MongoDB aur Redis data SAFE rahega)
docker compose down

# Agar DB aur Redis data bhi delete karna ho
docker compose down -v
```

---

### Step 8: 5 Chhote Practice Tasks (Copy-Paste Karke Seekho!)

1. **Docker DNS Test:** Backend ke andar se `mongodb` aur `redis` ko naam se ping karo:
   ```bash
   docker exec -it backend-api ping -c 2 mongodb
   docker exec -it backend-api ping -c 2 redis
   ```
2. **Live Logs Dekho:**
   ```bash
   docker compose logs -f backend
   ```
3. **Persistence Check:** Room banao ➔ `docker compose down` chalao ➔ phir `docker compose up -d` chalao ➔ refresh karke dekho room abhi bhi save hai!
4. **Redis Cache Dekho:** `curl http://localhost/api/rooms` 2 baar chalao — pehli baar `"mongodb"` aur doosri baar `"redis-cache"` aayega.
5. **Single Service Rebuild:** `frontend/src/App.jsx` me heading change karke sirf frontend rebuild karo:
   ```bash
   docker compose up -d --build frontend
   ```
