import { Claim } from '../data/claims';

// Above this amount, the supervisor must approve too (Rs 1 lakh)
export const SUPERVISOR_LIMIT = 100000;

// One button: its words, the status it moves the claim to,
// whether a reason must be typed first, and an optional message
export type Action = { label: string; to: string; needsReason?: boolean; note?: string };

// The status decides the buttons. The rules are checked from the top: the first match wins.
export function allowedActions(claim: Claim): Action[] {
  // A document is missing: nobody can decide yet
  if (claim.status === 'Documents incomplete') {
    return [
      { label: 'Ask customer for the missing document', to: 'Documents incomplete', note: 'Message sent to the customer' },
      { label: 'Document received', to: 'Ready for assessment' },
    ];
  }
  // Above the limit: the handler's approval goes to the supervisor, never straight to Approved
  if (claim.status === 'Ready for assessment' && claim.amount_claimed_inr > SUPERVISOR_LIMIT) {
    return [
      { label: 'Approve and send to supervisor', to: 'Awaiting supervisor' },
      { label: 'Reject', to: 'Rejected', needsReason: true },
    ];
  }
  // At or below the limit: the handler decides alone
  if (claim.status === 'Ready for assessment') {
    return [
      { label: 'Approve', to: 'Approved' },
      { label: 'Reject', to: 'Rejected', needsReason: true },
    ];
  }
  // The supervisor approves, or sends the claim back with a reason
  if (claim.status === 'Awaiting supervisor') {
    return [
      { label: 'Approve', to: 'Approved' },
      { label: 'Send back', to: 'Ready for assessment', needsReason: true },
    ];
  }
  // Approved and Rejected: nothing more to decide
  return [];
}

// The documents still missing: none, once the claim has left Documents incomplete
export function missingDocuments(claim: Claim): string[] {
  return claim.status === 'Documents incomplete' ? claim.ai_answer.documents_missing : [];
}
