# `kind` (Local Laptop) vs AWS EKS (Cloud Production) — Complete Cheat Sheet

> **Golden Rule:** Aapne 3 din me jitni bhi `.yaml` files aur `kubectl` commands seekhi hain, woh **AWS EKS me bhi 100% same chalti hain!**  
> Sirf infrastructure wala layer (Cluster banana, Cloud Load Balancer, EBS Storage, IAM) AWS handle karta hai.

---

## 1. Side-by-Side Mapping Table

| Concept / Task | `kind` (Aapke Laptop Par) | AWS EKS (Company / Cloud Me) | Kya Badalta Hai? |
| :--- | :--- | :--- | :--- |
| **Cluster Banana** | `kind create cluster --config 01-kind-multi-node.yaml` | `eksctl create cluster` ya Terraform / AWS Console | Control Plane AWS manage karta hai (\$0.10/hr) |
| **kubeconfig Connect** | Automatic (`kind-kodr-cluster`) | `aws eks update-kubeconfig --region ap-south-1 --name prod-eks` | Context switch karne ka command |
| **Worker Nodes** | Docker containers (`worker`, `worker2`) | **EC2 Managed Node Groups** ya **AWS Fargate** | Virtual machines instead of Docker containers |
| **Docker Image Store** | `kind load docker-image kodr-app:v1 --name kodr-cluster` | `docker push <acct>.dkr.ecr.ap-south-1.amazonaws.com/kodr-app:v1` | Local load ki jagah **Amazon ECR** |
| **Internal Networking** | `Service` (`ClusterIP` + CoreDNS) | `Service` (`ClusterIP` + CoreDNS) | **ZERO CHANGE!** |
| **Public Load Balancer** | `NodePort` (`30080`/`30090`) | `type: LoadBalancer` (AWS khud **NLB/ALB** banata hai) | EKS me `EXTERNAL-IP` real AWS URL milta hai |
| **Ingress (Routing)** | `ingress-nginx` controller (`ingressClassName: nginx`) | **AWS Load Balancer Controller** (`ingressClassName: alb`) | YAML almost same, bas class & annotations badalte hain |
| **Permanent Storage** | `StorageClass: standard` (`rancher.io/local-path`) | **EBS CSI Driver** (`StorageClass: gp3`) ya **EFS CSI** | Sirf `storageClassName` badalta hai (`gp3`) |
| **Pod Autoscaling** | `Metrics Server` + `HPA` (`autoscaling/v2`) | `Metrics Server` + `HPA` (`autoscaling/v2`) | **ZERO CHANGE!** |
| **Node Autoscaling** | Fixed `worker` nodes | **Karpenter** ya **Cluster Autoscaler** (EC2 add/remove) | Jab Pods `Pending` hon, naya EC2 khud jud jata hai |
| **Pod Permissions (IAM)** | `ServiceAccount` + `Role` + `RoleBinding` | **IRSA** / **EKS Pod Identity** (ServiceAccount -> AWS IAM Role) | Bina AWS Access Key dale Pod S3/DynamoDB access karta hai |
| **Secrets Security** | `Secret` (Base64 encoded) | KMS Encryption + **AWS Secrets Manager** CSI Driver | Extra encryption & rotation |
| **Add-ons Install** | `kubectl apply -f ...` | **Helm** (`helm install ...`) ya EKS Add-ons | 1 command me production tools install hote hain |

---

## 2. Top 5 Kubernetes Errors & Turant Fix Karne Ka Tarika

Jab bhi koi Pod `Running` na dikhe, hamesha yeh 2 commands chalayein:
```powershell
kubectl get pods
kubectl describe pod <POD_NAME>
kubectl logs <POD_NAME>
```

| Status / Error | Asli Matlab | Kaise Fix Karein? |
| :--- | :--- | :--- |
| **`ImagePullBackOff` / `ErrImagePull`** | Kubernetes ko Docker image nahi mili | `kind` me image load karna bhool gaye (`kind load docker-image ...`), ya `imagePullPolicy: IfNotPresent` miss hua, ya image tag galat hai. |
| **`CrashLoopBackOff`** | Container start hua aur code error se turant crash ho gaya | `kubectl logs <POD_NAME> --previous` check karein (syntax error, wrong DB URL, missing `PORT`). |
| **`Pending`** | Scheduler ko Pod chalane ke liye koi Node nahi mila | `kubectl describe pod <POD_NAME>` dekhein: CPU/RAM kam hai, PVC bind nahi hua, ya `nodeSelector`/taint match nahi hua. |
| **`CreateContainerConfigError`** | Pod jis `ConfigMap` ya `Secret` ko dhoond raha hai, woh exist nahi karta | Check karein `ConfigMap`/`Secret` usi same Namespace me bana hai ya naam spelling exact match karti hai. |
| **`OOMKilled` (Exit Code 137)** | App ne `resources.limits.memory` se zyada RAM kha li | App me memory leak check karein ya `limits.memory` (e.g. `128Mi` -> `256Mi`) badhayein. |

---

## 3. AWS EKS Interview Quick Revision (1-Minute Answers)

1. **Pod vs Deployment?** Pod ek single instance hai (delete hua toh wapas nahi aata). Deployment ReplicaSet ke through desired count maintain karta hai aur rolling updates deta hai.
2. **ClusterIP vs NodePort vs LoadBalancer vs Ingress?**
   - `ClusterIP`: Internal Pod-to-Pod (DB).
   - `NodePort`: Dev/testing port (`30000-32767`).
   - `LoadBalancer`: Har Service ke liye alag Cloud LB (mehenga).
   - `Ingress`: **1 Load Balancer** ke peeche multiple path/domain routes (`/api`, `/`, `admin.site.com`).
3. **`readinessProbe` vs `livenessProbe`?**
   - `readinessProbe`: Fail hua toh **Service traffic bhejna band** karti hai (Pod restart nahi hota).
   - `livenessProbe`: Fail hua toh **kubelet Pod restart** karta hai.
4. **EKS me Pod ko S3 access kaise dete hain?** Hardcoded keys se nahi — **`ServiceAccount` + IRSA / EKS Pod Identity** se!
