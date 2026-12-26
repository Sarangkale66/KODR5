# Day 1: Installation, Cluster Creation, `kubectl` & First YAML Files

> **Aaj Ka Target:**  
> Aaj ke end tak aapke laptop par **`kind`** aur **`kubectl`** install ho chuke honge, aap apna **3-node Kubernetes cluster** bana chuke honge, basic **`kubectl` commands** chala paayenge, aur apni **pehli YAML file** se Pod + Namespace run kar paayenge!

---

## Stage 1: Kubernetes Kya Hai & `kind` Kyun?

### 1.1 Bilkul Simple Example
- **Docker** = Ek container chalana.
- **Docker Compose** = Ek hi laptop par 4-5 containers chalana.
- **Kubernetes (K8s)** = Ek **Smart Manager** jo multiple servers (Nodes) par containers sambhalta hai:
  - Koi container crash ho jaye -> Turant naya bana deta hai (**Self-Healing**)
  - Users badh jayein -> Khud aur containers badha deta hai (**Auto-Scaling**)
  - Naya code daalna ho -> Bina website band kiye update karta hai (**Rolling Update**)

### 1.2 `kind` Kya Hai?
- **`kind`** = **K**ubernetes **IN**side **D**ocker.
- Yeh aapke Docker Desktop ke andar hi Kubernetes servers bana deta hai — **bilkul free, bina AWS account ke!**
- **EKS Connection:** Companies me **AWS EKS** use hota hai, jahan cluster AWS cloud par hota hai. Par aap yahan jo `kubectl` commands aur `.yaml` files seekhoge, **AWS EKS me bhi 100% wahi chalengi!**

---

## Stage 2: `kind` aur `kubectl` Install Karein

> **Pehla Check:** Terminal me `docker ps` chalakar confirm karein ki Docker Desktop chal raha hai.

### Step 2.1: `kind` Install Karein (`kind` = Cluster banane wala tool)

**Windows (PowerShell):**
```powershell
# Option A: Winget se (Windows 10/11 me pehle se hota hai - Sabse Easy)
winget install Kubernetes.kind

# Option B: Agar winget na chale aur Chocolatey installed hai (Admin PowerShell me)
choco install kind
```

<details>
<summary>Mac ya Linux use kar rahe hain? Yahan click karein</summary>

**macOS (Homebrew):**
```bash
brew install kind
```

**Linux (AMD64 / x86_64):**
```bash
curl -Lo ./kind https://kind.sigs.k8s.io/dl/v0.33.0/kind-linux-amd64
chmod +x ./kind
sudo mv ./kind /usr/local/bin/kind
```

</details>

**IMPORTANT:** Install hone ke baad **apna terminal band karke naya PowerShell open karein** (tabhi Windows naye command ko pehchanega), phir check karein:
```powershell
kind version
```
**Expected Output:** `kind v0.3x.x ...` kuch aisa version dikhna chahiye.

---

### Step 2.2: `kubectl` Install Karein (`kubectl` = Kubernetes ko commands dene wala remote control)

**Windows (PowerShell):**
```powershell
# Option A: Winget se
winget install -e --id Kubernetes.kubectl

# Option B: Chocolatey se (Admin PowerShell me)
choco install kubernetes-cli
```

<details>
<summary>Mac ya Linux use kar rahe hain? Yahan click karein</summary>

**macOS (Homebrew):**
```bash
brew install kubectl
```

**Linux (AMD64):**
```bash
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
chmod +x kubectl
sudo mv kubectl /usr/local/bin/kubectl
```

</details>

Dobara terminal band karke naya PowerShell open karein aur verify karein:
```powershell
kubectl version --client
```
**Expected Output:** `Client Version: v1.3x.x` (yeh dikha matlab `kubectl` install ho gaya!).

---

## Stage 3: `kind` Se Cluster Banana & Architecture Samajhna

### Step 3.1: Apna Pehla Simple Cluster Banayein
```powershell
kind create cluster --name my-first-cluster
```
*(Pehli baar internet se node image download hogi, toh 1–2 minute lag sakte hain. Tension na lein, wait karein!)*

### Step 3.2: Dekho `kind` Ne Kya Kiya (`docker ps`)
```powershell
docker ps
```
> **Jaadu!** Output me aapko ek Docker container chalte hue dikhega jiska naam hai `my-first-cluster-control-plane`!  
> Yani `kind` ne aapke Docker ke andar hi ek poora Kubernetes server chala diya!

Ab clusters ki list dekhna aur delete karna seekhein:
```powershell
# Saare kind clusters dekhein
kind get clusters

# Test cluster ko delete karein (ab hum 3-server wala real cluster banayenge!)
kind delete cluster --name my-first-cluster
```

---

### Step 3.3: Kubernetes Architecture (Control Plane vs Worker Nodes)

Har Kubernetes cluster me 2 parts hote hain:

1. **Control Plane (Cluster ka Brain — Decision Maker):**
   - **`kube-apiserver`** -> Receptionist (aapki har `kubectl` command pehle yahan aati hai)
   - **`etcd`** -> Cluster ka Database (kaunsa Pod kahan chal raha hai, sab save rehta hai)
   - **`kube-scheduler`** -> Decide karta hai naya Pod kis Worker Node par chalega
   - **`kube-controller-manager`** -> Watchdog (agar 3 Pods chahiye aur 1 band ho gaya, toh turant naya banwata hai)
2. **Worker Nodes (Jahan aapki Website / App chalti hai):**
   - **`kubelet`** -> Node ka Captain (Control Plane ka order sun kar container start karta hai)
   - **`containerd`** -> Container Engine (Docker ki tarah containers chalata hai)
   - **`kube-proxy`** -> Networking & Traffic sambhalta hai

> **AWS EKS Connection:**  
> AWS EKS me **Control Plane AWS khud chalata hai** (aapko manage nahi karna padta). Aap sirf **Worker Nodes (EC2 servers)** choose karte hain!

---

### Step 3.4: 3-Node Cluster Banayein (1 Control Plane + 2 Workers)

> **Important Check:** Agar aapne pichhle Docker folder (`9. Docker_Practice`) me Caddy chalaya tha jo port `80` use kar raha tha, toh pehle wahan `docker compose down` kar dein — warna port `80` busy hone ka error aa sakta hai.

Ab `Day-1` folder ke andar aakar hamari config file se cluster banayein:
```powershell
cd "Day-1"
kind create cluster --config 01-kind-multi-node.yaml
```

Nodes check karein:
```powershell
kubectl get nodes
```
**Expected Output (Sabhi `Ready` hone chahiye):**
```text
NAME                         STATUS   ROLES           AGE   VERSION
kodr-cluster-control-plane   Ready    control-plane   1m    v1.3x.x
kodr-cluster-worker          Ready    <none>          1m    v1.3x.x
kodr-cluster-worker2         Ready    <none>          1m    v1.3x.x
```
*(Agar koi node shuru me `NotReady` dikhe toh 15 second wait karke dobara `kubectl get nodes` chalayein.)*

**`kubeconfig` Aur Context Kya Hota Hai?**
`kubectl` ko kaise pata chalta hai ki kis cluster ko command bhejni hai? Yeh info aapke user folder me `.kube/config` file me save hoti hai:
```powershell
# Saved clusters (contexts) ki list dekhein
kubectl config get-contexts

# Abhi kaunsa cluster active hai
kubectl config current-context
```
> **AWS EKS Connection:** Jab aap AWS EKS use karoge, toh bas yeh command chalani hoti hai:  
> `aws eks update-kubeconfig --region ap-south-1 --name my-eks-cluster` — uske baad saare `kubectl` commands EKS par chalne lagte hain!

---

## Stage 4: Basic `kubectl` Commands (Direct Command Mode)

YAML file likhne se pehle, hum **direct commands** se Kubernetes chalana seekhte hain!

### 1. Cluster Ki Info Aur System Pods Dekhna
```powershell
kubectl cluster-info
kubectl get pods -A
```
- `-A` ka matlab hai **`--all-namespaces`** (poore cluster ke sabhi compartments ke Pods dikhao).
- Yahan `kube-system` ke andar aapko `coredns`, `etcd`, `kube-apiserver`, `kube-scheduler` chalte hue dikhenge!

### 2. Command Se Apna Pehla Pod Chalana
> **Pod Kya Hota Hai?**  
> Docker me aap seedha container chalate the. Kubernetes me container ek wrapper ke andar rehta hai jise **Pod** kehte hain. Har Pod ko apna ek alag IP address milta hai.

```powershell
# Nginx web server wala ek Pod chalayein
kubectl run web1 --image=nginx:alpine --port=80

# Pods ki list dekhein
kubectl get pods
```
**Expected Output:** `NAME: web1`, `READY: 1/1`, `STATUS: Running` (agar `ContainerCreating` dikhe toh 5 second baad phir `kubectl get pods` chalayein).

Live status dekhne ke liye (`Ctrl + C` dabakar bahar aayein):
```powershell
kubectl get pods -w
```

### 3. Pod Ki Detail & Error Check Karne Ke Commands
```powershell
# Pod kis Worker Node par chal raha hai aur uska IP kya hai
kubectl get pods -o wide

# Pod ki poori details + events (Error aane par SABSE PEHLE yahi chalate hain!)
kubectl describe pod web1

# Pod ke logs dekhna (Docker ke `docker logs` jaisa)
kubectl logs web1
```

### 4. Pod Ke Andar Jaana (`exec`) aur Browser Me Kholna (`port-forward`)
```powershell
# Pod ke andar terminal kholna (`--` ke baad wali command Pod ke andar chalti hai)
kubectl exec -it web1 -- sh
```
Pod ke andar aakar yeh commands try karein, phir `exit` likh kar bahar aa jayein:
```sh
ls
cat /etc/os-release
exit
```

Ab Pod ko apne laptop ke browser me dekhne ke liye temporary tunnel (`port-forward`) lagayein:
```powershell
kubectl port-forward pod/web1 8081:80
```
Browser kholein aur type karein: **`http://localhost:8081`** -> Aapko **"Welcome to nginx!"** dikhega!  
*(Terminal par wapas aakar `Ctrl + C` dabayein taaki tunnel band ho jaye.)*

### 5. Pod Delete Karna
```powershell
kubectl delete pod web1
kubectl get pods
```

---

## Stage 5: Commands Se YAML Files Par Aana (Real Company Tarika!)

### 5.1 YAML Files Kyun Banate Hain?
Commands (`kubectl run ...`) sirf chhoti testing ke liye hoti hain. Real companies aur AWS EKS me har cheez **`.yaml` files** me likhte hain taaki:
1. Code ko GitHub par save aur share kiya ja sake.
2. Ek hi file chalakar poora setup dobara banaya ja sake!

### 5.2 Har Kubernetes YAML File Ke 4 Zaroori Parts
Har `.yaml` file me hamesha yeh **4 main keys** hoti hain:
```yaml
apiVersion: v1        # 1. Version (Pod ke liye v1 hota hai)
kind: Pod             # 2. Kya banana hai? (Pod, Deployment, Service, Namespace...)
metadata:             # 3. Resource ka naam aur labels (tags)
  name: my-first-pod
spec:                 # 4. Asli setup (kaunsi image, kaunsa port, env vars...)
  containers: ...
```
> **YAML Sabse Zaroori Rule:** YAML me spacing se structure banta hai. Hamesha **2 spaces** use karein — **keyboard ka `TAB` button bilkul mat dabayein!**

---

### 5.3 Pehli YAML File Apply Karein (`02-first-pod.yaml`)
Pehle [02-first-pod.yaml](./02-first-pod.yaml) file open karke padhein, phir chalayein:
```powershell
kubectl apply -f 02-first-pod.yaml
kubectl get pods -o wide
```
*(Notice karein: `NODE` column me aapka Pod `kodr-cluster-worker` ya `kodr-cluster-worker2` par chala hoga!)*

---

### 5.4 Environment Variables Wali YAML (`03-pod-with-env.yaml`)
[03-pod-with-env.yaml](./03-pod-with-env.yaml) open karke dekhein, phir apply karein:
```powershell
kubectl apply -f 03-pod-with-env.yaml
kubectl get pods

# Pod ke andar environment variables check karein
kubectl exec pod-with-env -- env
```
*(Output me aapko `STUDENT_BATCH=KODR5` aur `ENVIRONMENT=kind-local` likha hua dikhega!)*

---

### 5.5 Namespaces — Ek Cluster Me Alag-Alag Rooms (`04-namespace.yaml`)
Socho ek hi ghar (Cluster) me alag-alag kamre (`dev`, `prod`, `testing`) hain — inhe **Namespace** kehte hain!
- `default` -> Jab aap koi namespace nahi dete toh Pod yahan banta hai.
- `kube-system` -> Kubernetes ke apne system Pods yahan rehte hain.
- `kodr-dev` -> Ab hum apna alag room banayenge!

```powershell
# 1. Namespace banayein
kubectl apply -f 04-namespace.yaml
kubectl get namespaces

# 2. Pod ko 'kodr-dev' namespace me chalayein (-n matlab --namespace)
kubectl apply -f 02-first-pod.yaml -n kodr-dev

# 3. Check karein:
kubectl get pods              # Isme sirf default namespace wale dikhenge
kubectl get pods -n kodr-dev  # Isme kodr-dev wala Pod dikhega!
```
> **AWS EKS Connection:** Companies paise bachane ke liye ek hi EKS cluster banati hain aur usi me `dev`, `staging`, `prod` namespaces bana kar projects alag rakhti hain!

---

### 5.6 Shortcut Tricks (YAML Yaad Rakhne Ki Zaroorat Nahi!)

**Trick 1: Command se YAML file khud generate karna (`--dry-run=client -o yaml`)**  
Yeh command cluster par kuch create **nahi** karta — bas uska poora YAML code terminal par print kar deta hai:
```powershell
# Sirf screen par YAML dekhne ke liye:
kubectl run demo --image=nginx:alpine --dry-run=client -o yaml

# Agar wahi YAML sidha ek file me save karni ho (`>` lagakar):
kubectl run demo --image=nginx:alpine --dry-run=client -o yaml > demo.yaml
```

**Trick 2: Kisi YAML key ("field") ka matlab terminal par dekhna (`kubectl explain`)**  
YAML ke andar jo keys hoti hain (jaise `spec`, `containers`, `image`, `ports`), unhe **fields** kehte hain. Agar kabhi bhool jao ki `containers` ke andar kya-kya likh sakte hain, toh Google karne ki jagah yeh chalayein:
```powershell
kubectl explain pod
kubectl explain pod.spec.containers
```
*(Yeh command running cluster se padh kar batata hai ki har field kya karti hai aur uska type kya hai.)*

---

## Day 1 Cleanup & Practice Task

Aaj ke test Pods delete kar dein (par **`kodr-cluster` delete mat karna**, Day 2 me hum yahi cluster use karenge!):
```powershell
kubectl delete -f 02-first-pod.yaml
kubectl delete -f 03-pod-with-env.yaml
kubectl delete -f 02-first-pod.yaml -n kodr-dev
```
*(Agar `demo.yaml` file banayi thi toh use bhi delete kar sakte hain.)*

### Aapki Practice Task (Khud Try Karein!)
1. `kodr-dev` namespace me `redis:alpine` image se ek Pod chalayein:
   ```powershell
   kubectl run my-redis --image=redis:alpine -n kodr-dev
   ```
2. `kubectl get pods -n kodr-dev -o wide` se check karein ki woh `Running` hai aur kis Worker Node par gaya.
3. Usi Pod ki YAML file generate karke `my-redis.yaml` me save karein:
   ```powershell
   kubectl run my-redis --image=redis:alpine -n kodr-dev --dry-run=client -o yaml > my-redis.yaml
   ```
4. Practice ke baad Pod aur file delete kar dein:
   ```powershell
   kubectl delete pod my-redis -n kodr-dev
   ```

> **Next Step: Day 2 -> [../Day-2/README.md](../Day-2/README.md)** *(Deployments, Services, Apni Docker App Load Karna, ConfigMaps, Secrets & Health Checks!)*
