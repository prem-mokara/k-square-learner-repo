# Where the IT guide and the systems do not match

The IT guide has three mistakes. We found the first one together in class. Find the other two this afternoon.

For each one, write what the guide says, what you saw (with the command you ran), and what would go wrong if we trusted the guide.

## Mismatch 1: the finance amount (found in class)

- **The guide says:** the finance file's `amount` column is "the premium received, in rupees (for example 14800)" (it-guide.md, section 4, Finance file).
- **What I saw (and the command):** `grep MM-POL-23310 finance-drop/premiums_paid_2026-12-22.csv` gives `MM-POL-23310,2026-27,1845000,10/06/2026,FP-88103`. Rs 18,45,000 as one year's premium is impossible: the same policy's sum insured is Rs 5,00,000 (from PolicyMaster, `python3 pull_claim.py C-1204`). The real premium is Rs 18,450, so the file is writing **paise**, not rupees. Our program does `int(r['amount']) // 100` and prints "Premium paid: Rs 18,450 on 10/06/2026".
- **What would go wrong if we trusted the guide:** every premium would look 100 times too big. A handler comparing the premium with the sum insured would raise a false alarm on every claim, and any program that adds up premiums for finance reports would be wrong by a factor of 100.

## Mismatch 2: the policy start date (found with claim C-1208)

- **System:** CustomerHub (disagreeing with PolicyMaster).
- **The guide says:** the `policy_start` shown in CustomerHub "is a copy taken from PolicyMaster, and IT keeps it up to date, so the two systems always show the same start date. You can read it from either one" (it-guide.md, section 2, Notes).
- **What I saw (and the command):** `python3 pull_claim.py C-1208` shows two different dates for the same policy MM-POL-28807: CustomerHub says `Policy start: 2021-10-01`, PolicyMaster says `Policy start: 01/10/2026`. They are five years apart, so the copy is not in sync. The finance file supports PolicyMaster: the 2026-27 premium (Rs 24,900, receipt FP-88107) was paid on 01/10/2026, the day the policy really started.
- **What would go wrong if we trusted the guide:** the guide says either system is fine, so a handler would trust CustomerHub. Sneha's knee replacement was on 20 November 2026 and the policy has a 24-month waiting period for joint replacement. With CustomerHub's 2021 date the waiting period looks long over, so she would approve the claim. With PolicyMaster's date the policy was only 7 weeks old at the surgery, so the policy does not pay. Meridian would wrongly pay Rs 3,40,000. PolicyMaster is the trusted source for policies ("Trusted source for: policies and what they cover"), so 01/10/2026 is the right date and this claim should not be paid.

## Mismatch 3: the PolicyMaster call limit

- **System:** PolicyMaster.
- **The guide says:** "Call limit: 60 calls per minute for all users together" (it-guide.md, section 3, Call limit).
- **What I saw (and the command):** `python3 check_limit.py` (calls PolicyMaster 15 times in a row). First run: 9 calls answered, then all further calls refused with "refused (429): TOO MANY CALLS. TRY LATER." I waited one minute and ran it again: 10 calls answered, then 5 refused. So the real limit is about **10 calls a minute** for all users together, not 60.
- **What would go wrong if we trusted the guide:** our program calls PolicyMaster once per claim. Meridian has about 25 handlers and the branch offices use the same system. On a busy Monday morning we would blow through 10 calls in the first few claims; from the eleventh call every page would fail with "The system said no (429)" and our script stops. Worse, our burst eats the shared quota, so handlers in the branches get refused too. The claims queue would stall for everyone.
