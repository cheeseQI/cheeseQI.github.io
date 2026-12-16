import React from 'react';
import './SkinPicker.css';

const storageKey = 'cheeseqi.portfolio.skin';
const skins = [
  { id: 'cyberpunk', label: 'Cyberpunk' },
  { id: 'outer-wilds', label: 'Outer Wilds' },
];

export function readSkin() {
  try {
    return localStorage.getItem(storageKey) === 'outer-wilds' ? 'outer-wilds' : 'cyberpunk';
  } catch {
    return 'cyberpunk';
  }
}

export function saveSkin(skin) {
  try {
    localStorage.setItem(storageKey, skin);
  } catch {
    // A blocked storage policy should only affect persistence.
  }
}

export default function SkinPicker({ skin, onChange }) {
  return (
    <div className="skin-picker" role="group" aria-label="Site skin">
      {skins.map(({ id, label }) => (
        <button key={id} type="button" aria-pressed={skin === id} onClick={() => onChange(id)}>
          {id === 'cyberpunk' ? (
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M2 5h11l-3 4h8l-6 6H4l3-4H1l4-6M10 9l-3 2" />
            </svg>
          ) : (
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="10" cy="10" r="6.5" />
              <ellipse cx="10" cy="10" rx="10" ry="2.6" transform="rotate(-32 10 10)" />
            </svg>
          )}
          {label}
        </button>
      ))}
    </div>
  );
}
