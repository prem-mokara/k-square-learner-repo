# Decision: what we will solve for Meridian Mutual

Write this for the COO. Short and plain. Every number comes from your queries.

1. **The business problem, in one sentence:** Claims feel slow not because handlers lack AI, but because manual Data entry retyping (56.0 hours), off-policy supervisor sign-offs (166 claims), and missing-document loops inflate wait and handling times.
2. **Today (the baseline, from the log):**
   - A claim without missing documents (query 4) takes **193.0** minutes in total, of which **77.0** minutes are work and **116.0** minutes are waiting.
   - The longest wait on such a claim is before **Sent back by supervisor** (about **45.0** minutes). Ignore Document check here: its average is pulled up by the missing-documents loop (query 5).
   - **44** of 200 claims went round the missing-documents loop, and took about **64.5** hours each.
   - The supervisor signed **166** claims of Rs 1 lakh or less, which the procedure says do not need a supervisor.
3. **The new process (to-be), in 3 to 5 lines:**
   - Delete manual **Data entry** retyping by using the customer's submitted intake data.
   - Move state checks, document-arrival routing, Finance payment confirmation, and the Rs 1,00,000 supervisor gate into plain code (`flow/flow.py`).
   - Use AI only as a read-only summarizer and risk/conflict flagger (ignoring prompt-injected approval requests).
   - Keep assessment, rejections, approvals (above Rs 1,00,000 via supervisor), and final payouts with a person.
4. **How we will know it worked:** Average total minutes per claim on the 156-claim baseline cohort (down from **193.0** toward **111.0** minutes in query 8).