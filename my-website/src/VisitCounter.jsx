import React, { useEffect, useRef, useState } from 'react';
import { readVisits } from './analytics';
import './VisitCounter.css';

// Nov 2023 to Dec 2026 spans about 161 weeks. This assumption is display-only.
// Set it to zero to show recorded visits alone. Never send it to GoatCounter.
const estimatedHistory = 160;
const format = new Intl.NumberFormat('en-US');

export default function VisitCounter() {
  const [visits, setVisits] = useState(null);
  const details = useRef(null);
  useEffect(() => {
    let mounted = true;
    readVisits().then((n) => {
      if (mounted) setVisits(n);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Missing data isn't zero. Never show a fabricated total when tracking is unavailable.
  const pending = visits === 'pending';
  if (visits === null || (pending && !estimatedHistory)) return null;
  const total = format.format(pending ? estimatedHistory : visits + estimatedHistory);
  const label = pending ? 'Est. history' : estimatedHistory ? 'Est. visits' : 'Visits';
  const recorded = pending ? 'Pending' : format.format(visits);
  return (
    <details
      className="visit-counter"
      ref={details}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) details.current.open = false;
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && details.current.open) {
          e.stopPropagation();
          details.current.open = false;
        }
      }}
    >
      <summary aria-label={`${label} ${total}. Recorded visits ${recorded}. Show details`}>
        <span>{label}</span>
        <strong>
          {estimatedHistory > 0 && '≈'}
          {total}
        </strong>
      </summary>
      <div className="visit-breakdown">
        <div>
          Recorded visits <b>{recorded}</b>
        </div>
        {estimatedHistory > 0 && (
          <>
            <div>
              Estimated history <b>≈{format.format(estimatedHistory)}</b>
            </div>
            <p>Before tracking began, we assumed one visit per week from Nov 2023 to Dec 2026.</p>
          </>
        )}
        <p>GoatCounter totals can take up to four hours to update.</p>
      </div>
    </details>
  );
}
