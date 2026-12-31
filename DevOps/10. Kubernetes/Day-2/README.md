# Day 2: Deployments, Services, Apni App, ConfigMaps, Secrets & Health Checks

> **Prerequisite:** Day 1 wala `kodr-cluster` chal raha hona chahiye. Pehle check karein:
> ```powershell
> kubectl get nodes
> ```
> *(Teeno nodes `Ready` dikhne chahiye. Agar cluster deleted hai toh `Day-1` folder me `kind create cluster --config 01-kind-multi-node.yaml` chala lein.)*
>
> **Aaj Ka Target:** Aaj aap apni khud ki Node.js Docker app Kubernetes par chalayenge — **Auto-Healing, Load Balancing, Rolling Updates, ConfigMaps, Secrets aur Health Checks** ke saath!

---

## Stage 1: Pods Se Deployments Tak — Auto-Healing & Zero-Downtime

### 1.1 Akela Pod Kyun Kaafi Nahi Hai?
Day 1 me aapne dekha ki jab aap ek akela `Pod` delete karte ho, toh woh hamesha ke liye gayab ho jata hai!  
Real websites me aisa nahi chal sakta. Isliye hum direct Pod nahi banate — hum **`Deployment`** banate hain:
- **`Deployment`** -> **`ReplicaSet`** ko order deta hai (e.g., *"Hamesha 3 Pods chalte rehne chahiye!"*)
- **`ReplicaSet`** -> **`Pods`** par nazar rakhta hai; koi bhi Pod mara toh turant naya banata hai!

### 1.2 Pehla Deployment Apply Karein (`01-deployment.yaml`)
```powershell
cd "Day-2"
kubectl apply -f 01-deployment.yaml

kubectl get deployments
kubectl get replicasets
kubectl get pods -o wide
```
**Expected Output:** `web-deploy` ke **3 Pods** dikhenge, aur woh dono Worker Nodes (`kodr-cluster-worker` aur `kodr-cluster-worker2`) par baante hue honge!

### 1.3 Jaadu #1: Self-Healing Test Karein
```powershell
# Upar wali list se kisi ek Pod ka poora naam copy karke delete karein:
kubectl delete pod <POD_NAME>

# Turant pods check karein:
kubectl get pods
```
**Dekho:** Aapne 1 Pod delete kiya, par Kubernetes ne turant ek naya Pod create kar diya taaki count wapas `3` rahe!

### 1.4 Jaadu #2: Scaling (Traffic Badhne Par Pods Badhana)
```powershell
# 3 se 5 Pods karein
kubectl scale deployment web-deploy --replicas=5
kubectl get pods

# Wapas 3 Pods karein
kubectl scale deployment web-deploy --replicas=3
```

### 1.5 Jaadu #3: Rolling Update & Rollback (Zero Downtime!)
```powershell
# Nginx ko version 1.26 se 1.27 par update karein
kubectl set image deployment/web-deploy nginx=nginx:1.27-alpine

# Update kaise ho raha hai live dekhein (ek-ek Pod update hota hai, app band nahi hoti!):
kubectl rollout status deployment/web-deploy
kubectl rollout history deployment/web-deploy

# Agar naye version me bug ho, toh 1 command me pichhle version par wapas jayein:
kubectl rollout undo deployment/web-deploy
```

---

## Stage 2: Services — Pods Ko Fixed Address Dena

### 2.1 Service Kyun Chahiye?
Jab bhi koi Pod restart hota hai, use ek **naya IP address** milta hai. Toh ek Pod dusre Pod (ya browser) se kaise baat karega?  
Answer: **`Service`**!
- Service ek **fixed naam (DNS)** aur **fixed IP** deti hai.
- Jab 3 Pods chal rahe hote hain, toh Service aane wale traffic ko teeno Pods me barabar baant deti hai (**Load Balancing**)!

### 2.2 Service Type 1: `ClusterIP` (Sirf Cluster Ke Andar Baat Karne Ke Liye)
Yeh default type hota hai (jaise Backend Pod ka Database Pod se baat karna — bahar browser se open nahi hota).

```powershell
kubectl apply -f 02-service-clusterip.yaml
kubectl get svc
```

> **Note:** Kyunki `ClusterIP` sirf cluster ke **andar** kaam karta hai (aapke laptop ke browser me `http://web-clusterip` nahi khulega), isliye hum cluster ke andar ek temporary `curl` Pod chalakar test karenge:
```powershell
kubectl run test-curl --rm -it --restart=Never --image=curlimages/curl -- http://web-clusterip
```
**Expected Output:** HTML me `"Welcome to nginx!"` dikhega aur command khatam hote hi `test-curl` Pod apne aap delete ho jayega (`--rm` ki wajah se).

### 2.3 Service Type 2: `NodePort` (Apne Laptop Browser Se Open Karne Ke Liye)
[03-service-nodeport.yaml](./03-service-nodeport.yaml) me `nodePort: 30080` likha hai (jo Day 1 me aapke `kind` cluster config ke `hostPort: 30080` se juda hai).
```powershell
kubectl apply -f 03-service-nodeport.yaml
kubectl get svc
```
Ab apne laptop ka browser kholein aur open karein: **`http://localhost:30080`** -> **"Welcome to nginx!"** dikh jayega!

### 2.4 Service Type 3: `LoadBalancer` (AWS EKS Me Kya Hota Hai?)
- **`kind` (Local Laptop):** Agar aap YAML me `type: LoadBalancer` likhoge, toh `EXTERNAL-IP` hamesha `<pending>` rahega kyunki laptop par koi cloud load balancer nahi hota.
- **AWS EKS (Cloud):** Wahi exact `type: LoadBalancer` YAML likhne par **AWS automatically ek real Cloud Load Balancer (NLB/ALB) bana deta hai** aur aapko ek public URL de deta hai!

---

## Stage 3: Apna Khud Ka Docker App `kind` Me Chalana — Local ECR!

Ab hum `demo-app/` folder wali apni Node.js app ko Docker image banakar Kubernetes me chalayenge!

### Step 3.1: Docker Image Build Karein
Sabse pehle `10. Kubernetes` main folder me wapas aayein aur image build karein:
```powershell
cd ..
pwd   # Check karein aap '10. Kubernetes' folder ke andar hain
docker build -t kodr-app:v1 ./demo-app
docker images | findstr kodr-app
```
*(Mac/Linux users `grep kodr-app` use karein.)*

### Step 3.2: Sabse Common Beginner Error — `ImagePullBackOff`!
Agar aap seedha YAML me `image: kodr-app:v1` likh doge toh Pod **FAIL (`ImagePullBackOff` / `ErrImagePull`)** ho jayega!  
**Kyun?** Kyunki `kind` ke nodes (`kodr-cluster-worker`) alag Docker containers hain — unhe aapke laptop ki local Docker images dikhai nahi deti, woh internet par Docker Hub me dhoondne lagte hain!

### Step 3.3: `kind load docker-image` (AWS ECR Push Ka Local Equivalent!)
Is command se aap apni local image ko seedha `kind` cluster ke andar copy kar dete hain:
```powershell
kind load docker-image kodr-app:v1 --name kodr-cluster
```
> **AWS EKS Connection:**  
> - **`kind` me:** `kind load docker-image kodr-app:v1 --name kodr-cluster`  
> - **AWS EKS me:** `docker push <aws_account_id>.dkr.ecr.ap-south-1.amazonaws.com/kodr-app:v1` (Amazon ECR me upload karte hain).  
> Aur Deployment YAML me **`imagePullPolicy: IfNotPresent`** lagana mat bhoolna, warna K8s phir internet se download karne ki koshish karega!

---

## Stage 4: ConfigMaps & Secrets — `.env` File Ka Kubernetes Version!

Docker me aap `.env` file use karte the. Kubernetes me configuration Docker image ke andar nahi daalte — uske liye 2 resources hote hain:
1. **`ConfigMap`** -> Normal settings (`APP_TITLE`, `APP_ENV`, `PORT`)
2. **`Secret`** -> Passwords, API keys (`API_KEY`)

```powershell
cd "Day-2"
kubectl apply -f 04-configmap.yaml
kubectl apply -f 05-secret.yaml

# Verify karein
kubectl get configmaps
kubectl get secrets
kubectl describe configmap app-config
```

> **Dekho Secret Kaise Store Hota Hai:**  
> [05-secret.yaml](./05-secret.yaml) me humne `stringData` likha tha, par Kubernetes use automatically **base64** me encode karke save karta hai:
> ```powershell
> kubectl get secret app-secret -o yaml
> ```
> **AWS EKS Note:** Real EKS production me Secrets ko **AWS KMS** se encrypt kiya jata hai ya **AWS Secrets Manager** se connect kiya jata hai!

---

## Stage 5: Health Probes + Resource Limits + Apni App Live!

Ab [06-app-deployment.yaml](./06-app-deployment.yaml) aur [07-app-service.yaml](./07-app-service.yaml) open karke dekhein. Isme **4 production cheezein** hain jo har AWS EKS interview aur project me zaroori hoti hain:

1. **`resources.requests`** -> Scheduler ko batata hai is Pod ko kam se kam kitna CPU/RAM chahiye (`50m` CPU = 5% of 1 core, `64Mi` RAM).
2. **`resources.limits`** -> Max limit (`200m` CPU, `128Mi` RAM) taaki ek app poora server hang na kare.
3. **`readinessProbe`** -> Jab tak `GET /health` `200 OK` na de, Service us Pod par user traffic **nahi** bhejegi!
4. **`livenessProbe`** -> Agar chalte-chalte app atak jaye aur `/health` fail ho, toh Kubernetes khud Pod ko **restart** karega!

### Deploy & Browser Me Test Karein!
```powershell
kubectl apply -f 06-app-deployment.yaml
kubectl apply -f 07-app-service.yaml

# Wait karein jab tak READY 1/1 na ho jaye:
kubectl get pods -l app=kodr-app -o wide
```

Ab browser me open karein: **`http://localhost:30090`**!
- Page par **Served By Pod** dekhein aur **3-4 baar Refresh (F5)** dabayein!
- Har refresh par Pod ka naam badalta hua dikhega -> **Service khud Load Balancing kar rahi hai!**
- ConfigMap (`KODR5 Cloud Store`, `kind-staging`) aur Secret (`ko****65`) bhi page par inject ho chuke hain!

*(Optional check: `kubectl describe pod <KODR_APP_POD_NAME>` chalakar neeche **Liveness** aur **Readiness** probe ki settings dekh sakte hain.)*

### Bonus Practice: Bina Downtime App Version Update (`v1` -> `v2`)
```powershell
kubectl set env deployment/kodr-app-deploy APP_VERSION=v2
kubectl rollout status deployment/kodr-app-deploy
```
Browser refresh karein -> ab **`Version: v2`** dikhega!

---

## Day 2 End Check

Day 3 me yahi running apps kaam aayengi, toh abhi kuch delete na karein. Bas confirm karein sab running hai:
```powershell
kubectl get deploy,svc,pods
```

> **Next Step: Day 3 -> [../Day-3/README.md](../Day-3/README.md)** *(MongoDB Permanent Storage, HPA Autoscaling, NGINX Ingress & Complete AWS EKS Cheat Sheet!)*
