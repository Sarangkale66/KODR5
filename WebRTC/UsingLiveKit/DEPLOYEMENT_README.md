# LiveKit Video Call Deploy Guide (Super Easy — Beginners & MERN Students)

Yeh guide bilkul **simple aur bare-minimum** rakhi gayi hai taaki agar aapko sirf **MERN Stack** (React + Node/Express) aata hai, tab bhi aap aasani se apna project **GitHub** aur **Excloud VPS** par live chala sakein!

---

## 🎯 Hum Kya Karne Wale Hain? (4 Simple Baatein)

1. **Sirf LiveKit (SFU)** ko **Docker** me chalayenge *(jaise local me chalaya tha)*.
2. **Backend (Node/Express)** ko **bina Docker ke** seedha server par chalayenge.
3. **React Frontend** ka `npm run build` karke (`dist` folder) uski files ko **Backend ke `public` folder** me copy karenge — taaki Backend hi aapki React website bhi dikhaye!
4. **Caddy** lagayenge taaki website par **`https://`** (lock icon) aa jaye — kyunki bina `https://` ke browser Camera aur Mic chalne nahi deta!

---

# PART 1: Apne Laptop Par Code Ready Karein & GitHub Par Daalein

Aapke laptop par already `UsingLiveKit` folder hai jo aapne [README.md](README.md) se banaya tha. Usme bas **4 chote changes** karne hain:

### 1. `UsingLiveKit/livekit.yaml` naam ki ek nayi file banayein

Apne main `UsingLiveKit` folder me **`livekit.yaml`** banayein aur yeh paste karein:

```yaml
port: 7880
bind_addresses:
  - "0.0.0.0"

rtc:
  tcp_port: 7881
  udp_port: 7882
  use_external_ip: true

keys:
  devkey: "my_super_secret_livekit_key_12345678"
```
*(Yeh file LiveKit ko batati hai ki server par apna Public IP khud dhoondh kar video/audio bhejna hai.)*

---

### 2. `UsingLiveKit/docker-compose.yml` update karein

Apni `docker-compose.yml` file ka purana code hatakar yeh paste karein:

```yaml
services:
  livekit:
    image: livekit/livekit-server:latest
    command: --config /etc/livekit.yaml
    network_mode: host
    restart: unless-stopped
    volumes:
      - ./livekit.yaml:/etc/livekit.yaml:ro
```

---

### 3. `backend/server.js` update karein (React ke `public` folder ko serve karne ke liye)

Apni `backend/server.js` file ko neeche diye code se replace karein *(yeh bilkul wahi MERN code hai, bas `public` folder serve karne ki 4 lines add ki hain)*:

```javascript
const express = require('express');
const cors = require('cors');
const path = require('path');
const { AccessToken } = require('livekit-server-sdk');

const app = express();
const PORT = 5000;

// Yeh dono keys livekit.yaml se match honi chahiye
const LIVEKIT_API_KEY = 'devkey';
const LIVEKIT_API_SECRET = 'my_super_secret_livekit_key_12345678';

app.use(cors());
app.use(express.json());

// 1. Backend ke "public" folder se React website dikhao
const publicFolder = path.join(__dirname, 'public');
app.use(express.static(publicFolder));

// 2. Token banane wala API (same as before)
app.post('/get-token', async (req, res) => {
  try {
    const { roomName, participantName, role } = req.body;

    if (!roomName || !participantName) {
      return res.status(400).json({ error: 'roomName and participantName are required' });
    }

    const userRole = role === 'host' ? 'host' : 'student';

    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: participantName,
      name: `${participantName} (${userRole})`,
      metadata: JSON.stringify({ role: userRole }),
    });

    token.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      roomAdmin: userRole === 'host',
    });

    const jwt = await token.toJwt();
    res.json({ token: jwt });
  } catch (error) {
    console.error('Error creating token:', error);
    res.status(500).json({ error: 'Failed to generate token' });
  }
});

// 3. Kisi bhi page par React ki index.html dikhao
app.use((req, res) => {
  res.sendFile(path.join(publicFolder, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
```

---

### 4. `frontend/src/App.jsx` me sirf 2 lines badlein

`frontend/src/App.jsx` file kholein. Upar lines 6–7 par jahan `localhost` likha hai:

**Purana:**
```jsx
const LIVEKIT_URL = 'ws://localhost:7880';
const BACKEND_URL = 'http://localhost:5000';
```

**Naya (sirf yeh 2 lines badlein):**
```jsx
const LIVEKIT_URL = `wss://${window.location.host}`;
const BACKEND_URL = '';
```
*(Ab `localhost` ki jagah jo bhi website URL browser me khulega, React apne aap usi par connect ho jayega!)*

---

### 5. `.gitignore` banayein aur GitHub par Upload karein

`UsingLiveKit/.gitignore` file banayein taaki `node_modules` GitHub par upload na ho:

```text
node_modules
frontend/dist
backend/public
.ssh
```

Ab [GitHub.com](https://github.com) par ek nayi **Repository** banayein (naam **`livekit-app`** rakhein), aur apne `UsingLiveKit` folder ke terminal me yeh commands chalayein:

```bash
git init
git add .
git commit -m "ready for deploy"
git branch -M main
git remote add origin https://github.com/<APKA-GITHUB-USERNAME>/livekit-app.git
git push -u origin main
```

---

# PART 2: SSH Key Banayein & Excloud VPS Setup Karein

### Step 2.1: Apne Laptop Ke `.ssh` Folder Me Public & Private SSH Key Banayein

Apne laptop par usi **`UsingLiveKit`** folder ke terminal (**Git Bash** / **Mac/Linux Terminal**) me yeh commands chalayein:

```bash
mkdir -p .ssh
ssh-keygen -t ed25519 -f ./.ssh/excloud_key
```
*(Bas **2 baar `Enter`** dabate jayein — password khali chhod dein!)*

Isse aapke `.ssh` folder me **2 files** ban jayengi:
- **`excloud_key`** &rarr; **Private Key** *(Taale ki chabi — yeh sirf aapke laptop me rahegi, kisi ko share nahi karni!)*
- **`excloud_key.pub`** &rarr; **Public Key** *(Taala — isko hum Excloud server par lagayenge!)*

Ab apni **Public Key** screen par dekhne ke liye yeh chalayein aur poori line copy kar lein:
```bash
cat ./.ssh/excloud_key.pub
```
*(Note: Agar aap Windows PowerShell use kar rahe hain toh `type .\.ssh\excloud_key.pub` chalayein.)*

---

### Step 2.2: Apni Public SSH Key Excloud Par Import Karein & Instance Banayein

1. **Excloud** dashboard par jayein aur **SSH Keys** section me apni copy ki hui **Public Key (`excloud_key.pub`)** ko **Import / Add** kar lein.
2. Ab **Instances / Compute** me jaakar ek naya **Ubuntu 24.04** server (VPS) create karein (**2 GB RAM** wala select karein).
3. Instance banate waqt **SSH Key** wale option me apni wahi **imported SSH Key** select karein aur instance launch kar dein.
4. Instance launch hone ke baad uska **Public IP** copy kar lein (example: `13.232.147.216`).

---

### Step 2.3: Security Group Me 5 Ports Kholein

Ab Excloud ke **Security Group / Firewall** section me jayein aur apne instance ke Security Group me yeh **5 Inbound Ports** add karein:

| Port | Protocol | Kyu? |
| :--- | :--- | :--- |
| `22` | TCP | Terminal connect karne ke liye |
| `80` | TCP | Free SSL certificate ke liye |
| `443` | TCP | Website `https://` par chalane ke liye |
| `7881` | TCP | Video/Audio backup ke liye |
| `7882` | **UDP** | Live Video aur Audio ke liye *(Dhyan rahe: **UDP** select karna hai, TCP nahi!)* |

---

# PART 3: VPS Terminal Me Deploy Karein (Copy-Paste Steps)

### Step 1: Apni Private SSH Key Se VPS Me Login Karein

Apne laptop ke usi **`UsingLiveKit`** folder ke **Git Bash / Terminal** me yeh command chalayein:
```bash
ssh -i ./.ssh/excloud_key ubuntu@<APKA-VPS-IP>
```
*(Agar Windows PowerShell use kar rahe hain toh `ssh -i .\.ssh\excloud_key ubuntu@<APKA-VPS-IP>` chalayein. Agar Excloud par user `root` ho toh `ubuntu` ki jagah `root` likhein.)*

Pehli baar poochega `Are you sure you want to continue connecting (yes/no)?` &rarr; **`yes`** likh kar `Enter` dabayein. Ab aap VPS ke andar aa chuke hain! 🎉

---

### Step 2: Server par Software Install karein (Bas Copy-Paste Karein)

**1. Docker Install karein (sirf LiveKit SFU ke liye):**
```bash
sudo apt-get update -y
sudo apt-get install -y docker.io docker-compose-v2 git curl gnupg debian-keyring debian-archive-keyring apt-transport-https
```

**2. Node.js aur PM2 Install karein (Backend chalane ke liye — bina Docker):**
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2
```
*(PM2 aapke Node backend ko background me chalu rakhta hai, bhale hi aap terminal band kar dein!)*

**3. Caddy Install karein (Free `https://` lock icon ke liye):**
```bash
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg --yes
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt-get update -y
sudo apt-get install -y caddy
```

---

### Step 3: GitHub Se Apna Code Download Karein

```bash
cd ~
git clone https://github.com/<APKA-GITHUB-USERNAME>/livekit-app.git
cd livekit-app
```

---

### Step 4: LiveKit (SFU) Ko Docker Me Start Karein

```bash
sudo docker compose up -d
```

Check karein ki LiveKit chal raha hai:
```bash
sudo docker ps
```

---

### Step 5: React Build (`dist`) Banayein & Backend ke `public` Folder Me Copy Karein

Ab React frontend ko build karke uski files Backend ko denge:

```bash
cd ~/livekit-app/frontend
npm install
npm run build
```

Ab `dist` folder ka saara saman **Backend ke `public` folder** me copy karein:

```bash
mkdir -p ../backend/public
cp -r dist/* ../backend/public/
```

---

### Step 6: Backend Ko Bina Docker Ke Start Karein

```bash
cd ~/livekit-app/backend
npm install
pm2 start server.js --name backend
```

Check karein ki backend `online` hai:
```bash
pm2 status
```

---

### Step 7: Website Ko `https://` Par Chalu Karein (Caddy)

Har IP ke liye ek free domain naam hota hai!  
Bas apne VPS IP ke dots (`.`) ki jagah dash (`-`) laga dein aur aage `.sslip.io` jod dein:
- Example IP: `13.232.147.216` &rarr; Free Domain: **`13-232-147-216.sslip.io`**

1. Caddy ki config file kholein:
   ```bash
   sudo nano /etc/caddy/Caddyfile
   ```

2. File ke andar jo bhi pehle se likha hai use poora hata dein *(Shortcut: `Ctrl + K` dabate rahein jab tak file poori khaali na ho jaye)*, aur phir yeh **9 lines** paste karein (`13-232-147-216` ki jagah apna IP dashes ke saath likhein):
   ```text
   13-232-147-216.sslip.io {
       handle /rtc* {
           reverse_proxy 127.0.0.1:7880
       }

       handle {
           reverse_proxy 127.0.0.1:5000
       }
   }
   ```
   *(Yeh kya karta hai? Agar URL `/rtc` hai toh LiveKit Docker ko bhejta hai, baaki sab Node Backend `5000` ko bhejta hai!)*

3. Save & Exit karne ke liye dabayein: **`Ctrl + O`**, phir **`Enter`**, phir **`Ctrl + X`**.

4. Caddy restart karein:
   ```bash
   sudo systemctl restart caddy
   ```

---

# PART 4: Browser Me Live Video Call Test Karein! 🎉

5–10 seconds wait karein taaki Caddy free SSL certificate le aaye. Phir:

1. Apne laptop ke browser me kholein:  
   **`https://<APKA-IP-DASHES-KE-SAATH>.sslip.io`**
   - Name: `Teacher` | Room: `class-1` | Role: `Host` &rarr; **Join Room** &rarr; Camera/Mic **Allow** karein.
2. Apne phone par ya laptop ke doosre tab me **same URL** kholein:
   - Name: `Student1` *(alag naam likhna zaroori hai)* | Room: `class-1` | Role: `Student` &rarr; **Join Room** &rarr; Camera/Mic **Allow** karein.

Dono screens par live audio aur video chal jayega! 🚀

---

## 🆘 Choti-Moti Problems & Unka Solution

- **Camera/Mic ka popup nahi aa raha?**  
  Check karein URL `https://` se start ho raha hai (`http://` par browser camera band kar deta hai).
- **Room join ho gaya par video black hai?**  
  Excloud Firewall me **`7882 UDP`** port open check karein!
- **Website nahi khul rahi?**  
  VPS par check karein: `pm2 status` (`online` hona chahiye) aur `sudo docker ps` (`livekit` `Up` hona chahiye).
