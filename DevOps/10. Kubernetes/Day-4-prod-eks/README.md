# Day 4: Deploy Everything on AWS EKS (Step-by-Step Commands Only)

## Step 1: Folder & Tools Check
```powershell
cd "${PWD}/Day-4-prod-eks"
docker ps
aws --version
eksctl version
helm version
kubectl version --client
```

## Step 2: AWS Login Check
```powershell
# First time only (enter Access Key, Secret Key, ap-south-1, json)
aws configure

# Verify AWS account
aws sts get-caller-identity
```

## Step 3: Set Variables (Same PowerShell Window Me Rakhein)
```powershell
$CLUSTER_NAME = "kodr-eks-cluster"
$REGION = "ap-northeast-2"
$ACCOUNT_ID = aws sts get-caller-identity --query Account --output text
$ECR_URI = "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com/kodr-app"
```

## Step 4: Create EKS Cluster & Connect `kubectl` (~15-20 min wait)
```powershell
eksctl create cluster -f 01-eks-cluster.yaml
aws eks update-kubeconfig --region $REGION --name $CLUSTER_NAME
kubectl config current-context
kubectl get nodes -o wide
kubectl get pods -A
```

## Step 5: Day 1 Commands, First Pod & Namespace on EKS
```powershell
kubectl run web1 --image=nginx:alpine --port=80
kubectl get pods -o wide
kubectl describe pod web1
kubectl logs web1
kubectl exec -it web1 -- sh
# Pod ke andar `ls` aur phir `exit` type karein
kubectl delete pod web1

kubectl apply -f ../Day-1/02-first-pod.yaml
kubectl apply -f ../Day-1/03-pod-with-env.yaml
kubectl apply -f ../Day-1/04-namespace.yaml
kubectl apply -f ../Day-1/02-first-pod.yaml -n kodr-dev
kubectl get pods -n kodr-dev

kubectl delete -f ../Day-1/02-first-pod.yaml
kubectl delete -f ../Day-1/03-pod-with-env.yaml
kubectl delete -f ../Day-1/02-first-pod.yaml -n kodr-dev
```

## Step 6: Day 2 Deployments, Self-Healing, Rolling Update & `ClusterIP` on EKS
```powershell
kubectl apply -f ../Day-2/01-deployment.yaml
kubectl get deployments
kubectl get pods -o wide

kubectl scale deployment web-deploy --replicas=5
kubectl get pods
kubectl scale deployment web-deploy --replicas=3

kubectl set image deployment/web-deploy nginx=nginx:1.27-alpine
kubectl rollout status deployment/web-deploy
kubectl rollout undo deployment/web-deploy

kubectl apply -f ../Day-2/02-service-clusterip.yaml
kubectl run test-curl --rm -it --restart=Never --image=curlimages/curl -- http://web-clusterip
```

## Step 7: Build `demo-app` Docker Image & Push to Amazon ECR
```powershell
aws ecr create-repository --repository-name kodr-app --region $REGION
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin "$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com"

docker build -t kodr-app:v1 ../demo-app
docker tag kodr-app:v1 "${ECR_URI}:v1"
docker push "${ECR_URI}:v1"
```

## Step 8: Deploy `demo-app` with ConfigMap, Secret, Probes & AWS LoadBalancer
```powershell
kubectl apply -f ../Day-2/04-configmap.yaml
kubectl apply -f ../Day-2/05-secret.yaml
(Get-Content 02-app-deployment.yaml) -replace "ECR_IMAGE_PLACEHOLDER", "${ECR_URI}:v1" | kubectl apply -f -
kubectl apply -f 03-app-service-lb.yaml

kubectl get pods -l app=kodr-app -o wide
kubectl get svc kodr-app-service -w
# EXTERNAL-IP milne ke baad Ctrl+C dabayein
```

```powershell
$LB_URL = kubectl get svc kodr-app-service -o jsonpath="{.status.loadBalancer.ingress[0].hostname}"
echo "http://$LB_URL"
curl.exe "http://$LB_URL"
curl.exe "http://$LB_URL/api/info"
```

## Step 9: Day 3 Storage on EKS (EBS CSI Driver + `gp3` + MongoDB)
```powershell
eksctl create iamserviceaccount `
  --name ebs-csi-controller-sa `
  --namespace kube-system `
  --cluster $CLUSTER_NAME `
  --region $REGION `
  --role-name "AmazonEKS_EBS_CSI_DriverRole_$CLUSTER_NAME" `
  --role-only `
  --attach-policy-arn arn:aws:iam::aws:policy/service-role/AmazonEBSCSIDriverPolicy `
  --approve

eksctl create addon `
  --cluster $CLUSTER_NAME `
  --name aws-ebs-csi-driver `
  --region $REGION `
  --service-account-role-arn "arn:aws:iam::${ACCOUNT_ID}:role/AmazonEKS_EBS_CSI_DriverRole_${CLUSTER_NAME}" `
  --force

kubectl get pods -n kube-system -l app.kubernetes.io/name=aws-ebs-csi-driver
```

```powershell
kubectl apply -f 04-gp3-storageclass.yaml
kubectl apply -f 05-mongo-pvc.yaml
kubectl apply -f ../Day-3/02-mongo-deployment.yaml
kubectl apply -f ../Day-3/03-mongo-service.yaml

kubectl get pvc
kubectl get pods -l app=mongodb -w
# Running (1/1) dikhne par Ctrl+C dabayein
```

```powershell
$MONGO_POD = kubectl get pods -l app=mongodb -o jsonpath="{.items[0].metadata.name}"
kubectl exec $MONGO_POD -- mongosh --quiet --eval "db.getSiblingDB('kodrdb').students.insertOne({name:'Prakhar', batch:'KODR5'})"
kubectl delete pod $MONGO_POD
kubectl wait --for=condition=ready pod -l app=mongodb --timeout=120s
$NEW_MONGO_POD = kubectl get pods -l app=mongodb -o jsonpath="{.items[0].metadata.name}"
kubectl exec $NEW_MONGO_POD -- mongosh --quiet --eval "db.getSiblingDB('kodrdb').students.find()"
```

## Step 10: Day 3 Metrics Server + HPA Auto-Scaling on EKS
```powershell
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
kubectl rollout status deployment/metrics-server -n kube-system
kubectl top nodes
kubectl top pods

kubectl apply -f ../Day-3/04-hpa.yaml
kubectl get hpa
```

```powershell
# Naye 2nd PowerShell window me run karein:
kubectl get hpa -w
```

```powershell
# 1st PowerShell window me CPU load bhejein:
curl.exe "http://$LB_URL/api/stress?seconds=90"
curl.exe "http://$LB_URL/api/stress?seconds=90"
curl.exe "http://$LB_URL/api/stress?seconds=90"
curl.exe "http://$LB_URL/api/stress?seconds=90"
```

## Step 11: Day 3 AWS Load Balancer Controller + ALB Ingress on EKS
```powershell
$CLUSTER_NAME = "kodr-eks-cluster"
$REGION = "ap-northeast-2"
$ACCOUNT_ID = aws sts get-caller-identity --query Account --output text

curl.exe -o iam_policy.json https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/main/docs/install/iam_policy.json
aws iam create-policy --policy-name AWSLoadBalancerControllerIAMPolicy --policy-document file://iam_policy.json

eksctl create iamserviceaccount `
  --cluster $CLUSTER_NAME `
  --namespace kube-system `
  --name aws-load-balancer-controller `
  --region $REGION `
  --role-name "AmazonEKSLoadBalancerControllerRole_$CLUSTER_NAME" `
  --attach-policy-arn "arn:aws:iam::${ACCOUNT_ID}:policy/AWSLoadBalancerControllerIAMPolicy" `
  --override-existing-serviceaccounts `
  --approve

helm repo add eks https://aws.github.io/eks-charts
helm repo update

$VPC_ID = aws eks describe-cluster --name $CLUSTER_NAME --region $REGION --query "cluster.resourcesVpcConfig.vpcId" --output text

helm install aws-load-balancer-controller eks/aws-load-balancer-controller `
  -n kube-system `
  --set clusterName=$CLUSTER_NAME `
  --set region=$REGION `
  --set vpcId=$VPC_ID `
  --set serviceAccount.create=false `
  --set serviceAccount.name=aws-load-balancer-controller

kubectl rollout status deployment/aws-load-balancer-controller -n kube-system
```

```powershell
kubectl apply -f 06-eks-ingress.yaml
kubectl get ingress kodr-ingress -w
# ADDRESS milne ke baad (~2-3 min) Ctrl+C dabayein
```

```powershell
$ALB_URL = kubectl get ingress kodr-ingress -o jsonpath="{.status.loadBalancer.ingress[0].hostname}"
echo "http://$ALB_URL"
curl.exe "http://$ALB_URL/"
curl.exe "http://$ALB_URL/api"
curl.exe "http://$ALB_URL/api/info"
```

## Step 12: Mandatory Cleanup (AWS Bill Bachane Ke Liye)
```powershell
$CLUSTER_NAME = "kodr-eks-cluster"
$REGION = "ap-south-1"

kubectl delete -f 06-eks-ingress.yaml
kubectl delete -f 03-app-service-lb.yaml
kubectl delete -f ../Day-3/02-mongo-deployment.yaml
kubectl delete -f 05-mongo-pvc.yaml
Start-Sleep -Seconds 60

eksctl delete cluster --name $CLUSTER_NAME --region $REGION --wait
aws ecr delete-repository --repository-name kodr-app --region $REGION --force
```
