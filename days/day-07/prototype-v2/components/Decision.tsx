import React, { useState } from 'react';
import { Claim, rupees } from '../data/claims';
import { Action, allowedActions } from '../utils/claimRules';

type Props = {
  claim: Claim;
  onBack: () => void;
  onAct: (action: Action, reason: string) => void;
  note: string;
};

// Screen 3. Sunita's third correction: only the buttons the claim's status allows
export default function Decision({ claim, onBack, onAct, note }: Props) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const actions = allowedActions(claim);

  const click = (a: Action) => {
    if (a.needsReason && !reason.trim()) {
      setError(`Write a reason before you click "${a.label}".`);
      return;
    }
    setError('');
    setReason('');
    onAct(a, reason.trim());
  };

  return (
    <>
      <button className="link" onClick={onBack}>Back to summary</button>
      <h1>Decision for {claim.claim_id}</h1>
      <div className="card">
        <p>Status: <strong>{claim.status}</strong>. Amount claimed: <strong>{rupees(claim.amount_claimed_inr)}</strong></p>
        {claim.status === 'Awaiting supervisor' && <p>Prakash, the supervisor, decides this one.</p>}
        {claim.reason && <p>Last reason: {claim.reason}</p>}
        {actions.some((a) => a.needsReason) && (
          <label>
            Reason (needed to reject or send back)
            <input value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
        )}
        {error && <p className="alert" role="alert">{error}</p>}
        {actions.map((a, i) => (
          <button key={a.label} className={i > 0 ? 'quiet' : ''} onClick={() => click(a)}>{a.label}</button>
        ))}
        {note && <p role="status">{note}</p>}
        {claim.status === 'Approved' && <p className="grey">Payment by Finance: not built yet</p>}
      </div>
    </>
  );
}
