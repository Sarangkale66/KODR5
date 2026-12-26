# Kubernetes Step-by-Step with `kind` (3-Day Beginner + AWS EKS Guide)

> **Bilkul Zero-Se-Hero Student Guide:**  
> Pichhle folders (`8. Docker`, `9. Docker_Practice`) me aapne **Docker** aur **Docker Compose** seekha.  
> Ab aap **Kubernetes (K8s)** bilkul starting se seekhenge — **`kind` (Kubernetes IN Docker)** use karke, **bina kisi AWS account ya credit card ke**!  
> Aur sabse badi baat: yahan aap jo `kubectl` commands aur `.yaml` files likhoge, **90%+ wahi exact cheezein AWS EKS (Elastic Kubernetes Service) me use hoti hain.**

---

## 1. Docker vs Kubernetes — Asaan Bhasha Me

| Sawal | Docker / Docker Compose | Kubernetes (K8s) |
| :--- | :--- | :--- |
| **Kitni machines par chalta hai?** | Mostly **1 machine** (aapka laptop ya 1 server) | **Multiple machines (Nodes)** ka cluster |
| **Agar container crash ho jaye?** | Manual check ya basic restart | **Auto-Healing** — dead container ko turant naya bana deta hai |
| **Traffic badhne par scale?** | Manually command chalani padti hai | **HPA** — CPU/RAM dekh kar khud Pods badhata-ghatata hai |
| **Naya version bina downtime?** | Purana band -> naya chalu (thoda downtime) | **Rolling Update** — ek-ek Pod update hota hai, zero downtime |
| **Companies me kya use hota hai?** | Small/single-server projects | **AWS EKS**, GKE, AKS (Industry Standard) |

---

## 2. AWS Account Nahi Hai — Toh `kind` Kyun Use Kar Rahe Hain?

- **AWS EKS** me cluster chalane par AWS **hourly bill** lagata hai (Control Plane + EC2 servers ka charge).
- **`kind` (Kubernetes IN Docker)** aapke **Docker Desktop** ke andar hi real Kubernetes cluster bana deta hai — **100% Free!**
- Jab aap future me **AWS EKS** par kaam karoge, toh sirf **cluster banane ka tarika** (`kind` -> `eksctl`/AWS) aur **image upload karne ka tarika** (`kind load` -> `AWS ECR`) badlega — baaki aapki saari **YAML files aur `kubectl` commands bilkul same rahengi!**

---

## 3. Aapka 3-Day Learning Plan

| Day | Aaj Aap Kya Seekhoge? | Step-by-Step Stages | Folder |
| :--- | :--- | :--- | :--- |
| **Day 1** | **Setup, Cluster, Commands & First YAML** | 1. Kubernetes Architecture (Control Plane vs Worker)<br>2. Install **`kind`** & **`kubectl`** (Windows/Mac/Linux)<br>3. Apna pehla Cluster & **Multi-Node Cluster** banana<br>4. Basic **`kubectl`** commands (`get`, `run`, `logs`, `exec`, `describe`, `port-forward`)<br>5. Pehli **YAML** file (`Pod` & `Namespace`) | [Day-1/README.md](./Day-1/README.md) |
| **Day 2** | **Deployments, Networking, Apni App, Config & Health** | 1. `ReplicaSet` & `Deployment` (Self-healing, Scale, Rolling Update & Rollback)<br>2. `Service` (`ClusterIP`, `NodePort`, aur EKS `LoadBalancer`)<br>3. Apni khud ki Docker app cluster me chalana (`kind load`)<br>4. `ConfigMap` & `Secret` (`.env` ka Kubernetes version)<br>5. Health Checks (`livenessProbe`, `readinessProbe`) & CPU/RAM limits | [Day-2/README.md](./Day-2/README.md) |
| **Day 3** | **Storage, Autoscaling, Ingress & EKS Readiness** | 1. Permanent Storage (`PV`, `PVC`, `StorageClass` + **MongoDB**)<br>2. **Metrics Server + HPA** (Traffic badhne par khud Pods badhna)<br>3. **NGINX Ingress** (Ek URL `localhost` par `/api` aur `/` route karna)<br>4. **EKS Essentials** (`RBAC` / IRSA, `nodeSelector`, Taints, `NetworkPolicy`, Helm)<br>5. **`kind` vs AWS EKS Master Cheat Sheet** | [Day-3/README.md](./Day-3/README.md) |

---

## 4. Is Folder Me Kya-Kya Hai?

```text
10. Kubernetes/
├── README.md                  <- Aap abhi yahan hain (Overview)
├── demo-app/                  <- Aapki Node.js demo app (Day 2 & Day 3 practice ke liye)
├── Day-1/                     <- Install + Cluster + kubectl + First Pod & Namespace YAML
├── Day-2/                     <- Deployment + Service + ConfigMap + Secret + Health Probes
└── Day-3/                     <- Storage (MongoDB) + HPA + Ingress + RBAC + EKS Cheat Sheet
```

---

## 5. Shuru Karne Se Pehle Bas 1 Check

Aapke laptop par **Docker Desktop** installed aur **ON (Running)** hona chahiye. Terminal me check karein:
```powershell
docker ps
```
- Agar bina error ke table dikh jaye -> **Sab ready hai!**
- Agar error aaye `"Cannot connect to the Docker daemon"` -> Pehle **Docker Desktop** app open karein aur neeche green icon aane ka wait karein.

> **Chalo Day 1 start karte hain -> [Day-1/README.md](./Day-1/README.md)**
