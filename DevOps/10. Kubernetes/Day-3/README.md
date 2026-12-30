# Day 3: Permanent Storage (MongoDB), Autoscaling (HPA), Ingress & EKS Readiness

> **Prerequisite:** `kodr-cluster` chal raha ho (`kubectl get nodes`) aur Day 2 ki apps running hon.  
> **Aaj Ka Target:** Aaj aap **Database Persistence (MongoDB + PVC)**, **Auto-Scaling (HPA)**, **Ingress Routing (`http://localhost`)**, aur **EKS Security/Scheduling (RBAC, NodeSelector, Taints)** seekh kar Kubernetes fundamentals complete karenge!

---

## Stage 1: Persistent Storage (`PV`, `PVC`, `StorageClass`) + MongoDB

### 1.1 Pod Restart Hone Par Data Kyun Ud Jata Hai?
By default, Pod ke andar jo files save hoti hain woh **temporary** hoti hain. Agar MongoDB Pod crash ya delete ho gaya, toh saara database data gayab!  
Isliye database data ko Pod ke bahar ek permanent disk par rakhte hain:
- **`StorageClass`** -> Disk ki quality/type (`kind` me `standard` default hota hai; **AWS EKS me `gp3` EBS volume** hota hai).
- **`PersistentVolumeClaim (PVC)`** -> Aapki storage demand (*"Mujhe `1Gi` permanent disk chahiye"*).
- **`PersistentVolume (PV)`** -> Asli disk jo Kubernetes khud banakar PVC se jorta hai!

### 1.2 MongoDB With Permanent Storage Deploy Karein
```powershell
cd "Day-3"

# 1. Dekhein cluster me kaunsi StorageClass available hai ('standard' dikhegi)
kubectl get storageclass

# 2. PVC apply karein
kubectl apply -f 01-pvc.yaml
kubectl get pvc
```
> **Ghabrayein Nahi!** Abhi `mongo-pvc` ka status **`Pending`** dikhega. Kyun? Kyunki `kind` me `WaitForFirstConsumer` setting hoti hai — matlab jab tak koi Pod is disk ko use nahi karega, disk nahi banegi.

```powershell
# 3. MongoDB Deployment aur ClusterIP Service apply karein
kubectl apply -f 02-mongo-deployment.yaml
kubectl apply -f 03-mongo-service.yaml

# Wait karein jab tak MongoDB Pod Running (1/1) na ho jaye:
kubectl get pods -l app=mongodb -w
```
*(Jab `Running` aur `1/1` dikh jaye, `Ctrl + C` dabayein.)* Ab `kubectl get pvc` check karein -> `STATUS` **`Bound`** ho chuka hoga!

### 1.3 Live Proof Test — Pod Delete Karo, Data Phir Bhi Safe!
MongoDB ke andar ek student record save karein, phir **MongoDB Pod ko delete** karke dekhein ki data bacha ya nahi:

**Windows PowerShell:**
```powershell
# Step A: Running MongoDB Pod ka naam nikaalein aur data insert karein
$MONGO_POD = kubectl get pods -l app=mongodb -o jsonpath="{.items[0].metadata.name}"
kubectl exec $MONGO_POD -- mongosh --quiet --eval "db.getSiblingDB('kodrdb').students.insertOne({name:'Prakhar', batch:'KODR5'})"

# Step B: Pod ko delete karein (jaise server crash ho gaya!)
kubectl delete pod $MONGO_POD

# Step C: Naya Pod Ready hone ka wait karein
kubectl wait --for=condition=ready pod -l app=mongodb --timeout=90s

# Step D: Naye Pod ke andar data check karein — Data STILL SAFE hai!
$NEW_MONGO_POD = kubectl get pods -l app=mongodb -o jsonpath="{.items[0].metadata.name}"
kubectl exec $NEW_MONGO_POD -- mongosh --quiet --eval "db.getSiblingDB('kodrdb').students.find()"
```

<details>
<summary>Mac / Linux (bash/zsh) users ke liye commands</summary>

```bash
MONGO_POD=$(kubectl get pods -l app=mongodb -o jsonpath="{.items[0].metadata.name}")
kubectl exec $MONGO_POD -- mongosh --quiet --eval "db.getSiblingDB('kodrdb').students.insertOne({name:'Prakhar', batch:'KODR5'})"
kubectl delete pod $MONGO_POD
kubectl wait --for=condition=ready pod -l app=mongodb --timeout=90s
NEW_MONGO_POD=$(kubectl get pods -l app=mongodb -o jsonpath="{.items[0].metadata.name}")
kubectl exec $NEW_MONGO_POD -- mongosh --quiet --eval "db.getSiblingDB('kodrdb').students.find()"
```

</details>

**Expected Output:** `{ _id: ObjectId(...), name: 'Prakhar', batch: 'KODR5' }` dikhna chahiye!

> **AWS EKS Note:** Production EKS me databases ke liye `Deployment` ki jagah **`StatefulSet`** (fixed pod naam jaise `mongo-0`, `mongo-1`) ya **AWS RDS / DocumentDB** use karte hain.

---

## Stage 2: Autoscaling — Metrics Server + HPA

Pichhle folder (`7. Practice ASG`) me aapne **EC2 Auto Scaling Group** seekha tha.  
Kubernetes me uska version hai **HPA (Horizontal Pod Autoscaler)**!
- **HPA** -> CPU/RAM badhne par **Pods** badhata-ghatata hai (`2 -> 5`).
- **AWS EKS Karpenter / Cluster Autoscaler** -> Jab Worker Nodes full ho jayein toh naye **EC2 Nodes** add karta hai!

### Step 2.1: Metrics Server Install Karein (Cluster CPU/RAM Measure Karne Ke Liye)
```powershell
# 1. Official Metrics Server install karein
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml

# 2. kind ke local certificates ke liye patch lagayein
kubectl patch deployment metrics-server -n kube-system --type=json --patch-file 04a-metrics-server-patch.json

# 3. Ready hone ka wait karein
kubectl rollout status deployment/metrics-server -n kube-system
```

30 seconds ruk kar check karein:
```powershell
kubectl top nodes
kubectl top pods
```
*(Agar pehle try me `error: Metrics API not available` aaye toh 20-30 second ruk kar dobara chalayein — metrics-server ko pehli reading lene me 30 sec lagte hain.)*

### Step 2.2: HPA Apply Karein (`04-hpa.yaml`)
```powershell
kubectl apply -f 04-hpa.yaml
kubectl get hpa
```

### Step 2.3: CPU Load Daal Kar Live Auto-Scaling Dekhein!
Ek **naya PowerShell terminal** khol kar usme yeh live watcher chalayein:
```powershell
kubectl get hpa -w
```

Ab pehle terminal me `kodr-app` ke `/api/stress` endpoint par 3-4 baar request bhejein:
```powershell
curl.exe "http://localhost:30090/api/stress?seconds=90"
curl.exe "http://localhost:30090/api/stress?seconds=90"
curl.exe "http://localhost:30090/api/stress?seconds=90"
curl.exe "http://localhost:30090/api/stress?seconds=90"
```
*(Mac/Linux me `curl.exe` ki jagah sirf `curl` likhein.)*

30–45 seconds me dusre terminal par **`TARGETS`** `50%` se upar jayega aur **`REPLICAS`** **`2 -> 4 -> 5`** hote hue dikhenge!  
90 seconds baad load khatam hone par HPA khud wapas **`5 -> 2`** scale down kar dega! (`Ctrl + C` se watcher band karein.)

---

## Stage 3: Ingress — Ek Gate (`localhost:80`) Se Multiple Apps Route Karna

### 3.1 Ingress Kyun Chahiye?
`9. Docker_Practice` me aapne **Caddy** (`handle /api/*` -> backend, `handle` -> frontend) lagaya tha.  
Kubernetes me wahi kaam **Ingress** karta hai! Isse aapko har app ke liye alag port (`30080`, `30090`) ya alag mehenga AWS LoadBalancer nahi lagana padta — **ek hi URL (`http://localhost`)** se sab route ho jata hai!

### Step 3.2: NGINX Ingress Controller Install Karein (`kind` Provider)
```powershell
kubectl apply -f https://raw.githubusercontent.com/kubernetes/ingress-nginx/main/deploy/static/provider/kind/deploy.yaml

# Controller Pod Ready hone ka wait karein (~1-2 min)
kubectl wait --namespace ingress-nginx --for=condition=ready pod --selector=app.kubernetes.io/component=controller --timeout=120s
```

### Step 3.3: Day 2 Services Check Karein Aur Ingress Apply Karein
Confirm karein ki Day 2 ki `web-deploy` aur `web-clusterip` running hain:
```powershell
kubectl apply -f ../Day-2/01-deployment.yaml
kubectl apply -f ../Day-2/02-service-clusterip.yaml
```

Ab [05-ingress.yaml](./05-ingress.yaml) apply karein:
```powershell
kubectl apply -f 05-ingress.yaml
kubectl get ingress
```

Ab browser me **bina kisi port number ke** open karein:
- **`http://localhost/`** -> Nginx Welcome Page (`web-clusterip` se!)
- **`http://localhost/api`** -> Aapki `KODR5 Cloud Store` Node.js App (`kodr-app-service` se!)
- **`http://localhost/api/info`** -> JSON API response!

> **AWS EKS Connection:**  
> AWS EKS me hum `ingress-nginx` ki jagah **AWS Load Balancer Controller** install karte hain (`ingressClassName: alb`), jo exact isi tarah ki Ingress YAML se ek real **AWS Application Load Balancer (ALB)** bana deta hai!

---

## Stage 4: EKS Essentials — RBAC, Node Scheduling, NetworkPolicy & Helm

Yeh 4 concepts AWS EKS interviews aur company projects me **sabse zyada** pooche aur use kiye jaate hain:

### 4.1 RBAC (`ServiceAccount`, `Role`, `RoleBinding`) -> EKS IRSA / Pod Identity
Har user ya Pod ko cluster ki har cheez delete karne ka access nahi hona chahiye (**Least Privilege**).
- **Pod ki Identity** -> `ServiceAccount`
- **Permissions ki list** -> `Role` (kya kar sakta hai, jaise sirf `pods` ko `get`/`list`)
- **Dono ko jodna** -> `RoleBinding`
- **AWS EKS Magic (IRSA / EKS Pod Identity):** EKS me hum `ServiceAccount` ko ek **AWS IAM Role** se jod dete hain — toh aapka Pod bina `.env` me AWS keys rakhe S3 ya DynamoDB use kar sakta hai!

### 4.2 Node Scheduling (`nodeSelector` & `Taints / Tolerations`)
Day 1 se aapne dekha hoga ki aapke Pods kabhi `control-plane` node par nahi gaye — kyun? Kyunki `control-plane` par ek **Taint** (`NoSchedule`) laga hota hai!
- **Taint (Node par lock):** *"Mere upar sirf wahi Pod aaye jiske paas special key (`Toleration`) hai"* (jaise EKS me GPU ya Spot servers).
- **Node Label + `nodeSelector` (Pod ki demand):** *"Mujhe sirf usi Worker Node par chalna hai jahan `node-tier=app` label laga ho!"*

### Step 4.3: Live Try Karein (`06-rbac-and-scheduling.yaml`)
```powershell
# 1. Worker 1 node par 'node-tier=app' label lagayein
kubectl label nodes kodr-cluster-worker node-tier=app
kubectl get nodes --show-labels

# 2. RBAC + NodeSelector YAML apply karein
kubectl apply -f 06-rbac-and-scheduling.yaml

# 3. Check karein — Pod 100% 'kodr-cluster-worker' par hi gaya hoga!
kubectl get pod rbac-scheduling-demo -o wide
```

### 4.4 NetworkPolicy & Helm (2-Minute Overview)
1. **`NetworkPolicy` (Pod Firewall):** By default Kubernetes me koi bhi Pod kisi bhi Pod se baat kar sakta hai. Production EKS me hum rule lagate hain ki `mongodb` (`27017`) par **sirf `backend`** baat kar sake, `frontend` direct DB ko access na kare!
2. **`Helm` (Kubernetes ka `npm` / `apt`):** Jaise Node me `npm install` chalta hai, waise EKS me Prometheus, Grafana, ya AWS Load Balancer Controller **Helm** se 1 command (`helm install ...`) me install hote hain!

---

## Stage 5: Final EKS Cheat Sheet & Cleanup

1. Poora **`kind` -> AWS EKS Cheat Sheet** padh kar save kar lein: [EKS-CHEATSHEET.md](./EKS-CHEATSHEET.md)
2. Practice complete hone ke baad laptop ki RAM free karne ke liye cluster delete karein:
   ```powershell
   kind delete cluster --name kodr-cluster
   ```
   *(Jab dobara practice karni ho, `Day-1` me jakar `kind create cluster --config 01-kind-multi-node.yaml` chalayein — 20 second me naya cluster ready!)*

---

## Badhai Ho!
3 din me aapne **zero se lekar multi-node Kubernetes cluster, Deployments, Services, Local Docker Images, ConfigMaps, Secrets, Health Probes, MongoDB Persistent Volumes, HPA Autoscaling, NGINX Ingress, aur EKS RBAC/Scheduling** sab practically seekh liya!
