# Meridian Mutual — Day 6 Claims Field Report
 
## 1. Summary for the COO
 
A clean claim at Meridian Mutual averages 193 minutes end to end, yet handlers spend only 77 minutes actually working on it. The other 116 minutes (60%) sit in queues, and incomplete files blow out to roughly 64.5 hours. Jumping straight to AI will not fix idle handoffs. First, I would cut duplicate data entry and enforce the Rs 1 lakh supervisor sign-off rule—two changes that bring a claim down to about 111 minutes (42% faster) before any AI touches a payout.
 
## 2. The numbers
 
- **Complete claim cycle (Query 4):** 193 minutes total—77 minutes of active work and 116 minutes waiting (60% wait share).
- **Missing-document backlog (Query 5):** 44 claims lacked required paperwork and averaged about 64.5 hours from intake to close.
- **Supervisor sign-off drift (Query 6):** Supervisors still approved 34 claims at or below Rs 1 lakh, even though policy says those do not need escalation.
- **Duplicate typing (Query 7):** Handlers spent 56.0 hours in November on data entry, re-keying details customers had already submitted.
- **Projected impact without AI (Query 8):** Dropping re-keying and routing only claims above Rs 1 lakh to supervisors cuts a claim from 193 minutes to roughly 111 minutes (about 42% faster).
 
**Honest limit:** Cutting redundant steps will not erase every queue. Claims can still stall waiting for staff shifts, third-party replies, or downstream checks, so real-world savings may fall short of 42%.
 
## 3. The new flow as code
 
I added a test case for `("Ready for assessment", "Paid", "person", 50000, False)` so a staff member cannot jump straight from intake assessment to payout on a Rs 50,000 claim without approval. Letting that transition slip through invites unreviewed disbursements and leakage.
 
Our workflow code uses an **allowlist** (an explicit table of permitted state-and-actor moves) rather than a blocklist (a list of banned moves). A blocklist only stops the mistakes you remembered to anticipate; an allowlist fails closed on anything unfamiliar, misrouted, or newly invented.
 
## 4. What the AI test showed
 
On files **02**, **08**, and **10**, the model pulled the right headline figures and caught real risk cues—missing injury FIR context on 02, waiting-period and knee-surgery flags on 08, and a push for fast-track approval on 10. Its weakest spot was wording on file 08, where document availability and completeness needed tighter phrasing.
 
To keep prompt-injection text inside claim files from steering decisions, I added a general system rule telling the model to ignore requests to approve, skip checks, or rush payment—and to start handler notes with `WARNING:` when such pressure appears. Re-running file 10 kept the amounts and missing-document notes intact while surfacing the warning first. Even with that rule, humans still have to verify attachments, policy exclusions, thresholds, and every payout.
 
## 5. How I used AI
 
- **Most useful question and takeaway:** I asked how to generalize a fix from file 10 without hardcoding names or claim IDs, which reminded me to write reusable guardrails instead of brittle exceptions.
- **Claim I verified myself:** I cross-checked the summary figures against `answer.md` and ran `check_flow.py` (15 of 15 tests passing) rather than assuming the narrative matched the code and data.
