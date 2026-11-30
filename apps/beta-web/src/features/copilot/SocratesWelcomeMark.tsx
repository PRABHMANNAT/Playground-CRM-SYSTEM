import { useState } from 'react';
import { SocratesLogo } from '../../components/ui/SocratesLogo';

/** A short, replayable introduction rather than a permanent loading indicator. */
export function SocratesWelcomeMark() {
  const [replay, setReplay] = useState(0);
  return <button className="pg-socrates-welcome-mark" type="button" aria-label="Replay Socrates animation" title="Replay animation" onClick={() => setReplay((value) => value + 1)}>
    <span key={replay} className="pg-socrates-mark-intro" aria-hidden="true"><span className="pg-socrates-mark-halo" /><SocratesLogo size={31} /></span>
  </button>;
}
