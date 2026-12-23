# Day 8 field report: Meridian's systems

Copy this template, fill it in with your own words, and hand it in as `days/day-08/report.md` in your fork.

Write it for the COO of Meridian Mutual. She knows claims very well. She does not know the IT systems in detail.

**Rules:**

- Plain words first. Explain a technical term the first time you use it.
- Every fact comes from a command you ran or from the IT guide. Say which.
- You may use AI to check your understanding. You must be able to explain every sentence without it.

---

## 1. Summary for the COO (4 to 6 lines)

What did you learn about the systems behind the claims team? What is the one thing she should know before we build?

> We connected our program to all four systems behind the claims team and pulled a complete claim page in seconds instead of Sunita's 14 minutes, ending with an automatic policy check (OK or STOP). The data we need is all reachable, and no system had to be changed. But the 2022 IT guide no longer matches the systems in three places, and one of those places could cost us Rs 3,40,000 on a single claim: a copied policy date in the CRM is five years out of date, and the guide says the copy is always right. Before we build, IT should confirm the three facts listed in section 5.

## 2. The four systems, in one line each

> - **ClaimDesk** - the claims system: every claim and its status, updated by hand by handlers; talks to programs in JSON (a simple text format). Trusted for claim status.
> - **CustomerHub** - the CRM (customer records): names, cities, phones, and each customer's policies; JSON too. Trusted for contact details only - its copy of the policy start date proved wrong.
> - **PolicyMaster** - the 2009-era policy system: cover, start dates, sum insured, waiting periods; answers in XML (an older text format) and allows only about 10 calls a minute, shared with the branch offices. Trusted for policies and what they cover.
> - **Finance file** - a CSV file (a simple table file) that FinPay drops in a folder every night at 2 am with the premiums received. No API at all. Trusted for money received.

## 3. The three mismatches, and why they matter for claims

> 1. **Money unit.** The guide says the finance file's amounts are rupees ("for example 14800"); the file actually holds paise - MM-POL-23310 shows 1845000 for a Rs 18,450 premium (checked with `grep MM-POL-23310 finance-drop/premiums_paid_2026-12-22.csv`). Our program now divides by 100, but anyone trusting the guide would read premiums 100 times too big and every finance total would be wrong.
> 2. **The stale policy-start copy.** The guide says CustomerHub's policy start date always matches PolicyMaster. For claim C-1208 (Sneha's knee replacement, Rs 3,40,000) CustomerHub said the policy started 1 October **2021** while PolicyMaster said 1 October **2026** (`python3 pull_claim.py C-1208`). A handler trusting the guide would approve a claim on a policy that was only 7 weeks old at surgery, inside its 24-month joint-replacement waiting period - Rs 3,40,000 paid wrongly.
> 3. **The call limit.** The guide says PolicyMaster allows 60 calls a minute; I measured 10 before refusals, twice (`python3 check_limit.py`, 9 then 10 answered before "429 TOO MANY CALLS"). Our program makes one call per claim, so on a busy Monday the eleventh claim's page would fail and our script stops - and the branches would lose their share too.

## 4. Trusted sources

Which system do we trust for the policy start date, and why? What would have happened to claim C-1208?

> PolicyMaster. The guide names it the trusted source for "policies and what they cover", and the finance file backs it up: the 2026-27 premium for MM-POL-28807 was paid on 1 October 2026, matching PolicyMaster's date, not CustomerHub's. On C-1208 that date means the surgery fell inside the 24-month waiting period, so the policy does not pay - the claim should be declined, not approved. Honest caveat: our current policy check says OK for C-1208, because it only looks at status, policy active and premium paid. It does not yet read the waiting periods or the members list - that guard is the next thing to add.

## 5. What we still need from IT

> Three confirmations, all one-minute checks for Farhan (details in `mismatches.md` and `message-to-it.md`): (1) the finance file's amounts are paise, not rupees; (2) whether CustomerHub's policy-start copy is meant to refresh automatically and why MM-POL-28807's is five years old; (3) PolicyMaster's real call ceiling (we measured ~10 a minute, the guide says 60). Beyond that: read-only access to the four systems until 6 January, and in the next weeks a nightly read-only copy of PolicyMaster's data so our program stops competing with the branch offices for the same 10 calls a minute.
