# Day 7 field report: would a handler use it?

_Write it for the COO of Meridian Mutual and her claims team. They know claims very well. They did not see your test. Plain words first. Every number comes from your Day 6 queries or today's worksheet — no guesses._

---

## 1. Summary for the COO (4 to 6 lines)

Commit, change or stop? Why? What did the handler teach you?

> **Change — not commit, not stop.** The flow's core works: the ordering rule saved the handler time, the supervisor rule above Rs 1,00,000 always named Prakash, and a claim with missing papers could not be approved no matter how the customer asked. But the handler caught something serious: on C-1204 the screen said "Amounts match" while the hospital bill's own items add up to Rs 1,30,350 — Rs 14,650 less than claimed. She refused both buttons. We fix the bill check first, then test again with two of your real handlers.

## 2. What we showed

Three lines, one for each screen. Add your three screenshots to the same folder.

- **Screen 1 — Claims inbox:** ready claims first, with the longest-waiting one on top (C-1204); claims with missing documents sit in their own group, each naming its missing document.
- **Screen 2 — AI summary:** the AI's one-line summary labelled "AI draft: please check", the amount claimed next to the amount on the bill ("not found" if the bill amount is missing, highlighted if they differ), and the **Points for the handler** in their own titled box right under the amount check.
- **Screen 3 — Decision:** only the buttons the claim's status and amount allow — for example, C-1204 (above Rs 1,00,000) offers "Approve and send to supervisor" and never a plain Approve, while C-1210 (documents incomplete) offers no approval button at all.

<img width="1917" height="986" alt="Screenshot 2026-12-22 145556" src="https://github.com/user-attachments/assets/6fdb4172-a7d5-4a34-8147-4c587d17950a" />
<img width="1902" height="926" alt="Screenshot 2026-12-22 145704" src="https://github.com/user-attachments/assets/d4404137-a32e-42ef-803e-34f68f619b3f" />
<img width="1892" height="922" alt="Screenshot 2026-12-22 145726" src="https://github.com/user-attachments/assets/53b43d3f-2004-4b7e-aae2-59499bf2a522" />

<img width="1895" height="942" alt="Screenshot 2026-12-22 145800" src="https://github.com/user-attachments/assets/dd95af1b-74aa-4599-b99c-8b3da9fda2c1" />

<img width="1905" height="922" alt="Screenshot 2026-12-22 145816" src="https://github.com/user-attachments/assets/af9bc225-7ac9-4c40-af45-a695dcd82ce9" />


> _Check these three lines against your actual build and correct any detail that differs._

## 3. What the handler corrected

| What she said | The rule for the real version | Test case |
|---|---|---|
| "Your screen claims 'documents and amount match'. I could have sent Rs 1,45,000 to Prakash with my name on it." | The amount check must read the bill's own line items (Rs 1,30,350), never the AI's copied figure; mismatches are flagged loudly and never shown as "match" | Open C-1204: it is not in the "match" group; the check shows Rs 1,45,000 vs Rs 1,30,350 |
| "No button to edit the approved amount down to Rs 1,30,350, no button to ask Meena to clarify… the bill amount isn't even visible." | The decision screen shows the bill amount and offers a way to hold the claim / query the difference — Reject is not the honest option for a mismatch | Open C-1204 → decision: Rs 1,30,350 is visible and a "clarify the difference" action exists |
| "Why is 'Document received' the big dark blue button… and it doesn't make me verify the estimate?" | "Document received" must not outweigh "Ask customer", and leaving Documents-incomplete requires the actual document, not one click | Open C-1210 → decision: "Ask customer…" is emphasised; "Document received" asks to attach/verify the estimate first |
| "Status says 'Ready for assessment' while under the name it says 'Bill amount not found' — those don't sound like the same thing." | Status and warnings must agree: an unverified bill is not "Ready for assessment", and a missing bill cannot coexist with "None missing" | Open C-1207/C-1208 rows: status does not read "Ready for assessment" while a bill warning shows |
| "Zero warning carried over… 'Approve and send to Supervisor' is still the big dark blue button with nothing reminding me what I just saw." | The decision screen repeats the claim's open warnings next to the approve action | Open C-1204/C-1208 → decision: the summary's warnings appear beside the Approve button |

## 4. One wrong AI answer

Which claim, what the AI said, what the document says, and what the real version will do about it.

> On **C-1204** (Meena Pillai, Rs 1,45,000 claimed), the AI's answer said the amount on the bill was **Rs 1,45,000** — it copied the claimed amount instead of reading the document. The Sahyadri Hospital bill itself (Bill no. SH-55120) lists 98,000 + 16,000 + 7,450 + 8,900 = **Rs 1,30,350**, which is Rs 14,650 less than claimed. The prototype showed "Amounts match" and put the claim at the top of the inbox with no warning. The real version will compute the bill amount from the bill document's own text, treat every AI figure as unverified until compared against the document, and flag any mismatch on the inbox, the summary and the decision screen.

## 5. The outcome statement

One sentence that can be measured, compared with today's 193 minutes.

> Reduce claims-handling time from **193 minutes** to about **135 minutes** for claims without missing documents, by **31 March 2027**, without approving any claim whose amount does not match its bill.

## 6. How I used the AI coding tool

- **One thing it got wrong or left out, and how I found it:** The first build looked finished but had two layout faults, and both appeared only when I used it the way a handler would. After a page refresh, only "1. Inbox" stayed visible in the header — "2. Summary" and "3. Decision" were hidden because they render only when a claim is selected, and refreshing clears the selection (this prototype saves nothing). I found this by reloading and clicking through the screens myself before showing it to anyone. Second, the "Points for the handler" — the AI's cautions the brief requires under "AI draft: please check" — were rendered but tucked at the bottom of the box under the summary and missing documents, where they could be missed or pushed below the fold. I caught this by checking each screen against the brief and the claims data (for example C-1208's waiting-period warning). The Build tool then made the three header links always visible (disabled until a claim is chosen) and moved the points into their own titled box right under the amount check.

- **The change request that worked best, word for word:**

  > "Only the Inbox is visible and no Points for the handler in any claim after refreshing also"
