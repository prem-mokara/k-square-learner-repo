# Day 3 field report: ClaimDesk's server, built from code

Prepared for Ramesh Iyer's team at Meridian Mutual, after the rebuild test on our AWS environment (Mumbai region).

---

## 1. Summary for Ramesh (4 to 6 lines)

**Could you rebuild it exactly? Yes — without me in the room.** Everything the running setup needs is three small Terraform files. On a fresh copy of the code, two commands (`terraform init`, `terraform apply`) brought back the web server, its firewall rule ("security group"), and the claim-documents bucket. The build itself took just under a minute (52 seconds); the app then took about 5 more minutes to install itself. Rebuilding proved repeatable because the code, not anyone's memory, decides what exists.

**Who can open it? Exactly one address:** the internet line we browse from, allowed on port 80 only. I proved the opposite too — a phone on mobile data was refused, and a rule someone added by hand was found and removed by Terraform on the next check.

**What I cannot promise: the claim data.** The rebuild came back empty — the claims database lived on the server and was deleted with it. Code rebuilds infrastructure; only backups bring back data.

## 2. What I did

### Job A: a home for claim documents

- **My "Plan:" line:** `Plan: 1 to add, 0 to change, 0 to destroy.`
- **Why it matters to Meridian:** customers will upload photos of damage with claims, so those files need a home that does not die with the server. The bucket lives independently of the server's disk, is private by default, and is created in code — so it is rebuildable, reviewable, and checked for hand-made changes on every `terraform plan`. Terraform prints the final bucket name as an output so other tooling can find it: `claimdesk-documents-dd762352cfc258fe099bf83969` — and the handover rebuild later created its own bucket under a fresh unique ending, because bucket names are unique worldwide and never reused.

### Job B: somebody left the door open

- **What `terraform plan` showed me:** the firewall block marked `~` (changed) with `- "0.0.0.0/0"` inside it — someone had allowed *anyone on the internet* — and `Plan: 0 to add, 1 to change, 0 to destroy.` The gap between what the code says and what is really running is called **drift**; Terraform found it without being told.
- **What I would ask before closing the door at a real client:** who opened it and why; is a demo, integration or monitoring depending on it right now; and can we close it after that finishes. One exception: if real customer data is exposed, I close first and tell them immediately after.

### Job C: the handover test

- **How long the rebuild took:** 52 seconds (`real 0m52.013s`) for the build, plus about 5 minutes while the app installed itself inside the new server — call it **about 6 minutes** end to end, hands-off.
- **What came back, and what did not:** came back — the server, the firewall rule, the documents bucket, and the running ClaimDesk app. Did **not** come back — the claims themselves (`GET /claims` returned `[]` on the fresh server), anything stored in the old bucket, the old server address, and the old bucket name (AWS appends a fresh unique ending each time). **Code is not a backup of data.**

## 3. One risk I see

The claims database runs **on the same server as the app**. Any change that forces the server to be replaced destroys every claim with it — and I have watched that happen: when the first server's automatic install stalled, I had Terraform replace it, and the plan read **"1 to add, 0 to change, 1 to destroy"**. The apply reported **"1 added, 0 changed, 1 destroyed"** — the old server and the database on it were deleted, and an empty new one took over. The same replacement is triggered by even a one-word change in the settings file (`app_env` from `dev` to `demo`): a started server will not re-run its first-boot script, so Terraform marks the server `-/+`, "must be replaced". I tested that change as a dry run — plan only, never applied — and the plan read exactly that: `1 to add, 0 to change, 1 to destroy`. How bad: total loss of claim history on every such change, which is the most dangerous kind of change because it looks tiny. What I would check first: where the data really lives, whether a backup/restore exists and is tested — and as the fix, move the database to a managed service outside the server (for example AWS RDS) so the app server becomes safely replaceable.

Also noted for the record: this lab was operated with account-wide (root) credentials. At a client we would use a least-privilege IAM role instead — the least that can build these three resources.

## 4. How I used AI

- **The most useful question I asked, and what I learned:** whether the machine I was working on (in the AWS N. Virginia region) would interfere with Terraform building everything in Mumbai. Answer: no — the region is written into the Terraform files, so resources are built where the code says, regardless of where you run them; only the raw `aws` commands are region-sensitive and needed the default region set to Mumbai.
- **One thing the AI told me that I checked in my own terminal, and what I found:** that the blocked web page after changing Wi-Fi was an IP mismatch, not a broken server. I checked by opening `checkip.amazonaws.com` on the laptop and comparing with the firewall rule Terraform had built — they differed; after updating the setting and re-applying (plan showed "1 to change", the firewall only), the page opened. Diagnosis confirmed.

## 5. One problem I hit

After the first build, the app URL would not open. What I saw: the browser timing out. What it meant: the security group allows exactly one address (`my_ip`/32 in the settings file), and my laptop's public address had changed when I switched between office and personal Wi-Fi — so by design I was now a stranger to my own server. How I fixed it: settled on one network, updated `my_ip` in `terraform.tfvars` to that network's current address, and ran `terraform apply` — the plan correctly showed only the firewall changing — after which the page opened. Lesson: the door list is exact, and laptop addresses move; whenever the page blocks, check the address first.
