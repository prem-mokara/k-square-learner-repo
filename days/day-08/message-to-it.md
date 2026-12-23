# Message to Farhan Ali, IT Manager

Write a short message (8 to 12 lines) to Farhan about what you found. It should be easy to say yes to.

**A good message:**

- Starts with thanks, and what you were doing.
- Gives each mismatch as a fact: what the guide says, what you saw, and how he can check it in one minute.
- Does not blame anyone. Guides get old.
- Asks one clear question for each mismatch.
- Asks for nothing more than you need (read-only, a test copy, an end date).

---

Hi Farhan,

Thank you for the IT guide - with it we connected to all four systems and got a full claim page in one go. While testing we met three spots where the guide and the systems no longer agree (guides get old, no fault of yours):

1. **Finance amounts.** The guide says rupees; the file holds paise (MM-POL-23310 shows 1845000 for a Rs 18,450 premium). One-minute check: open `finance-drop/premiums_paid_2026-12-22.csv`. Could you confirm the unit is paise?
2. **Policy start copy.** The guide says CustomerHub and PolicyMaster always show the same start date; for MM-POL-28807 CustomerHub says 1 Oct 2021, PolicyMaster 1 Oct 2026. One-minute check: open that policy on both screens. Is the CustomerHub copy supposed to refresh on its own, or by hand?
3. **PolicyMaster limit.** The guide says 60 calls a minute; we measured 10 before 429 refusals (read-only, twice). Could you confirm the real ceiling so we can plan our calls around it?

For the next two weeks (till 6 January) we only need read-only access to these four systems, with an end date, and we will keep under the real limit. Happy to share our test script if useful.

Thanks again,
Prem
