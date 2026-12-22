# Day 4 -- ClaimDesk Kubernetes Application Lifecycle Management

## Objective

Deploy and manage ClaimDesk on Kubernetes: version images v1/v2 on Docker Hub, deploy to the
class cluster, rolling update, rollback, manual scaling, and self-healing.

## Environment

- Cluster: kubeadm, 2 nodes (`kmaster` control-plane v1.36.8, `kworker`), created in class
- Registry: Docker Hub `premmokara/claimdesk` (tags `v1`, `v2`, public)
- App: FastAPI ClaimDesk (repo `claims-app/`), NodePort Service `claim-service` on 30080
- Database: in-cluster Postgres (`postgres:16-alpine`), Service `postgres:5432`,
  Secret `claimdesk-secret` =
  `postgresql://postgres:claimdesk123@postgres:5432/claimdesk`
  (verified to match the postgres pod env: `POSTGRES_DB=claimdesk`, `POSTGRES_USER=postgres`)

## Task 1 -- Build and publish v1

Built the Day 1 image with tag `v1`, ran it on the `claims-net` network with the `claims-db`
Postgres container, and verified the endpoints:

- `GET /health` -> `{"status":"ok"}`
- `GET /claims` -> listed claims
- `POST /claims` -> claim created and retrieved back

Pushed `premmokara/claimdesk:v1` to Docker Hub and confirmed the tag on
`hub.docker.com/r/premmokara/claimdesk/tags`.

## Task 2 -- Build and publish v2

Changed `GET /claims` in `claims-app/app/main.py` to lowercase the description on read
(rows are dicts, so only the response changes, not the stored data):

```python
rows = conn.execute("SELECT * FROM claims ORDER BY id DESC LIMIT %s", (limit,)).fetchall()
for row in rows:
    row["description"] = row["description"].lower()
return rows
```

Built `premmokara/claimdesk:v2`, ran v1 on port 8080 and v2 on 8081 against the same database,
and pushed v2. Result:

| Tag | `GET /claims` description |
|---|---|
| v1 | `Created from Kubernetes`, `Car damaged in a road accident` (original case) |
| v2 | `created from kubernetes`, `car damaged in a road accident` (lowercase) |

Both tags visible in the Docker Hub repository.

<img width="1896" height="550" alt="Screenshot 2026-12-17 162516" src="https://github.com/user-attachments/assets/eca6a257-4364-46b0-a1a9-19dbe2ac389f" />


## Task 3 -- Deploy v1 on the class cluster

The cluster already ran the class demo deployment (`claimdeploy`, 3 replicas of
`vilasvarghese/claim:v1`) with Postgres and Secrets in place. Verified the Secret matched the
Postgres pod, then:

```bash
kubectl set image deployment/claimdeploy claim=premmokara/claimdesk:v1
kubectl scale deployment claimdeploy --replicas=2
kubectl rollout status deployment/claimdeploy   # "successfully rolled out"
```

Verified over the NodePort:

- `POST /claims` created claim id 2 (`MM-POL-50001`, "K8s Verify")
- `GET /claims` returned ids 1 and 2 -- existing claim records accessible
- `kubectl get pods -o wide` showed 2 x `1/1 Running` on kworker

<img width="1886" height="250" alt="image" src="https://github.com/user-attachments/assets/0f2aa440-336c-499a-b568-2eecf9cf9aac" />


```bash
kubectl get pods -o wide
kubectl get deploy claimdeploy -o yaml | grep image
```

**Screenshot 03 -- paste here** (claim created and retrieved, POST/GET round-trip):

```bash
NODE_IP=$(kubectl get nodes -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
curl -X POST http://$NODE_IP:30080/claims -H "Content-Type: application/json" \
  -d '{"policy_number":"MM-POL-50001","customer_name":"K8s Verify","claim_type":"motor","amount":15000.00,"description":"Created from Kubernetes"}'
curl http://$NODE_IP:30080/claims
```

<img width="1896" height="190" alt="image" src="https://github.com/user-attachments/assets/da9aeb2a-2b0a-468a-9605-df5e77cb3b0b" />


## Task 4 -- Rolling update v1 -> v2

```bash
kubectl set image deployment/claimdeploy claim=premmokara/claimdesk:v2
kubectl rollout status deployment/claimdeploy   # successfully rolled out
kubectl get rs
```

Observed ReplicaSets (the complete revision lineage):

```text
claimdeploy-575c48866d   2 2 2   <- active: v2
claimdeploy-559d64d775   0 0 0   <- previous: v1
claimdeploy-5979679cbc   0 0 0   <- class demo image (was 3 replicas)
claimdeploy-d68dfb945    0 0 0   <- earliest revision
```

**What Kubernetes did internally:** the Deployment did not touch pods -- it created a new
ReplicaSet (new revision) and shifted in two directions at once: the old RS scaled
2 -> 1 -> 0 while the new RS scaled 0 -> 1 -> 2, one pod at a time. With 2 replicas and
default `maxSurge`/`maxUnavailable` of 25%, it briefly ran 3 pods so availability never
dropped to zero. That controlled shift is why the update was seamless.

`GET /claims` during v2 returned all descriptions in lowercase (screenshot in submission), and
claims 1 and 2 were still retrievable -- data lives in Postgres, which the app upgrade never
touched.

**Screenshot 04 -- paste here** (rolling update v1 -> v2):

```bash
kubectl set image deployment/claimdeploy claim=premmokara/claimdesk:v2
kubectl rollout status deployment/claimdeploy
kubectl get rs
```

<img width="1802" height="428" alt="image" src="https://github.com/user-attachments/assets/ab5c64ed-1d2e-4c5a-b1f2-6237b49a6cf9" />


**Screenshot 05 -- paste here** (v2 behaviour, lowercase descriptions):

```bash
curl http://$NODE_IP:30080/claims
```

<img width="1897" height="122" alt="image" src="https://github.com/user-attachments/assets/7afc4f18-3fa7-4fc3-9fc5-115c72dbfb7a" />


## Task 5 -- Rollback v2 -> v1 (simulated defect)

```bash
kubectl rollout history deployment/claimdeploy   # REVISIONS 1..4
kubectl rollout undo deployment/claimdeploy      # "rolled back"
kubectl rollout status deployment/claimdeploy    # successfully rolled out
kubectl get deploy claimdeploy -o yaml | grep image   # premmokara/claimdesk:v1
```

Pods came back from RS `559d64d775` (the v1 generation) with new names, 18s old:

```text
claimdeploy-559d64d775-m6667   1/1 Running   10.44.0.4   kworker
claimdeploy-559d64d775-t7qnf   1/1 Running   10.44.0.5   kworker
```

`GET /claims` restored the original case
(`"description":"Created from Kubernetes"`, `"Car damaged in a road accident"`)
-- rollback verified.

**Internally:** `undo` did not rebuild anything; it re-scaled the existing v1 ReplicaSet to 2
and the v2 RS to 0. Revision history is kept in Deployment metadata, which is why rollback is
near-instant and why `rollout history` lists every change (including the class demo's earlier
revisions).

**Screenshot 06 -- paste here** (rollback v2 -> v1):

```bash
kubectl rollout history deployment/claimdeploy
kubectl rollout undo deployment/claimdeploy
kubectl rollout status deployment/claimdeploy
kubectl get deploy claimdeploy -o yaml | grep image
curl http://$NODE_IP:30080/claims        # original case is back
```

<img width="1917" height="475" alt="image" src="https://github.com/user-attachments/assets/2ab6fb7f-5d87-4c09-9df2-b727f3719604" />


## Task 6 -- Manual scaling

```bash
kubectl scale deployment claimdeploy --replicas=5
kubectl get pods -l app=claimdeploy -o wide
```

All five pods `1/1 Running` (IPs `10.44.0.3`-`.7`, all on kworker). During scale-up the new
pods passed through `Pending`/`ContainerCreating` (scheduling, image already present) to
`Running` within seconds.

Load balancing verified with the `/info` endpoint -- 5 requests hit 4 distinct pod hostnames
(`m8rdn`, `t7qnf`, `lh7n4`, `945b6`; one repeat is normal with round-robin distribution over
5 pods):

```json
{"env":"dev","host":"claimdeploy-559d64d775-m8rdn","pid":1}
{"env":"dev","host":"claimdeploy-559d64d775-t7qnf","pid":1}
{"env":"dev","host":"claimdeploy-559d64d775-lh7n4","pid":1}
{"env":"dev","host":"claimdeploy-559d64d775-t7qnf","pid":1}
{"env":"dev","host":"claimdeploy-559d64d775-945b6","pid":1}
```

```bash
kubectl scale deployment claimdeploy --replicas=1
kubectl get pods -l app=claimdeploy -w
# 4 pods went Terminating and disappeared; survivor: t7qnf
curl http://$NODE_IP:30080/health    # {"status":"ok"} -- still serving
```

**Internally:** the ReplicaSet controller only reconciles desired vs actual replica count --
it creates or deletes pods, it never restarts existing ones. The Service's Endpoints list
updated automatically as pods came and went, so traffic never broke during scale-down.

**Screenshot 07 -- paste here** (scale up 2 -> 5):

```bash
kubectl scale deployment claimdeploy --replicas=5
kubectl get pods -l app=claimdeploy -o wide
```

<img width="1892" height="180" alt="image" src="https://github.com/user-attachments/assets/13564892-a04b-4fea-8fea-49d79c4fcc8e" />


**Screenshot 08 -- paste here** (traffic served across the 5 replicas):

```bash
for i in 1 2 3 4 5; do curl -s http://$NODE_IP:30080/info; echo; done
```

<img width="1217" height="130" alt="image" src="https://github.com/user-attachments/assets/a4429fa7-5631-40e3-9f4e-0a151746ccfb" />


**Screenshot 09 -- paste here** (scale down 5 -> 1):

```bash
kubectl scale deployment claimdeploy --replicas=1
kubectl get pods -l app=claimdeploy -w        # watch the 4 pods Terminating
curl http://$NODE_IP:30080/health
```

<img width="1387" height="578" alt="image" src="https://github.com/user-attachments/assets/452f6808-abfd-4362-8a11-4a4301ecd12f" />


## Task 7 -- Self-healing

Scaled back to 3 replicas, then demonstrated both recovery mechanisms.

**1. Replacement pod (ReplicaSet controller):** deleted one running pod -- the ReplicaSet
created a brand-new pod (different name, fresh age, new IP) to restore the count to 3.
Deleting a pod is not a crash; only the controller's reconciliation replaced it.

**2. Container restart (kubelet):** the crash endpoint was not enabled, so first:

```bash
kubectl get deploy claimdeploy -o yaml | grep ENABLE_CRASH    # not set
kubectl set env deployment/claimdeploy ENABLE_CRASH_ENDPOINT=true
# deployment.apps/claimdeploy env updated
```

then crashed the app from inside a pod:

```bash
kubectl exec $POD -- python -c "import urllib.request; urllib.request.urlopen(urllib.request.Request('http://localhost:8000/admin/crash', method='POST'), timeout=3)" 2>&1 || true
# command terminated with exit code 137
```

Exit code 137 = SIGKILL: the crash endpoint ran `os._exit(1)`, the app process (pid 1) died
and took the exec session with it. The kubelet then restarted the failed container because
the pod spec has `restartPolicy: Always` -- `kubectl get pods` showed the same pod with the
RESTARTS counter incremented, back to `1/1 Running`, and `/health` returned
`{"status":"ok"}` again with no manual intervention.

**The difference, in one line:** a container restart is the **kubelet** restarting the
process inside the **same pod object** (same name, same IP, seconds); a replacement pod is
the **ReplicaSet controller** creating a **new pod object** (new name, new IP, rescheduled --
slower, because scheduling is included). Container failure is cheap to recover; pod failure
requires a new pod.

**Screenshot 10 -- paste here** (pod deletion -> automatic replacement pod):

```bash
kubectl scale deployment claimdeploy --replicas=3
POD=$(kubectl get pods -l app=claimdeploy -o jsonpath='{.items[0].metadata.name}')
kubectl delete pod $POD
kubectl get pods -l app=claimdeploy -o wide    # new pod: different name, fresh age, new IP
```

<img width="1701" height="223" alt="image" src="https://github.com/user-attachments/assets/6e15b901-0306-4eee-beb0-f50b8042ccd5" />


**Screenshot 11 -- paste here** (container crash -> automatic restart):

```bash
kubectl set env deployment/claimdeploy ENABLE_CRASH_ENDPOINT=true   # already set in Task 7; safe to re-run
curl -X POST http://$NODE_IP:30080/admin/crash
kubectl get pods -l app=claimdeploy -o wide    # RESTARTS incremented on the crashed pod
curl http://$NODE_IP:30080/health
```

<img width="1562" height="326" alt="image" src="https://github.com/user-attachments/assets/be071296-f83e-44f0-a367-09ad5251ab31" />


## Key learnings

1. Deployments shift traffic between ReplicaSets to update versions; `maxSurge` and
   `maxUnavailable` together guarantee zero-downtime rollouts.
2. Rollback re-uses the old ReplicaSet -- revision history makes version recovery a metadata
   operation, not a rebuild.
3. Scaling is purely create/delete reconciliation -- existing pods are never touched.
4. Kubernetes self-healing has two layers: kubelet restarts containers in place; the
   ReplicaSet replaces pod objects.
5. Pods are stateless; claim data survived every lifecycle operation because it lives in the
   separate Postgres deployment.

## Remaining checks (submission)

Screenshots are pasted directly in this file (no image files are stored in the repo).
On github.com, open this file with the pencil (Edit), click at each
"Screenshot N -- paste here" marker, and paste or drag the image into the editor --
GitHub uploads it to its own CDN and inserts the markdown link automatically.

- [ ] Screenshot 01 -- Docker Hub tags page with v1 + v2
- [ ] Screenshot 02 -- v1 deployment: 2 Running pods + image line `:v1`
- [ ] Screenshot 03 -- POST then GET round-trip on NodePort 30080
- [ ] Screenshot 04 -- rolling update: rollout status + RS list (v1 -> v2)
- [ ] Screenshot 05 -- v2 `GET /claims` with lowercase descriptions
- [ ] Screenshot 06 -- rollback: revision history, undo, v1 image, original-case claims
- [ ] Screenshot 07 -- scale-up: 5 pods Running
- [ ] Screenshot 08 -- `/info` loop across 5 replicas
- [ ] Screenshot 09 -- scale-down: Terminating pods, survivor, health OK
- [ ] Screenshot 10 -- deleted pod replaced by a new pod
- [ ] Screenshot 11 -- RESTARTS increment + recovery after `/admin/crash`
