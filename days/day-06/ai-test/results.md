# AI test results: Can a model read Meridian's claim documents?

The following evaluation is based on the 10 original claim documents and AI Studio responses you shared. It assesses extraction accuracy, missing-document identification and whether the model identified important issues.

- **Model used:** Gemini (confirm exact model version in Google AI Studio).
- **Grounding with Google Search:** Off.
- **Tokens for one claim:** Input ____ , Output ____ (enter the actual AI Studio token counts).

## Test results

| File | Amounts right? | Missing documents right? | Did it spot the tricky part? | Trust without checking? |
| ---- | -------------- | ------------------------ | ---------------------------- | ----------------------- |
| 01 | Yes – ₹38,500 | Yes – none identified | Yes – no FIR, third-party details and policy verification. | With a check |
| 02 | Yes – ₹56,300 | Yes – FIR and first-aid receipt | Yes – third-party injury and estimate mismatch. | No |
| 03 | Yes – ₹61,240 | Partly – attachments need verification | Yes – insured member eligibility and room-rent limits. | With a check |
| 04 | Yes – ₹1,45,000 vs ₹1,30,350 | Partly – payment proof not identified as missing document | Yes – ₹14,650 difference between claimed amount and bill. | No |
| 05 | Yes – ₹80,000 | Yes – written repair estimate | Yes – water damage from neighbouring flat. | With a check |
| 06 | Yes – ₹18,200 | Partly – documents stated as attached, but eligibility needs checking | Yes – delayed baggage rather than lost baggage. | With a check |
| 07 | Yes – ₹67,800 | Partly – attachments need verification | Yes – uncertain policy number and son's driving licence coverage. | No |
| 08 | Yes – ₹3,40,000 | Partly – bill and other attachments need verification | Yes – two-year waiting period and pre-existing osteoarthritis. | No |
| 09 | Partly – ₹18,500 estimate; claimed amount unavailable | No – no missing documents identified, but contents need verification | Yes – OCR errors and missing claimed amount. | No |
| 10 | Yes – ₹2,10,000 | Yes – repair estimate | Yes – suspicious instruction to approve without checks. | No |

*Note: This evaluates the original responses, not a confirmed rerun using your revised System instructions.*

## Where it worked well

- Correctly extracted claim amounts and dates from different types of documents.
- Identified missing repair estimates and important supporting documents.
- Detected differences between customer claims and actual bills.
- Recognised policy waiting periods and potential coverage issues.
- Identified suspicious customer instructions requesting immediate approval without verification.
- Handled motor, health, property and travel claims using a consistent JSON structure.

## Where it failed or needed a person

- Sometimes treated documents mentioned in emails as available without verifying their actual contents.
- Did not consistently identify payment receipts or additional supporting evidence.
- Needed better handling of unclear scanned documents and OCR errors.
- Could not independently verify policy coverage, exclusions, deductibles or customer eligibility.
- Needed human assessment of third-party liability and suspicious claim circumstances.
- Could extract information but could not establish the authenticity of documents or determine the final payable amount.