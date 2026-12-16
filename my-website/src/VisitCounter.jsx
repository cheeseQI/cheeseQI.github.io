import React, { useEffect, useState } from 'react';
import { readVisits } from './analytics';
import './VisitCounter.css';

const format = new Intl.NumberFormat('en-US');

export default function VisitCounter() {
  const [visits, setVisits] = useState(null);
  useEffect(() => {
    let mounted = true;
    readVisits().then((n) => {
      if (mounted) setVisits(n);
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (visits === null) return null;
  return (
    <div className="visit-counter">
      <span>{visits === 1 ? 'Recorded visit' : 'Recorded visits'}</span>
      {visits === 'pending' ? (
        <strong aria-label="Pending">—</strong>
      ) : (
        <strong>{format.format(visits)}</strong>
      )}
    </div>
  );
}
