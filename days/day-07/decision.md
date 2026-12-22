# Decision: commit, change or stop

Write this for the COO. She has five minutes. Start with the answer.

1. **My recommendation (one word: commit, change or stop), and the reason in one sentence:**

   **Change** — the flow's bones work, but a handler cannot trust a screen that says "Amounts match" when the hospital bill is Rs 14,650 lower, so we fix the bill check and test again before spending money.

2. **What the handler showed us:** two things that worked, and the one that must change first.

   - Worked: the ordering rule — complete claims that waited longest came first, and she picked C-1204 in seconds.
   - Worked: the approval guardrails — a claim with a missing repair estimate (C-1210) had no Approve button even though the customer's email demanded approval, and every claim above Rs 1 lakh offered only "Approve and send to supervisor", naming Prakash.
   - Must change first: the bill check — C-1204 showed "Amounts match" (Rs 1,45,000 vs Rs 1,45,000 copied by the AI) while the Sahyadri Hospital bill's own items total Rs 1,30,350; the mismatch appeared nowhere, the decision screen showed no bill amount and no way to query the difference.

3. **Three checks before we spend money** (answer each in one line, or write who you would ask)
   - Is faster claims handling one of the company's top 5 priorities? — The COO is personally sponsoring this flow and asked us to test it with her handlers, so faster claims handling is already on her agenda; I would confirm its exact place in the top 5 with her.
   - Can the COO approve what we need, such as the new supervisor rule, or is it someone else's decision? — The supervisor sign-off above Rs 1 lakh is already company policy, so nothing here changes policy; what needs her approval is the working practice of letting handlers close small claims without Prakash. That is her call as the owner of the claims team.
   - Are we fixing the real bottleneck, the part that slows everything down? — The Day 6 log shows the handler's own retyping is only 17 of the 193 minutes, and the supervisor hop adds about 41 minutes on 131 of 156 claims; most of the remaining time is waiting between steps, where the real data and systems live. The prototype attacks the two parts we can control; the waiting is for her IT team, whom we meet tomorrow.

4. **The outcome statement.** Fill in: *Reduce* ____ *from* ____ *to* ____ *for* ____ *by* ____ *, without* ____.

   > **Reduce** claims-handling time **from** 193 minutes **to** about 135 minutes **for** claims without missing documents **by** 31 March 2027, **without** approving any claim whose amount does not match its bill.

   Help with the numbers, from your Day 6 log, for claims without missing documents:
   - Today: 193 minutes.
   - No retyping: 17 minutes less.
   - No supervisor on claims of Rs 1 lakh or less: about 41 minutes less on average (about 49 minutes on 131 of the 156 claims).
   - 193 - 17 - 41 = about **135 minutes**. A careful promise leaves a little room.

5. **What the first real version must do:** three rules from your feedback log (one if you are short of time).

   1. The amount check must read the bill amount from the bill document's own line items — never from the AI's copied figure — and flag any mismatch on every screen.
   2. Status and warnings must agree: a claim with an unverified bill is not "Ready for assessment".
   3. The decision screen must show the bill amount and the claim's open warnings, and offer a way to hold the claim and query a difference.

6. **What is not built yet:** what the prototype only pretends to do.

   Nothing is saved (a refresh resets everything); there is no real login, no real document upload or verification, no audit trail or notifications; the AI summary is a canned sample answer that can be wrong (C-1204 proved it); and it runs on one made-up dataset of 10 claims.
