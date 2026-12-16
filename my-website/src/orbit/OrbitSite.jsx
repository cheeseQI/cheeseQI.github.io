import React, { useEffect, useRef, useState } from 'react';
import { cats, experiences, profile, tabs } from '../content';
import SkinPicker from '../SkinPicker';
import { Campfire, Reticle, Deck, LogIcon } from './Cockpit';
import VisitCounter from '../VisitCounter';
import { trackEvent, trackPlanet } from '../analytics';
import './orbit.css';

const number = (n) => String(n).padStart(2, '0');

function FlightLog({ index, select, step }) {
  const project = experiences[index];
  const panel = useRef(null);
  useEffect(() => {
    panel.current.scrollTop = 0;
  }, [index]);

  return (
    <article ref={panel}>
      <div className="logID">
        <LogIcon index={index} />
        <span>
          {project
            ? `${number(index + 1)} / ${number(experiences.length)}  ·  ${project.planet}`
            : 'Flight profile'}
        </span>
      </div>
      <div id="copy" aria-live="polite">
        <h1 id="title">{project ? project.title : profile.name}</h1>
        <div id="tag">{project ? project.tag : profile.title}</div>
        <div id="info">
          {project ? (
            <>
              <p>{project.summary}</p>
              {project.metric && (
                <>
                  <strong>{project.metric.value}</strong>
                  {project.metric.label}
                </>
              )}
              {project.points.map((point) => (
                <p className={project.metric ? undefined : 'item'} key={point}>
                  {point}
                </p>
              ))}
              {project.link && (
                <a
                  onClick={() => trackEvent('out-project-' + (index + 1))}
                  href={project.link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {project.link.label} ↗
                </a>
              )}
            </>
          ) : (
            <>
              <p>{profile.intro}</p>
              <div className="interests">{profile.interests.join(' · ')}</div>
              <div className="crew">
                {cats.map((cat) => (
                  <figure key={cat.name}>
                    <img src={cat.image} alt={cat.alt} />
                    <figcaption>{cat.name}</figcaption>
                  </figure>
                ))}
              </div>
              <a
                onClick={() => trackEvent('out-github')}
                href="https://github.com/cheeseQI"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub ↗
              </a>
            </>
          )}
        </div>
      </div>
      {project && (
        <div className="bottom">
          <button id="prev" onClick={() => step(-1)}>
            ← Prev
          </button>
          <div id="pager">
            {experiences.map(({ planet }, i) => (
              <button
                key={planet}
                aria-label={planet}
                aria-current={index === i || undefined}
                onClick={() => select(i)}
              />
            ))}
          </div>
          <button id="next" onClick={() => step(1)}>
            Next →
          </button>
        </div>
      )}
    </article>
  );
}

export default function OrbitSite({ onSkinChange }) {
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState('loading');
  const space = useRef(null);
  const flight = useRef(null);
  const lastProject = useRef(0);
  const showingProfile = useRef(false);
  const about = index === -1;

  function show(i) {
    showingProfile.current = i === -1;
    if (i >= 0) lastProject.current = i;
    setIndex(i);
  }

  useEffect(() => {
    let stopped = false;
    // Only load Three.js and build the scene when the space view is mounted.
    import('./flight')
      .then(({ mountFlight }) => {
        if (stopped) return;
        flight.current = mountFlight(space.current, show, lastProject.current, showingProfile.current);
        setStatus('ready');
      })
      .catch((error) => {
        if (stopped) return;
        console.warn('System map unavailable', error);
        setStatus('unavailable');
      });
    return () => {
      stopped = true;
      flight.current?.destroy();
      flight.current = null;
    };
  }, []);

  function select(i) {
    if (flight.current) flight.current.gotoWorld(i);
    else {
      if (i >= 0) trackPlanet(i);
      show(i === -1 ? lastProject.current : i);
    }
  }

  function step(delta) {
    if (flight.current) flight.current.cycle(delta);
    else select((index + delta + experiences.length) % experiences.length);
  }

  function navigate(key) {
    if (key === 'experience') select(-1);
    else if (flight.current) flight.current.showAbout();
    else show(-1);
  }

  return (
    <div className="orbit-site">
      <header>
        <div className="pilot">
          <Campfire />
          {profile.name}
        </div>
        <nav aria-label="Main navigation">
          {tabs.map((tab) => (
            <button
              id={tab.key}
              key={tab.key}
              className={(tab.key === 'about') === about ? 'on' : ''}
              onClick={() => navigate(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="transmission">
          <SkinPicker skin="outer-wilds" onChange={onSkinChange} />
          <a
            onClick={() => trackEvent('out-github')}
            href="https://github.com/cheeseQI"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>
        </div>
      </header>
      <main>
        <section id="space" aria-label="Interactive 3D solar system" ref={space} data-status={status}>
          <canvas
            id="sky"
            tabIndex={0}
            aria-label="Select a world or zoom in to approach. Zoom out or press Escape to return to the system map. Drag to orbit. Use the arrow keys to switch."
          />
          <Reticle />
          <div id="actions">
            {experiences.map(({ planet }, i) => (
              <button
                key={planet}
                className="label"
                data-world={i}
                aria-current={index === i || undefined}
                onClick={() => select(i)}
              >
                {planet}
              </button>
            ))}
          </div>
          <div className="bar">
            <button id="home" onClick={() => select(-1)}>
              System map
            </button>
            <div className="tools">
              <button
                id="minus"
                title="Zoom out"
                aria-label="Zoom out"
                onClick={() => flight.current?.zoom(-0.2)}
              >
                −
              </button>
              <button
                id="plus"
                title="Zoom in"
                aria-label="Zoom in"
                onClick={() => flight.current?.zoom(0.2)}
              >
                +
              </button>
              <button
                id="reset"
                title="Reset camera"
                aria-label="Reset camera"
                onClick={() => flight.current?.resetView()}
              >
                ↺
              </button>
              <button id="motion" onClick={() => flight.current?.toggleMotion()} />
            </div>
          </div>
          <div id="controls" />
          <div id="sandFlow" hidden />
          {status === 'loading' && (
            <div role="status" className="chart-status">
              Loading system map…
            </div>
          )}
          {status === 'unavailable' && (
            <div role="status" className="chart-status">
              3D view unavailable · Select a planet
            </div>
          )}
          <Deck>{about ? profile.name : experiences[index].planet}</Deck>
          <VisitCounter />
        </section>
        <FlightLog index={index} select={select} step={step} />
      </main>
    </div>
  );
}
