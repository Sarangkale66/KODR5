# AWS Auto Scaling Group (ASG) + Load Balancer (ALB) — Beginner Guide

Is guide mein hum **AWS Console (Web UI)** se **Public Subnets** me ek **bare-minimum Node.js server** deploy karenge:
- **Application Load Balancer (ALB):** Traffic ko multiple EC2 instances me divide karega.
- **Auto Scaling Group (ASG):** CPU load badhne par automatic naye EC2 launch karega aur load kam hone par delete karega.

> **Note:** Is guide me **Default VPC** aur **Public Subnets** use honge (koi VPC setup ya private subnet nahi).

---

## 1. Architecture Diagram

```text
                  [ Internet / Browser ]
                            │
                        (Port 80)
                            ▼
          ┌───────────────────────────────────┐
          │   Application Load Balancer (ALB) │
          │   SG: alb-sg (Port 80 Open)       │
          └─────────────────┬─────────────────┘
                            │ (Port 3000)
                            ▼
          ┌───────────────────────────────────┐
          │   Target Group: nodejs-tg         │
          │   Health Check: /health (200 OK)  │
          └────────┬─────────────────┬────────┘
                   │                 │
     ┌─────────────▼─────────────────▼─────────────┐
     │ Auto Scaling Group (Public Subnets: 2 AZs)  │
     │ Min: 1  |  Desired: 2  |  Max: 4            │
     │ SG: nodejs-asg-sg (Port 3000 from alb-sg)   │
     │                                             │
     │  [ EC2 #1 :3000 ]       [ EC2 #2 :3000 ]    │
     └─────────────────────┬───────────────────────┘
                           │ (CPU > 50%)
                           ▼
             Auto Scale Out ➔ Launches EC2 #3, #4
```

---

## 2. Step-by-Step AWS Console Setup

### Step 1: Create 2 Security Groups

#### A. `alb-sg` (Load Balancer ke liye)
1. **AWS Console** ➔ Region select karein (e.g. `ap-northeast-2` Seoul ya `ap-south-1` Mumbai).
2. Search **EC2** ➔ Left menu me **Security Groups** ➔ **Create security group**.
3. **Name:** `alb-sg` | **Description:** `Allow HTTP to ALB` | **VPC:** Default VPC.
4. **Inbound rule:** Click **Add rule** ➔ Type: `HTTP` | Port: `80` | Source: `Anywhere-IPv4 (0.0.0.0/0)`.
5. Click **Create security group**.

#### B. `nodejs-asg-sg` (EC2 Instances ke liye)
1. Wapas click **Create security group**.
2. **Name:** `nodejs-asg-sg` | **Description:** `Allow port 3000 from ALB` | **VPC:** Default VPC.
3. **Inbound rules:**
   - **Rule 1:** Type: `Custom TCP` | Port range: `3000` | Source: **Custom** ➔ **`alb-sg`** select karein.
   - **Rule 2:** Type: `SSH` | Port: `22` | Source: `0.0.0.0/0` *(optional, debugging ke liye)*.
4. Click **Create security group**.

---

### Step 2: Create Target Group (`nodejs-tg`)

1. EC2 Left menu ➔ **Load Balancing** ➔ **Target Groups** ➔ **Create target group**.
2. **Basic configuration:**
   - **Target type:** `Instances`
   - **Target group name:** `nodejs-tg`
   - **Protocol:** `HTTP` | **Port:** `3000`
   - **VPC:** Default VPC
3. **Health checks:**
   - **Health check protocol:** `HTTP`
   - **Health check path:** `/health`
   - Expand **Advanced health check settings**:
     - **Healthy threshold:** `2`
     - **Unhealthy threshold:** `2`
     - **Timeout:** `5`
     - **Interval:** `10`
4. Click **Next** ➔ **Register targets** page par kuch select **mat** karein ➔ Click **Create target group**.

---

### Step 3: Create Application Load Balancer (`nodejs-alb`)

1. EC2 Left menu ➔ **Load Balancers** ➔ **Create load balancer** ➔ **Application Load Balancer** ➔ **Create**.
2. **Basic configuration:**
   - **Load balancer name:** `nodejs-alb`
   - **Scheme:** `Internet-facing`
   - **IP address type:** `IPv4`
3. **Network mapping:**
   - **VPC:** Default VPC
   - **Availability Zones:** Kam se kam **2 Public Subnets** select karein (e.g. `2a` aur `2b`).
4. **Security groups:**
   - Default SG remove (❌) karein aur **`alb-sg`** select karein.
5. **Listeners and routing:**
   - **Protocol:** `HTTP` | **Port:** `80`
   - **Default action:** **Forward to** ➔ **`nodejs-tg`**.
6. Click **Create load balancer**.
7. **DNS name** copy kar lein (e.g. `nodejs-alb-xxxx.elb.amazonaws.com`).

---

### Step 4: Create Launch Template (`nodejs-lt`)

1. EC2 Left menu ➔ **Instances** ➔ **Launch Templates** ➔ **Create launch template**.
2. **Name & Description:**
   - **Launch template name:** `nodejs-lt`
   - **Auto Scaling guidance:** Checkbox ✅ tick karein.
3. **AMI (OS):** **Ubuntu** ➔ `Ubuntu Server 24.04 LTS` (64-bit x86).
4. **Instance type:** `t3.micro` (Free tier).
5. **Key pair:** Apna existing key pair select karein (ya *Don't include*).
6. **Network settings (Bahut Zaroori):**
   - **Firewall (security groups):** Select existing ➔ **`nodejs-asg-sg`**.
   - Expand **Advanced network configuration** ➔ Add network interface ➔  **Auto-assign public IP:** **`Enable`** select karein *(taaki EC2 ko internet mile aur Node.js install ho sake)*.
   - *(Subnet yahan empty chhodein — subnet Step 5 me select karenge).*
7. **Advanced details:**
   - **Detailed CloudWatch monitoring:** **`Enable`** *(optional, 1-min metrics so scaling triggers in ~3-4 min instead of 15 min)*.
   - **User data:** Neeche scroll karke **User data** box me ye script paste karein:

```bash
#!/bin/bash
apt-get update -y
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs stress

mkdir -p /home/ubuntu/app
cd /home/ubuntu/app

cat << 'EOF' > package.json
{
  "name": "asg-demo",
  "version": "1.0.0",
  "main": "server.js",
  "dependencies": {
    "express": "^4.19.2"
  }
}
EOF

npm install

cat << 'EOF' > server.js
const express = require("express");
const os = require("os");
const { spawn } = require("child_process");

const app = express();
const PORT = 3000;

// 1. Health check route for Load Balancer
app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", host: os.hostname() });
});

// 2. Home route showing which EC2 handled the request
app.get("/", (req, res) => {
  res.send(`
    <h1>AWS Auto Scaling Live</h1>
    <p><b>Handled by EC2 Host:</b> ${os.hostname()}</p>
    <p>Refresh (F5) to see Load Balancer switch servers.</p>
    <a href="/stress?seconds=120">Start CPU Stress (120s)</a>
  `);
});

// 3. Non-blocking CPU stress route (keeps /health alive!)
app.get("/stress", (req, res) => {
  const seconds = Math.min(parseInt(req.query.seconds || "120", 10), 300);
  spawn("stress", ["--cpu", "2", "--timeout", `${seconds}s`], {
    detached: true,
    stdio: "ignore",
  }).unref();

  res.status(200).send(`CPU stress started for ${seconds}s on ${os.hostname()}`);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
EOF

chown -R ubuntu:ubuntu /home/ubuntu/app

cat << 'EOF' > /etc/systemd/system/nodejs-app.service
[Unit]
Description=Node.js ASG App
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/app
ExecStart=/usr/bin/node /home/ubuntu/app/server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable nodejs-app.service
systemctl start nodejs-app.service
```

8. Click **Create launch template**.

> **Kyu `spawn("stress", ...)` use kiya?**
> Agar JS me `while` loop chalayenge toh Node.js block ho jayega aur `/health` fail hone se ALB instance ko **Unhealthy** samajh kar delete kar dega. `stress` alag process me chalta hai, toh `/health` `200 OK` deta rehta hai aur CPU 100% jaata hai.

---

### Step 5: Create Auto Scaling Group (`nodejs-asg`)

1. EC2 Left menu ➔ **Auto Scaling** ➔ **Auto Scaling Groups** ➔ **Create Auto Scaling group**.
2. **Step 1 (Choose launch template):**
   - **Name:** `nodejs-asg`
   - **Launch template:** **`nodejs-lt`** (Version: `Default (1)`) ➔ Click **Next**.
3. **Step 2 (Choose instance launch options):**
   - **VPC:** Default VPC
   - **Availability Zones and subnets:** Wahi **2 Public Subnets** select karein (e.g. `2a` aur `2b`) ➔ Click **Next**.
4. **Step 3 (Configure advanced options):**
   - **Load balancing:** **Attach to an existing load balancer**.
   - **Target group:** **`nodejs-tg`** select karein.
   - **Health checks:** ✅ **Turn on Elastic Load Balancing health checks** tick karein.
   - **Health check grace period:** `300` seconds *(Node.js install hone ke liye 5 min safe time)* ➔ Click **Next**.
5. **Step 4 (Configure group size and scaling policies):**
   - **Desired capacity:** `2`
   - **Minimum capacity:** `1`
   - **Maximum capacity:** `4`
   - **Automatic scaling:** Select **Target tracking scaling policy**:
     - **Policy name:** `CPU-50`
     - **Metric type:** `Average CPU utilization`
     - **Target value:** `50`
     - **Instance warmup:** `120` seconds
   - Click **Next**.
6. **Step 5 & 6 (Tags):**
   - Click **Add tag** ➔ Key: `Name`, Value: `NodeJS-ASG-Worker`.
   - Click **Next** ➔ **Create Auto Scaling group**.

---

## 3. Live Demonstration

### Test 1: Load Balancing Check
1. **2-3 minute** wait karein jab tak **Target Groups ➔ `nodejs-tg` ➔ Targets** me dono EC2 **`Healthy`** na dikh jayein.
2. Browser me open karein:
   - `http://<YOUR-ALB-DNS>/health` ➔ `{"status":"ok","host":"ip-..."}` dikhega.
   - `http://<YOUR-ALB-DNS>/` ➔ **Handled by EC2 Host** dikhega.
3. **`F5` (Refresh)** 3-4 baar dabayein ➔ **Host name switch hota dikhega** (Round Robin).

### Test 2: Auto Scale Out (CPU > 50%)
Browser me **Start CPU Stress (120s)** link par 2-3 baar click karein (ya PowerShell me run karein):

```powershell
1..4 | ForEach-Object { curl.exe -s "http://<YOUR-ALB-DNS>/stress?seconds=180" }
```

1. **EC2 ➔ Auto Scaling Groups ➔ `nodejs-asg` ➔ Activity tab** kholein.
2. 2-4 minute me CloudWatch Alarm trigger hoga aur ASG **3rd / 4th instance** automatic launch karega.
3. **EC2 ➔ Instances** me naye `NodeJS-ASG-Worker` instances `Running` dikhenge aur `nodejs-tg` me `Healthy` ho jayenge.

### Test 3: Auto Scale In (Traffic Kam Hone Par)
1. Stress complete hone ke **5-10 minute** baad CPU wapas 50% se neeche aayega.
2. ASG automatic extra instances ko **Terminate** karke capacity wapas **2** kar dega.

---

## 4. Quick Troubleshooting

| Problem | Reason | Fix |
| --- | --- | --- |
| **Targets `Unhealthy`** | Instance abhi boot ho raha hai ya `nodejs-asg-sg` me port `3000` missing hai | 3 min wait karein; check karein port `3000` ka source `alb-sg` ho |
| **User Data failed / No Node.js** | Instance ko Public IP nahi mila | Launch Template me **Auto-assign public IP: Enable** check karein |
| **502 Bad Gateway** | Node.js service start nahi hui | EC2 me SSH karke `sudo systemctl status nodejs-app` check karein |

---

## 5. Cleanup (Bill Bachane Ke Liye — Exact Order)

1. **Auto Scaling Groups** ➔ `nodejs-asg` ➔ **Delete** (ye saare EC2 terminate kar dega).
2. **Load Balancers** ➔ `nodejs-alb` ➔ **Delete**.
3. **Target Groups** ➔ `nodejs-tg` ➔ **Delete**.
4. **Launch Templates** ➔ `nodejs-lt` ➔ **Delete**.
5. **Security Groups** ➔ `nodejs-asg-sg` aur `alb-sg` ➔ **Delete**.
