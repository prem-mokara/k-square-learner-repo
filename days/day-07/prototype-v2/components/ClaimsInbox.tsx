import React from 'react';
import { Claim, rupees } from '../data/claims';
import { missingDocuments } from '../utils/claimRules';

type Props = { claims: Claim[]; onOpen: (id: string) => void };

// Sunita's first correction: longest wait on top
const longestFirst = (a: Claim, b: Claim) => b.waiting_hours - a.waiting_hours;

// Screen 1: ready claims first, then the other groups below
export default function ClaimsInbox({ claims, onOpen }: Props) {
  const group = (status: string) => claims.filter((c) => c.status === status).sort(longestFirst);
  const waiting = group('Awaiting supervisor');
  const blocked = group('Documents incomplete');
  const decided = claims.filter((c) => c.status === 'Approved' || c.status === 'Rejected');
  return (
    <>
      <h1>Claims inbox</h1>
      <h2>Ready for you, longest wait first</h2>
      <ClaimsTable claims={group('Ready for assessment')} onOpen={onOpen} />
      {waiting.length > 0 && <h2>Waiting for the supervisor</h2>}
      {waiting.length > 0 && <ClaimsTable claims={waiting} onOpen={onOpen} />}
      {blocked.length > 0 && <h2>Waiting for documents</h2>}
      {blocked.length > 0 && <ClaimsTable claims={blocked} onOpen={onOpen} showMissing />}
      {decided.length > 0 && <h2>Decided</h2>}
      {decided.length > 0 && <ClaimsTable claims={decided} onOpen={onOpen} />}
    </>
  );
}

// One table of claims. Clicking a row opens that claim.
function ClaimsTable({ claims, onOpen, showMissing = false }: Props & { showMissing?: boolean }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Claim</th><th>Customer</th><th>Type</th>
          <th className="num">Amount</th><th className="num">Waiting</th>
          <th>{showMissing ? 'Missing document' : 'Status'}</th>
        </tr>
      </thead>
      <tbody>
        {claims.map((c) => (
          <tr key={c.claim_id} tabIndex={0} onClick={() => onOpen(c.claim_id)}
              onKeyDown={(e) => e.key === 'Enter' && onOpen(c.claim_id)}>
            <td><strong>{c.claim_id}</strong></td><td>{c.customer}</td><td>{c.claim_type}</td>
            <td className="num">{rupees(c.amount_claimed_inr)}</td>
            <td className="num">{c.waiting_hours} h</td>
            <td>{showMissing ? missingDocuments(c).join(', ') : c.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
