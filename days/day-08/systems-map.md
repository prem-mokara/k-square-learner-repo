# Meridian's systems map

Fill in one block for each system. Use your own words. Write only what you saw yourself, or what the IT guide says and you checked.

**The connection ladder (best first):**

1. **Official API:** the system answers programs on purpose. It is the owner's promise.
2. **Database copy:** read-only, from a copy of the database, never the live one.
3. **File drop:** the system puts a file in a folder on a schedule.
4. **Screen automation:** a robot clicks the screens like a person. Only if nothing else exists.

**Exit plan:** if this connection stops working, or the system changes, what do we do?

---

## ClaimDesk

- **What it holds:** every claim: claim id, customer id, policy number, type, amount claimed, incident date, date received, and status.
- **Trusted source for:** claims and their status.
- **Owner (who says yes to access):** Claims Operations; access goes through the IT helpdesk (Farhan Ali).
- **How we connect (ladder step and how):** Ladder step 1, an official API. A web API that answers in JSON: `GET /claims/{claim_id}` for one claim, `GET /claims` for the ids.
- **How fresh is the data:** as fresh as the handler's typing. Handlers update the status by hand in ClaimDesk, so status is current only when someone has actually changed it.
- **Does the IT guide match what you saw?** Yes. I pulled C-1201, C-1202, C-1203, C-1204, C-1206 and C-1208 and every field the guide lists came back (for C-1204: received 2026-11-06, status Ready for assessment).
- **Exit plan:** our script only reads one claim per page and prints a handful of fields. If the API changes, we re-point it in one place. If we lose API access, we would ask Claims Operations for a daily export of the claims list.

## CustomerHub

- **What it holds:** customers: customer id, name, city, phone, the date they became a customer, and their policies. Each policy also carries a copy of the policy start date.
- **Trusted source for:** customer contact details only.
- **Owner (who says yes to access):** Sales and Service.
- **How we connect (ladder step and how):** Ladder step 1, an official API. A web API that answers in JSON: `GET /customers/{customer_id}`.
- **How fresh is the data:** the customer fields look live (real names, cities, phones). But the copied `policy_start` is NOT reliably fresh: for MM-POL-28807 it is five years out of date.
- **Does the IT guide match what you saw?** Mostly, but not on the copy. The guide says the copied policy start date is kept in sync with PolicyMaster "so the two systems always show the same start date". For C-1208 they do not match (2021-10-01 vs 01/10/2026). That is Mismatch 2 in `mismatches.md`.
- **Exit plan:** we only take the customer's name, city and phone from here. If the API changes we re-point it. We must never read policy dates from this system - the copy can be stale - so the exit plan is simply to keep taking policy dates from PolicyMaster.

## PolicyMaster

- **What it holds:** every policy: holder, product, status, start date, sum insured, members covered, and waiting periods.
- **Trusted source for:** policies and what they cover (start dates, sum insured, waiting periods, members).
- **Owner (who says yes to access):** Underwriting. Technical contact: Raghav Iyer, the only person who knows this system well.
- **How we connect (ladder step and how):** Ladder step 1 in form, but a legacy system: an old-style web service that answers in XML (`GET /policy?no={policy_no}`), dates written DD/MM/YYYY. It must stay read-only for us.
- **How fresh is the data:** it is the origin, so as fresh as Underwriting's own updates. The finance file's payment dates agree with the start dates I saw, which supports it being current.
- **Does the IT guide match what you saw?** Mostly, except the call limit. The guide says 60 calls per minute for all users together; I measured about 10 (9-10 answered, then 429 refusals, twice). That is Mismatch 3 in `mismatches.md`.
- **Exit plan:** the call limit is shared with the branch offices, so our program must cache answers and batch its calls instead of asking per claim. Longer term: ask Raghav for a nightly read-only copy of the policy data (ladder step 2) so we stop competing with the branches for the same 10 calls. Do not write to PolicyMaster from any new program.

## Finance file (from FinPay)

- **What it holds:** the premiums received this year, one row per payment: `policy_no`, `period` (for example 2026-27), `amount`, `paid_on` (DD/MM/YYYY), `receipt_no`.
- **Trusted source for:** money received.
- **Owner (who says yes to access):** Finance.
- **How we connect (ladder step and how):** Ladder step 3, a file drop. FinPay has no API for other teams; every night at 2 am it drops a CSV named `premiums_paid_YYYY-MM-DD.csv` into the `finance-drop` folder.
- **How fresh is the data:** complete for the day before. Payments made today appear tomorrow, so a premium paid this morning will not show until tomorrow's file.
- **Does the IT guide match what you saw?** Mostly, except the money unit. The guide says `amount` is "the premium received, in rupees (for example 14800)"; the file actually holds paise (MM-POL-23310 shows 1845000 for a Rs 18,450 premium). That is Mismatch 1 in `mismatches.md`.
- **Exit plan:** the file is one silent drop: if it stops arriving, our page quietly shows "no row for this policy" and every claim looks unpaid. Our program should check the file's date each morning and warn when it is older than yesterday. Longer term: ask Finance for an API or at least a notification when the nightly file lands.

---

## The decision: one trusted source for each piece of data

| Piece of data | Trusted source | Why |
|---|---|---|
| Claim status | ClaimDesk | It is the system handlers type the status into by hand; it is the claims system of record. |
| Customer's phone | CustomerHub | The guide names it the trusted source for contact details, and the phones I saw looked like real current data. |
| Policy start date | PolicyMaster | It is the trusted source for policies and what they cover. The CustomerHub copy proved stale for MM-POL-28807 (2021 vs 2026), and the finance file's payment date backs PolicyMaster. |
| Premium paid | Finance file (from FinPay) | The guide names it the trusted source for money received; it holds every payment row with a receipt number. |
