import React from 'react';
import { Claim, rupees } from '../data/claims';
import { missingDocuments } from '../utils/claimRules';

type Props = { claim: Claim; onBack: () => void; onNext: () => void };

// Screen 2. Sunita's second correction: both amounts, and the customer's documents, on one screen.
// Job D: the points to check come first.
export default function AiSummary({ claim, onBack, onNext }: Props) {
  const ai = claim.ai_answer;
  const differ = ai.amount_claimed_inr !== ai.amount_on_bill_or_estimate_inr;
  const missing = missingDocuments(claim);
  return (
    <>
      <button className="link" onClick={onBack}>Back to inbox</button>
      <h1>{claim.claim_id}: {claim.customer}</h1>
      <div className="two">
        <div>
          <div className="card">
            <span className="draft">AI draft: please check</span>
            <p><strong>Please check first</strong></p>
            {ai.points_for_the_handler.length > 0
              ? <ul>{ai.points_for_the_handler.map((p) => <li key={p}>{p}</li>)}</ul>
              : <p>The AI found nothing unusual. Compare the amounts with the documents yourself.</p>}
          </div>
          <div className="card">
            <span className="draft">AI draft: please check</span>
            <p>{ai.one_line_summary}</p>
            <div className={differ ? 'amounts warn' : 'amounts'}>
              <div>Amount claimed<strong>{rupees(ai.amount_claimed_inr)}</strong></div>
              <div>Amount on the bill<strong>{rupees(ai.amount_on_bill_or_estimate_inr)}</strong></div>
            </div>
            {differ && (
              <p className="alert">
                {ai.amount_on_bill_or_estimate_inr == null ? 'No bill amount found' : 'These two do not match'}. Check the documents.
              </p>
            )}
          </div>
          {missing.length > 0 && (
            <div className="card">
              <strong>Missing</strong>
              <ul>{missing.map((d) => <li key={d}>{d}</li>)}</ul>
            </div>
          )}
          <button onClick={onNext}>Go to decision</button>
        </div>
        <div className="card">
          <strong>The customer's documents</strong>
          <pre>{'\n' + claim.documents}</pre>
        </div>
      </div>
    </>
  );
}
