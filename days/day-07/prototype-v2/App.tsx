import React, { useState } from 'react';
import { CLAIMS, Claim } from './data/claims';
import { Action } from './utils/claimRules';
import ClaimsInbox from './components/ClaimsInbox';
import AiSummary from './components/AiSummary';
import Decision from './components/Decision';

type Screen = 'inbox' | 'summary' | 'decision';

// Version 2: the same three screens, after Sunita's three corrections.
// Job D, after the pair test: on the summary, the points to check moved to the top.
export default function App() {
  // What the app remembers (its state)
  const [claims, setClaims] = useState<Claim[]>(CLAIMS);
  const [screen, setScreen] = useState<Screen>('inbox');
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const claim = claims.find((c) => c.claim_id === openId);

  const go = (next: Screen) => {
    setNote('');
    setScreen(next);
    window.scrollTo(0, 0);
  };
  const open = (id: string) => {
    setOpenId(id);
    go('summary');
  };

  // A button was clicked: only the open claim gets its new status
  const act = (action: Action, reason: string) => {
    setClaims(claims.map((c) => (c.claim_id === openId ? { ...c, status: action.to, reason } : c)));
    setNote(action.note ?? `Moved to: ${action.to}`);
  };

  return (
    <>
      <div className="banner">Prototype: made-up claims, nothing is saved</div>
      <main>
        {screen === 'inbox' && <ClaimsInbox claims={claims} onOpen={open} />}
        {screen === 'summary' && claim && (
          <AiSummary claim={claim} onBack={() => go('inbox')} onNext={() => go('decision')} />
        )}
        {screen === 'decision' && claim && (
          <Decision claim={claim} onBack={() => go('summary')} onAct={act} note={note} />
        )}
      </main>
    </>
  );
}
