# AWS Bastion Host Architecture Guide (100% AWS UI Console Setup)

Is guide mein hum step-by-step **AWS Management Console (Web UI)** ka use karke ek complete **Bastion Host (Jump Box) Architecture** create karenge. 

## 1. Architecture Diagram & Overview

```
                      [ Internet (Your Laptop) ]
                                   │
                                   │  (SSH Port 22)
                                   ▼
               [ Internet Gateway: igw-0e9134133ec7ace23 ]
                                   │
┌──────────────────────────────────┼────────────────────────────────────────────────────┐
│ VPC: my-vpc-test                 │ (CIDR: 12.3.0.0/16, Region: Seoul ap-northeast-2)  │
│                                  │                                                    │
│  ┌───────────────────────────────▼────────────┐   ┌────────────────────────────────┐  │
│  │ Public Subnet: my-test-public-subnet-a     │   │ Private Subnet: private-subnet │  │
│  │ CIDR: 12.3.1.0/24                          │   │ CIDR: 12.3.3.0/24              │  │
│  │                                            │   │                                │  │
│  │  ┌──────────────────────────────────────┐  │   │  ┌──────────────────────────┐  │  │
│  │  │  Bastion Host (Jump Box)             │  │   │  │ Private Server           │  │  │
│  │  │  OS: Ubuntu 24.04 LTS                │  │   │  │ OS: Ubuntu 24.04 LTS     │  │  │
│  │  │  Public IP : 13.124.10.181           │──┼───┼─▶│ Private IP : 12.3.3.65  │  │  │
│  │  │  Private IP: 12.3.1.74               │  │   │  │ Public IP  : NONE (Safe) │  │  │
│  │  │  SG: bastion-host-sg                 │  │   │  │ SG: private-ec2-sg       │  │  │
│  │  └──────────────────────────────────────┘  │   │  │ Service: Nginx Web Server│  │  │
│  └────────────────────────────────────────────┘   │  └───────────▲──────────────┘  │  │
│                                                   └──────────────┼─────────────────┘  │
│                                                                  │ (Outbound Only)    │
│                                                  ┌───────────────▼───────────────┐    │
│                                                  │ NAT Gateway: nat-1383a1e5063f │    │
│                                                  │ (EIP: 15.164.76.40 for apt)   │    │
│                                                  └───────────────────────────────┘    │
└───────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Project Specifications & Existing Resources

| Resource Type | Resource Name / Value | Resource ID / Details |
| :--- | :--- | :--- |
| **AWS Region** | Asia Pacific (Seoul) | `ap-northeast-2` |
| **Existing VPC** | `my-vpc-test` | `vpc-0bbc93da0b2be54ae` (IPv4 CIDR: `12.3.0.0/16`) |
| **Public Subnet** | `my-test-public-subnet-a` | `subnet-0db4ea4fd9a6dcc28` (CIDR: `12.3.1.0/24`, AZ: `ap-northeast-2a`) |
| **Private Subnet** | `my-test-private-subnet-a` | `subnet-05a0511070e6ae8bd` (CIDR: `12.3.3.0/24`, AZ: `ap-northeast-2a`) |
| **Internet Gateway**| `my-igw-test` | `igw-0e9134133ec7ace23` (Attached to `my-vpc-test`) |
| **NAT Gateway** | `my-test-nat-gateway` | `nat-1383a1e5063fa7ed3` (Elastic IP: `15.164.76.40`) |
| **Key Pair** | `test-ssh-file` | Local path: `c:\Users\saran\OneDrive\Desktop\KODR4\EC2 deployment\ec2\test-ssh-file.pem` |

---

## 3. Phase 1: AWS Console UI Setup (Exact Click-by-Click)

### Step 1: Region & VPC Verification

1. Apne web browser me [AWS Console Login](https://console.aws.amazon.com/) karein.
2. **Top Navigation Bar** par sabse right side me account name ke paas **Region dropdown** par click karein.
3. List me se **Asia Pacific (Seoul) ap-northeast-2** select karein.
4. Top Search bar me type karein `VPC` aur services me se **VPC (Isolated Cloud Resources)** par click karein.
5. Left Sidebar navigation menu me **Virtual private cloud** section ke andar **Your VPCs** par click karein.
6. VPC list me apna VPC check karein:
   - **Name:** `my-vpc-test`
   - **VPC ID:** `vpc-0bbc93da0b2be54ae`
   - **IPv4 CIDR:** `12.3.0.0/16`
   - **State:** `Available` hona chahiye.

---

### Step 2: Subnets Verification / Creation

1. VPC Dashboard ke **Left Sidebar** me **Subnets** par click karein.
2. Filter bar me apna VPC ID `vpc-0bbc93da0b2be54ae` paste karein taaki sirf aapke subnets dikhein.
3. Check karein ki neeche diye gaye 2 subnets exist karte hain:
   - **Public Subnet:** `my-test-public-subnet-a` | CIDR: `12.3.1.0/24` | AZ: `ap-northeast-2a`
   - **Private Subnet:** `my-test-private-subnet-a` | CIDR: `12.3.3.0/24` | AZ: `ap-northeast-2a`

*(Agar Subnet create karna ho toh yeh steps follow karein):*
> * Click orange button **Create subnet** (top right).
> * **VPC ID dropdown:** Select karein `my-vpc-test (vpc-0bbc93da0b2be54ae)`.
> * **Subnet settings:**
>   - **Subnet name:** `my-test-private-subnet-a`
>   - **Availability Zone:** Select `ap-northeast-2a`
>   - **IPv4 CIDR block:** `12.3.3.0/24`
> * Click orange button **Create subnet** (bottom right).

---

### Step 3: Internet Gateway (IGW) Verification

1. Left Sidebar me **Internet gateways** par click karein.
2. Check karein ki `my-igw-test` (`igw-0e9134133ec7ace23`) list me hai:
   - **State:** Green badge me **`Attached`** hona chahiye.
   - **VPC ID:** `vpc-0bbc93da0b2be54ae` likha hona chahiye.
3. *Agar state `Detached` ho:*
   - IGW select karein ➔ Top right me **Actions** button click karein ➔ **Attach to VPC** select karein ➔ apna VPC choose karke **Attach** click karein.

---

### Step 4: Route Tables & Subnet Associations

1. Left Sidebar me **Route tables** par click karein.

#### A. Public Route Table Config (`my-test-public-route-table`):
1. Table me `my-test-public-route-table` (`rtb-07189eeec979fda4b`) ke checkbox par click karein.
2. Neeche tabs me se **Routes** tab par click karein:
   - Check karein yeh 2 routes maujood hon:
     - `12.3.0.0/16` ➔ `local` (Active)
     - `0.0.0.0/0` ➔ `igw-0e9134133ec7ace23` (Active)
   - *Agar `0.0.0.0/0` nahi hai:* Click **Edit routes** ➔ Click **Add route** ➔ Destination: `0.0.0.0/0` ➔ Target dropdown me **Internet Gateway** select karein ➔ apna IGW choose karein ➔ Click **Save changes**.
3. Ab usi card me **Subnet associations** tab par click karein:
   - Click button **Edit subnet associations**.
   - Checkbox select karein: **`my-test-public-subnet-a`** (CIDR `12.3.1.0/24`).
   - Click **Save associations**.

#### B. Private Route Table Config (`my-test-private-route-table`):
1. Table me `my-test-private-route-table` (`rtb-047266ea33a950475`) select karein.
2. **Routes** tab par click karein:
   - Check karein yeh routes hon:
     - `12.3.0.0/16` ➔ `local` (Active)
     - `0.0.0.0/0` ➔ `nat-1383a1e5063fa7ed3` (Active - Outbound internet ke liye)
3. **Subnet associations** tab par click karein:
   - Click button **Edit subnet associations**.
   - Checkbox select karein: **`my-test-private-subnet-a`** (CIDR `12.3.3.0/24`).
   - Click **Save associations**.

---

### Step 5: Security Groups Creation & Inbound Rules

Hume do Security Groups chahiye:
1. **`bastion-host-sg`** (Public facing, sirf SSH allow karega)
2. **`private-ec2-sg`** (Private facing, traffic sirf Bastion Host ke SG se allow karega)

#### A. Create `bastion-host-sg`:
1. Left Sidebar me **Security groups** par click karein.
2. Top right me orange button **Create security group** par click karein.
3. **Basic details:**
   - **Security group name:** `bastion-host-sg`
   - **Description:** `Security group for Bastion Jump Host`
   - **VPC dropdown:** Default VPC ko cross (❌) karke apna VPC select karein: `my-vpc-test (vpc-0bbc93da0b2be54ae)`.
4. **Inbound rules section:**
   - Click button **Add rule**.
   - **Type:** Dropdown me se **SSH** select karein.
   - **Port range:** `22` (auto-fill hoga).
   - **Source:** Dropdown me se **Anywhere-IPv4** (`0.0.0.0/0`) select karein (ya high security ke liye **My IP** select karein).
   - **Description:** `Allow SSH from Laptop`.
5. Page ke bottom me click karein: **Create security group**.
6. Ban jaane ke baad iska **Security group ID** copy kar lijiye (e.g. `sg-050310ee19be61244`).

#### B. Create `private-ec2-sg`:
1. Wapas **Create security group** par click karein.
2. **Basic details:**
   - **Security group name:** `private-ec2-sg`
   - **Description:** `Security group for Private EC2 Instance`
   - **VPC dropdown:** Select `my-vpc-test (vpc-0bbc93da0b2be54ae)`.
3. **Inbound rules section:**
   - **Rule 1 (SSH from Bastion):**
     - Click **Add rule**.
     - **Type:** `SSH` | **Port:** `22`.
     - **Source:** Dropdown me **Custom** select karein. Search box me type karein `bastion-host-sg` ya paste karein Bastion SG ID (`sg-050310ee19be61244`).
     - **Description:** `Allow SSH strictly from Bastion Host SG`.
   - **Rule 2 (Ping test from Bastion):**
     - Click **Add rule**.
     - **Type:** `All ICMP - IPv4` | **Port:** `All`.
     - **Source:** Select `bastion-host-sg` Group ID.
     - **Description:** `Allow ICMP ping from Bastion Host`.
   - **Rule 3 (HTTP Nginx test from Bastion):**
     - Click **Add rule**.
     - **Type:** `HTTP` | **Port:** `80`.
     - **Source:** Select `bastion-host-sg` Group ID.
     - **Description:** `Allow HTTP internal web traffic`.
4. Page ke bottom me click karein: **Create security group**.

---

### Step 6: Launch Public Bastion Host EC2

1. Top search bar me type karein `EC2` aur **EC2** service open karein.
2. Left sidebar me **Instances** par click karein.
3. Top right me orange button **Launch instances** par click karein.
4. **Name and tags:**
   - Name input box me type karein: `Bastion-Host-Public`
5. **Application and OS Images (Amazon Machine Image):**
   - **Quick Start** tab me **Ubuntu** icon par click karein.
   - **Amazon Machine Image (AMI) dropdown:** Select karein `Ubuntu Server 24.04 LTS (HVM), SSD Volume Type` (64-bit x86).
6. **Instance type:**
   - Dropdown me select karein **`t3.micro`** (Free tier eligible).
7. **Key pair (login):**
   - Dropdown me apna existing key pair select karein: **`test-ssh-file`**.
8. **Network settings (Bahut Zaroori):**
   - Card ke top-right corner me click karein **Edit**.
   - **VPC dropdown:** Select `my-vpc-test (vpc-0bbc93da0b2be54ae)`.
   - **Subnet dropdown:** Select **`my-test-public-subnet-a`** (`12.3.1.0/24`).
   - **Auto-assign public IP:** Radio button select karein **Enable** (Bastion ke liye Public IP zaroori hai).
   - **Firewall (security groups):** Select radio button **Select existing security group**.
   - Dropdown/Checkbox me select karein: **`bastion-host-sg`**.
9. Right side Summary panel me check karein aur bottom me orange button **Launch instance** par click karein.

---

### Step 7: Launch Private EC2 with User Data (Nginx)

1. EC2 Instances page par wapas aakar phir se click karein: **Launch instances**.
2. **Name and tags:**
   - Name input box me type karein: `Private-Server-EC2`
3. **Application and OS Images:**
   - Select karein **Ubuntu** ➔ `Ubuntu Server 24.04 LTS` (64-bit x86).
4. **Instance type:**
   - Select karein **`t3.micro`**.
5. **Key pair (login):**
   - Dropdown me select karein: **`test-ssh-file`**.
6. **Network settings:**
   - Click karein **Edit**.
   - **VPC dropdown:** Select `my-vpc-test (vpc-0bbc93da0b2be54ae)`.
   - **Subnet dropdown:** Select **`my-test-private-subnet-a`** (`12.3.3.0/24`).
   - **Auto-assign public IP:** Radio button select karein **Disable** (Taaki internet se direct accessible na ho).
   - **Firewall (security groups):** Select radio button **Select existing security group**.
   - Checkbox select karein: **`private-ec2-sg`**.
7. **Advanced details (User Data Script):**
   - Scroll down karke bilkul neeche aaiye aur **Advanced details** card ko expand (open) karein.
   - Scroll down karke aakhri box **User data** par aaiye.
   - User data box me ye script copy-paste karein:
     ```bash
     #!/bin/bash
     apt-get update -y
     apt-get install -y nginx
     systemctl start nginx
     systemctl enable nginx
     echo "<h1>Hello from Private EC2 via Bastion Host!</h1><p>My Private IP: $(hostname -I)</p>" > /var/www/html/index.html
     ```
8. Click orange button **Launch instance**.

---

### Step 8: Console Networking Verification

1. Left sidebar me **Instances** par click karein.
2. Refresh button par click karein aur dono instances ka status check karein:
   - `Bastion-Host-Public`: Instance State = **Running**, Status Check = **2/2 checks passed**.
   - `Private-Server-EC2`: Instance State = **Running**, Status Check = **2/2 checks passed**.
3. **`Bastion-Host-Public`** par click karein aur **Details** tab me verify karein:
   - **Public IPv4 address:** Ek valid public IP dikhegi (e.g. `13.124.10.181`).
   - **Private IPv4 address:** `12.3.1.74`
   - **Subnet ID:** `my-test-public-subnet-a`
   - **Security groups:** `bastion-host-sg`
4. **`Private-Server-EC2`** par click karein aur **Details** tab me verify karein:
   - **Public IPv4 address:** **Empty / Dash (`-`)** (No Public IP!).
   - **Private IPv4 address:** `12.3.3.65`
   - **Subnet ID:** `my-test-private-subnet-a`
   - **Security groups:** `private-ec2-sg`

---

## 4. Phase 2: Windows PowerShell Commands (From Your Laptop)

Ab hum apne Windows laptop se securely connect karenge.

### Fix Key Permissions (`icacls`)

Windows me OpenSSH private key ke loose permissions ko reject kar deta hai. Isliye terminal me ye command run karein:

```powershell
$key = "c:\Users\saran\OneDrive\Desktop\KODR4\EC2deployment\ec2\test-ssh-file.pem"
icacls $key /reset
icacls $key /inheritance:r
icacls $key /grant:r "$($env:USERNAME):(R)"
```

---

### Setup SSH Config (`~/.ssh/config`)

Bar-bar lambi commands aur IP address type karne se bachne ke liye hum SSH config file banayenge:

```powershell
$sshDir = "$env:USERPROFILE\.ssh"
if (!(Test-Path $sshDir)) { New-Item -ItemType Directory -Path $sshDir -Force }

$configContent = @"
Host bastion
    HostName 13.124.10.181
    User ubuntu
    IdentityFile "c:/Users/saran/OneDrive/Desktop/KODR4/EC2 deployment/ec2/test-ssh-file.pem"
    StrictHostKeyChecking no

Host private-ec2
    HostName 12.3.3.65
    User ubuntu
    ProxyJump bastion
    IdentityFile "c:/Users/saran/OneDrive/Desktop/KODR4/EC2 deployment/ec2/test-ssh-file.pem"
    StrictHostKeyChecking no
"@

Set-Content -Path "$sshDir\config" -Value $configContent
```

*(Note: Agar aapke instances ki IP alag ho, toh upar `HostName` me apni nayi IP replace karein).*

---

### Connect to Bastion Host

Apne laptop se direct Bastion host par login karein:

```powershell
ssh bastion
```
*(Ya manual single-line command)*:
```powershell
ssh -i "c:\Users\saran\OneDrive\Desktop\KODR4\EC2 deployment\ec2\test-ssh-file.pem" ubuntu@13.124.10.181
```

---

### Connect Directly to Private EC2 (ProxyJump)

Bina Bastion par key copy kiye, seedha private EC2 me jump karein:

```powershell
ssh private-ec2
```

**Single-line alternative (Bina config file ke):**
```powershell
$pem = "C:\Users\saran\OneDrive\Desktop\KODR5\DevOps\BastionHostArchitecture\test-ssh-file.pem"
ssh -i $pem -o "ProxyCommand=ssh -i $pem -W %h:%p ubuntu@13.124.10.181" ubuntu@12.3.3.65
```

---

## 5. Phase 3: Ubuntu Terminal Commands (Testing & Verification)

### Ping Test between Bastion & Private Server

Bastion Host me login hokar private server ka private IP ping karein:

```bash
ping -c 4 12.3.3.65
```
*Expected output:* `4 packets transmitted, 4 received, 0% packet loss, time ... min/avg/max ~0.4 ms`

---

### Test Nginx Web Server on Private Instance

Bastion host terminal se private server ke web page ko test karein (jo user data script ne banaya tha):

```bash
curl http://12.3.3.65
```
*Expected output:*
```html
<h1>Hello from Private EC2 via Bastion Host!</h1><p>My Private IP: 12.3.3.65</p>
```

Private server ke andar Nginx status check karein:
```bash
systemctl status nginx
```

---

### Test Outbound Internet via NAT Gateway

Private Server terminal me login hokar check karein ki wo internet se connect ho pa raha hai ya nahi:

```bash
# Public IP check karein (NAT Gateway ka Elastic IP dikhega)
curl -s ifconfig.me

# Internet ping test
ping -c 3 8.8.8.8
```
*Expected output:* `15.164.76.40` (Aapke NAT Gateway ka Elastic IP).

---

## 6. Phase 4: Architecture Concepts Explained

### VPC Local Route kaise kaam karta hai?
* Jab aap VPC banate hain, AWS uske andar ke har Route Table me automatically ek rule add karta hai:
  * **Destination:** `12.3.0.0/16` ➔ **Target:** `local`
* Iska matlab VPC ke andar ke saare subnets (chahe public ho ya private) ek dusre se bina kisi router ya internet ke physically AWS fiber backbone ke zariye communicate kar sakte hain.
* Bastion (`12.3.1.74`) jab packet bhejta hai `12.3.3.65` ko, AWS VPC router dekhta hai ki destination IP `12.3.0.0/16` ke andar hai, isliye traffic internal network se direct private server tak deliver ho jata hai.

### NAT Gateway kab chahiye aur kab nahi?
* **SSH ke liye ZARURAT NAHI:** Bastion se Private EC2 par SSH karne ke liye NAT Gateway ki zarurat **nahi** hoti.
* **Kab chahiye:** Jab Private EC2 ko bahar internet se kuch download karna ho (jaise `apt update`, `apt install nginx`, docker images, external APIs). NAT Gateway private subnet se internet par **Outbound** traffic allow karta hai lekin internet se kisi ko seedha private instance me **Inbound** ghusne nahi deta.

### Bastion Host par Private Key copy kyu NAHI karni chahiye?
* **Security Risk:** Bastion Host public internet par expose hota hai. Agar aap apni `.pem` key wahan copy kar denge aur kal ko Bastion compromise hota hai, toh attacker ko aapke private databases aur internal servers ki private key mil jayegi.
* **Solution (ProxyJump):** ProxyJump (`-J` ya `ProxyCommand`) se private key aapke **apne laptop** par rehti hai. Bastion host sirf ek encrypted TCP tunnel (tunneling agent) ki tarah act karta hai, use key ka access kabhi nahi milta!

---

## 7. Phase 5: Troubleshooting Common Errors

| Error Message | Kaha Check Karein? | Solution |
| :--- | :--- | :--- |
| `WARNING: UNPROTECTED PRIVATE KEY FILE!` | Windows Laptop | PowerShell me `icacls` command run karein (Section 4 me dekhein). |
| `Connection timed out` (Bastion Host) | AWS Console ➔ Bastion SG / Route Table | 1. Check karein Bastion SG me Port 22 Inbound allowed hai.<br>2. Check karein Public Route Table me `0.0.0.0/0 -> igw` hai.<br>3. Check karein Bastion ke paas Public IP hai. |
| `Connection timed out` (Private EC2) | AWS Console ➔ Private SG | Check karein `private-ec2-sg` ke Inbound rule me source **`bastion-host-sg`** select kiya gaya hai. |
| `Permission denied (publickey)` | Laptop Terminal | 1. Ensure username **`ubuntu`** use kar rahe hain (`ec2-user` nahi).<br>2. Check karein instance launch karte waqt sahi key `test-ssh-file` select hui thi. |
| `curl: (7) Failed to connect to port 80` | Private EC2 | Check karein User Data script run hui hai ya manually `sudo apt update && sudo apt install nginx` chalayein. |

---

## 8. Phase 6: Resource Cleanup (AWS UI Steps)

Agar aap lab practice poori kar chuke hain aur unwanted AWS charges se bachna chahte hain, toh Console se ye resources delete karein:

### Step 1: EC2 Instances Terminate karein
1. **EC2 Console** ➔ **Instances** par jayein.
2. `Bastion-Host-Public` aur `Private-Server-EC2` dono ko select karein.
3. Top right me **Instance state** dropdown ➔ Click **Terminate instance**.
4. Confirmation popup me click karein **Terminate**.

### Step 2: NAT Gateway Delete karein *(Agar charges bachane hon)*
1. **VPC Console** ➔ Left menu me **NAT gateways** par click karein.
2. Select karein `my-test-nat-gateway` ➔ Click **Actions** ➔ **Delete NAT gateway**.
3. Type `delete` aur confirm karein.

### Step 3: Elastic IP Release karein
1. **VPC Console** ➔ Left menu me **Elastic IPs** par click karein.
2. NAT Gateway se associated IP select karein ➔ Click **Actions** ➔ **Release Elastic IP addresses**.

### Step 4: Custom Security Groups Delete karein
1. **VPC Console** ➔ **Security groups**.
2. Select karein `private-ec2-sg` aur `bastion-host-sg` ➔ **Actions** ➔ **Delete security groups**.


# ssh permission commands for powershell
```
# Reset any specific permissions
icacls "prod.pem" /reset

# Grant read-only access to the current logging-in user
icacls "prod.pem" /grant:r "$($env:USERNAME):R"

# Remove inheritance (removes access for other users/groups)
icacls "prod.pem" /inheritance:r
```