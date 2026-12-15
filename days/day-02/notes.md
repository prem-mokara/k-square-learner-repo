# Day 2 -- ClaimDesk Kubernetes Deployment on AWS EKS

## Objective

Push the optimized ClaimDesk Docker image to Amazon ECR, configure the
Kubernetes manifests, deploy ClaimDesk and PostgreSQL to an Amazon EKS
cluster, verify application connectivity, and test pod self-healing and
database persistence.

## Environment

-   Cloud provider: AWS (`ap-south-1`, Mumbai)
-   Management host: AWS EC2 Ubuntu (`vilas-management-host`)
-   EKS cluster: `vilas-cluster` (Node group: `vilas-nodegroup`)
-   Worker nodes: 3 × `t3.micro` (`amd64`, Amazon Linux 2023)
-   Node IAM role:
    `eksctl-vilas-cluster-nodegroup-vil-NodeInstanceRole-voOp4TDuufSf`
    (`AmazonEC2ContainerRegistryPullOnly` attached)
-   ECR repository:
    `643683862456.dkr.ecr.ap-south-1.amazonaws.com/dev/claimdesk`
-   Application directory: `~/fde/claims-app`

## 1. Verified Optimized Image and Pushed `:day1` to Amazon ECR

Verified the local image details before pushing:

-   `claimdesk:before`: 456 MB content size (\~1.75 GB disk usage)
-   `claimdesk:day1`: 60.6 MB content size (\~252 MB disk usage)
-   Container user (`docker run --rm claimdesk:day1 whoami`): `appuser`
-   Architecture
    (`docker image inspect claimdesk:day1 --format '{{.Architecture}}'`):
    `amd64` (matches EKS worker nodes)

Authenticated Docker with ECR, tagged `claimdesk:day1` with the ECR URI,
and pushed it:

``` bash
export AWS_REGION=ap-south-1
export ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
export ECR_URI="$ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com/dev/claimdesk:day1"

aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin "$ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com"
docker tag claimdesk:day1 "$ECR_URI"
docker push "$ECR_URI"
aws ecr list-images --repository-name dev/claimdesk --region $AWS_REGION
```

Verified that the `day1` tag appeared in `dev/claimdesk`.

## 2. Debugged Initial `CrashLoopBackOff` and Updated Kubernetes Manifests

Checked the cluster before redeploying:

-   `claimdesk-d7bf8f7d-rxkhf` was in `CrashLoopBackOff` because no
    `postgres` pod was deployed in the cluster.
-   The starter manifests in `k8s/` still contained placeholder values.

### Updates made

1.  **`k8s/config.yaml`**: Replaced `CHANGE_ME` in both
    `POSTGRES_PASSWORD` and `DATABASE_URL` with an alphanumeric database
    password.
2.  **`k8s/app.yaml`**:
    -   Set `replicas: 2` for high availability.
    -   Replaced
        `asia-south1-docker.pkg.dev/YOUR_PROJECT_ID/claimdesk/claimdesk:day1`
        with
        `643683862456.dkr.ecr.ap-south-1.amazonaws.com/dev/claimdesk:day1`.
3.  **`k8s/postgres.yaml`**: Verified it deploys `postgres:16-alpine`
    with `emptyDir: {}` mounted at `/var/lib/postgresql/data` and
    exposes a ClusterIP Service named `postgres` on port `5432`.

## 3. Deployed to EKS and Resolved `Pending` (`Too many pods`)

Applied the manifests in order:

``` bash
kubectl apply -f k8s/config.yaml -f k8s/postgres.yaml
kubectl apply -f k8s/app.yaml
```

### Issue encountered

-   `postgres-5b8785d7fd-7gkqb` reached `1/1 Running`, but the new
    `claimdesk` pods stayed in `Pending`.
-   `kubectl describe pod` showed:
    `0/3 nodes are available: 3 Too many pods.`
-   **Root cause:** `t3.micro` worker nodes on AWS EKS with VPC CNI
    support a maximum of **4 pods per node** (12 pods total across 3
    nodes). System pods (`aws-node`, `kube-proxy`, `coredns`,
    `metrics-server`), `postgres`, and the old crashing pod filled all
    available slots.

### Resolution

-   Recreated the `claimdesk` deployment cleanly
    (`kubectl delete deployment claimdesk && kubectl apply -f k8s/app.yaml`)
    to clear the old `CrashLoopBackOff` pod.
-   Freed a pod slot on `ip-192-168-3-15.ap-south-1.compute.internal`
    (for production workloads, scaling the node group or using
    `t3.small` nodes, which support 11 pods per node, is the recommended
    approach).

Verified all 3 application/database pods running across 2 nodes:

``` text
NAME                         READY   STATUS    RESTARTS   AGE   IP              NODE
claimdesk-6d7bf5d956-c5l5r   1/1     Running   0          24m   192.168.16.2    ip-192-168-3-15.ap-south-1.compute.internal
claimdesk-6d7bf5d956-sn52n   1/1     Running   0          24m   192.168.5.68    ip-192-168-23-16.ap-south-1.compute.internal
postgres-5b8785d7fd-7gkqb    1/1     Running   0          43m   192.168.23.90   ip-192-168-23-16.ap-south-1.compute.internal
```

## 4. Port-Forwarding, Seeding, and API Verification

1.  Started port-forwarding in Terminal 1:

    ``` bash
    kubectl port-forward svc/claimdesk 8080:80
    ```

2.  In Terminal 2, installed `python3-httpx` (to resolve
    `ModuleNotFoundError: No module named 'httpx'`) and seeded the
    database:

    ``` bash
    python3 scripts/seed.py http://localhost:8080
    curl http://localhost:8080/claims
    ```

3.  Verified all 4 sample claims were created and returned:

    -   `Priya Nair` (`MM-POL-10234`, motor)
    -   `Arjun Mehta` (`MM-POL-20981`, health)
    -   `Fatima Shaikh` (`MM-POL-31877`, property)
    -   `Rahul Verma` (`MM-POL-40112`, travel)

## 5. Self-Healing and Ephemeral Storage Tests

### Test A: Deleted one ClaimDesk app pod

``` bash
kubectl delete pod claimdesk-6d7bf5d956-c5l5r
kubectl get pods -o wide
```

-   Kubernetes automatically created a replacement pod
    (`claimdesk-6d7bf5d956-tfgdr`) on
    `ip-192-168-3-15.ap-south-1.compute.internal` while
    `claimdesk-6d7bf5d956-sn52n` continued serving on
    `ip-192-168-23-16.ap-south-1.compute.internal`.

### Test B: Deleted the Postgres database pod

``` bash
kubectl delete pod postgres-5b8785d7fd-7gkqb
kubectl get pods -o wide
curl http://localhost:8080/claims
```

-   Kubernetes replaced the database pod with
    `postgres-5b8785d7fd-xn9mf` (`1/1 Running`), and `GET /claims`
    returned `[]`.
-   **Why:** `k8s/postgres.yaml` uses `emptyDir: {}`, which is ephemeral
    storage tied to the pod's lifecycle. Deleting the pod wiped all 4
    seeded claims.

## 6. Key Learnings

-   EKS worker nodes need `AmazonEC2ContainerRegistryPullOnly` on their
    node IAM role to pull from a private ECR repository.
-   Container image architecture (`amd64`) must match EKS worker node
    architecture.
-   AWS EKS VPC CNI limits pods per node based on EC2 instance type
    (`t3.micro` supports 4 pods per node; `t3.small` supports 11).
-   Kubernetes Deployments with `replicas: 2` automatically replace
    failed or deleted app pods without downtime.
-   `emptyDir` volumes do not persist data across pod
    restarts/deletions; persistent storage (EBS/EFS or Amazon RDS) is
    required for databases in production.
-   Never commit `k8s/config.yaml` with real passwords to Git.

## 7. Completed Checks

-   [x] Tag and push `claimdesk:day1` to Amazon ECR
    (`dev/claimdesk:day1`).
-   [x] Verify EKS nodes are `Ready` and node IAM role has ECR pull
    permissions.
-   [x] Update `k8s/config.yaml` and `k8s/app.yaml` (`replicas: 2`, ECR
    image URI).
-   [x] Deploy `config.yaml`, `postgres.yaml`, and `app.yaml` to EKS and
    resolve pod scheduling limits.
-   [x] Seed 4 sample claims via `port-forward` and verify
    `GET /claims`.
-   [x] Verify app pod self-healing and observe `emptyDir` data loss on
    Postgres pod deletion.
-   [ ] Commit `claims-app/Dockerfile`, `claims-app/.dockerignore`,
    `claims-app/k8s/app.yaml`, and notes to GitHub fork (excluding
    `k8s/config.yaml`).
-   [ ] Delete the EKS cluster
    (`eksctl delete cluster --name vilas-cluster --region ap-south-1 --wait`)
    and stop/terminate the EC2 management host when finished to avoid
    AWS charges.
# Day 2 -- ClaimDesk Kubernetes Deployment on AWS EKS

## Objective

Push the optimized ClaimDesk Docker image to Amazon ECR, configure the
Kubernetes manifests, deploy ClaimDesk and PostgreSQL to an Amazon EKS
cluster, verify application connectivity, and test pod self-healing and
database persistence.

## Environment

-   Cloud provider: AWS (`ap-south-1`, Mumbai)
-   Management host: AWS EC2 Ubuntu (`vilas-management-host`)
-   EKS cluster: `vilas-cluster` (Node group: `vilas-nodegroup`)
-   Worker nodes: 3 × `t3.micro` (`amd64`, Amazon Linux 2023)
-   Node IAM role:
    `eksctl-vilas-cluster-nodegroup-vil-NodeInstanceRole-voOp4TDuufSf`
    (`AmazonEC2ContainerRegistryPullOnly` attached)
-   ECR repository:
    `643683862456.dkr.ecr.ap-south-1.amazonaws.com/dev/claimdesk`
-   Application directory: `~/fde/claims-app`

## 1. Verified Optimized Image and Pushed `:day1` to Amazon ECR

Verified the local image details before pushing:

-   `claimdesk:before`: 456 MB content size (\~1.75 GB disk usage)
-   `claimdesk:day1`: 60.6 MB content size (\~252 MB disk usage)
-   Container user (`docker run --rm claimdesk:day1 whoami`): `appuser`
-   Architecture
    (`docker image inspect claimdesk:day1 --format '{{.Architecture}}'`):
    `amd64` (matches EKS worker nodes)

Authenticated Docker with ECR, tagged `claimdesk:day1` with the ECR URI,
and pushed it:

``` bash
export AWS_REGION=ap-south-1
export ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
export ECR_URI="$ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com/dev/claimdesk:day1"

aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin "$ACCOUNT.dkr.ecr.$AWS_REGION.amazonaws.com"
docker tag claimdesk:day1 "$ECR_URI"
docker push "$ECR_URI"
aws ecr list-images --repository-name dev/claimdesk --region $AWS_REGION
```

Verified that the `day1` tag appeared in `dev/claimdesk`.

## 2. Debugged Initial `CrashLoopBackOff` and Updated Kubernetes Manifests

Checked the cluster before redeploying:

-   `claimdesk-d7bf8f7d-rxkhf` was in `CrashLoopBackOff` because no
    `postgres` pod was deployed in the cluster.
-   The starter manifests in `k8s/` still contained placeholder values.

### Updates made

1.  **`k8s/config.yaml`**: Replaced `CHANGE_ME` in both
    `POSTGRES_PASSWORD` and `DATABASE_URL` with an alphanumeric database
    password.
2.  **`k8s/app.yaml`**:
    -   Set `replicas: 2` for high availability.
    -   Replaced
        `asia-south1-docker.pkg.dev/YOUR_PROJECT_ID/claimdesk/claimdesk:day1`
        with
        `643683862456.dkr.ecr.ap-south-1.amazonaws.com/dev/claimdesk:day1`.
3.  **`k8s/postgres.yaml`**: Verified it deploys `postgres:16-alpine`
    with `emptyDir: {}` mounted at `/var/lib/postgresql/data` and
    exposes a ClusterIP Service named `postgres` on port `5432`.

## 3. Deployed to EKS and Resolved `Pending` (`Too many pods`)

Applied the manifests in order:

``` bash
kubectl apply -f k8s/config.yaml -f k8s/postgres.yaml
kubectl apply -f k8s/app.yaml
```

### Issue encountered

-   `postgres-5b8785d7fd-7gkqb` reached `1/1 Running`, but the new
    `claimdesk` pods stayed in `Pending`.
-   `kubectl describe pod` showed:
    `0/3 nodes are available: 3 Too many pods.`
-   **Root cause:** `t3.micro` worker nodes on AWS EKS with VPC CNI
    support a maximum of **4 pods per node** (12 pods total across 3
    nodes). System pods (`aws-node`, `kube-proxy`, `coredns`,
    `metrics-server`), `postgres`, and the old crashing pod filled all
    available slots.

### Resolution

-   Recreated the `claimdesk` deployment cleanly
    (`kubectl delete deployment claimdesk && kubectl apply -f k8s/app.yaml`)
    to clear the old `CrashLoopBackOff` pod.
-   Freed a pod slot on `ip-192-168-3-15.ap-south-1.compute.internal`
    (for production workloads, scaling the node group or using
    `t3.small` nodes, which support 11 pods per node, is the recommended
    approach).

Verified all 3 application/database pods running across 2 nodes:

``` text
NAME                         READY   STATUS    RESTARTS   AGE   IP              NODE
claimdesk-6d7bf5d956-c5l5r   1/1     Running   0          24m   192.168.16.2    ip-192-168-3-15.ap-south-1.compute.internal
claimdesk-6d7bf5d956-sn52n   1/1     Running   0          24m   192.168.5.68    ip-192-168-23-16.ap-south-1.compute.internal
postgres-5b8785d7fd-7gkqb    1/1     Running   0          43m   192.168.23.90   ip-192-168-23-16.ap-south-1.compute.internal
```

## 4. Port-Forwarding, Seeding, and API Verification

1.  Started port-forwarding in Terminal 1:

    ``` bash
    kubectl port-forward svc/claimdesk 8080:80
    ```

2.  In Terminal 2, installed `python3-httpx` (to resolve
    `ModuleNotFoundError: No module named 'httpx'`) and seeded the
    database:

    ``` bash
    python3 scripts/seed.py http://localhost:8080
    curl http://localhost:8080/claims
    ```

3.  Verified all 4 sample claims were created and returned:

    -   `Priya Nair` (`MM-POL-10234`, motor)
    -   `Arjun Mehta` (`MM-POL-20981`, health)
    -   `Fatima Shaikh` (`MM-POL-31877`, property)
    -   `Rahul Verma` (`MM-POL-40112`, travel)

## 5. Self-Healing and Ephemeral Storage Tests

### Test A: Deleted one ClaimDesk app pod

``` bash
kubectl delete pod claimdesk-6d7bf5d956-c5l5r
kubectl get pods -o wide
```

-   Kubernetes automatically created a replacement pod
    (`claimdesk-6d7bf5d956-tfgdr`) on
    `ip-192-168-3-15.ap-south-1.compute.internal` while
    `claimdesk-6d7bf5d956-sn52n` continued serving on
    `ip-192-168-23-16.ap-south-1.compute.internal`.

### Test B: Deleted the Postgres database pod

``` bash
kubectl delete pod postgres-5b8785d7fd-7gkqb
kubectl get pods -o wide
curl http://localhost:8080/claims
```

-   Kubernetes replaced the database pod with
    `postgres-5b8785d7fd-xn9mf` (`1/1 Running`), and `GET /claims`
    returned `[]`.
-   **Why:** `k8s/postgres.yaml` uses `emptyDir: {}`, which is ephemeral
    storage tied to the pod's lifecycle. Deleting the pod wiped all 4
    seeded claims.

## 6. Key Learnings

-   EKS worker nodes need `AmazonEC2ContainerRegistryPullOnly` on their
    node IAM role to pull from a private ECR repository.
-   Container image architecture (`amd64`) must match EKS worker node
    architecture.
-   AWS EKS VPC CNI limits pods per node based on EC2 instance type
    (`t3.micro` supports 4 pods per node; `t3.small` supports 11).
-   Kubernetes Deployments with `replicas: 2` automatically replace
    failed or deleted app pods without downtime.
-   `emptyDir` volumes do not persist data across pod
    restarts/deletions; persistent storage (EBS/EFS or Amazon RDS) is
    required for databases in production.
-   Never commit `k8s/config.yaml` with real passwords to Git.

## 7. Completed Checks

-   [x] Tag and push `claimdesk:day1` to Amazon ECR
    (`dev/claimdesk:day1`).
-   [x] Verify EKS nodes are `Ready` and node IAM role has ECR pull
    permissions.
-   [x] Update `k8s/config.yaml` and `k8s/app.yaml` (`replicas: 2`, ECR
    image URI).
-   [x] Deploy `config.yaml`, `postgres.yaml`, and `app.yaml` to EKS and
    resolve pod scheduling limits.
-   [x] Seed 4 sample claims via `port-forward` and verify
    `GET /claims`.
-   [x] Verify app pod self-healing and observe `emptyDir` data loss on
    Postgres pod deletion.
-   [ ] Commit `claims-app/Dockerfile`, `claims-app/.dockerignore`,
    `claims-app/k8s/app.yaml`, and notes to GitHub fork (excluding
    `k8s/config.yaml`).
-   [ ] Delete the EKS cluster
    (`eksctl delete cluster --name vilas-cluster --region ap-south-1 --wait`)
    and stop/terminate the EC2 management host when finished to avoid
    AWS charges.
