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

Both tags visible in the Docker Hub repository -- submission screenshot captured.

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

- [ ] Screenshot: Docker Hub tags page with v1 + v2
- [ ] Screenshot: v1 deployment (2 Running pods + POST/GET round-trip)
- [ ] Screenshot: rolling update (rollout status + RS list) and v2 lowercase `GET /claims`
- [ ] Screenshot: rollback (v1 image line + original-case `GET /claims`)
- [ ] Screenshot: scaling 2->5->1 with `/info` loop and Terminating output
- [ ] Screenshot: pod deletion replacement + RESTARTS increment after `/admin/crash`
- [ ] Commit `days/day-04/notes.md` (+ the v2 code change in `claims-app/app/main.py`) to the fork
