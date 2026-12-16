import React, { lazy, Suspense, useMemo, useState, useEffect } from 'react';
import { cats, experiences, profile, tabs } from './content';
import SkinPicker, { readSkin, saveSkin } from './SkinPicker';
import VisitCounter from './VisitCounter';
import { startAnalytics, trackEvent } from './analytics';
import './App.css';

function useBellevueTime() {
  const [time, setTime] = useState(() => getBellevueTime());

  useEffect(() => {
    const interval = setInterval(() => setTime(getBellevueTime()), 60000);
    return () => clearInterval(interval);
  }, []);

  return time;
}

function getBellevueTime() {
  const now = new Date();
  const options = { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit', hour12: false };
  const timeStr = now.toLocaleTimeString('en-US', options);
  const hour = parseInt(timeStr.split(':')[0], 10);
  const minute = parseInt(timeStr.split(':')[1], 10);
  const isNight = hour >= 19 || hour < 7;
  const dayProgress = ((hour * 60 + minute) / 1440) * 100;
  return { timeStr, isNight, dayProgress };
}

function Cyberpunk({ onSkinChange }) {
  const [activeTab, setActiveTab] = useState('about');
  const { timeStr, isNight, dayProgress } = useBellevueTime();

  const sectionContent = useMemo(() => {
    if (activeTab === 'about') {
      return (
        <section className="panel-grid" aria-label="about section">
          <article className="card large-card">
            <p className="card-index">01 / PROFILE</p>
            <h2>About Me</h2>
            <p>{profile.intro}</p>
            <div className="chip-row">
              {profile.interests.map((interest) => (
                <span key={interest} className="chip">
                  {interest}
                </span>
              ))}
            </div>
          </article>
          <article className="card image-card">
            <p className="card-index">02 / OFF HOURS</p>
            <h3>Life Snapshot</h3>
            <div className="cat-gallery" aria-label="my cats">
              {cats.map((cat) => (
                <figure key={cat.name} className={`cat-card cat-card--${cat.name.toLowerCase()}`}>
                  <img src={cat.image} alt={cat.alt} className="cat-image" />
                  <figcaption>
                    <span className="cat-name">{cat.name}</span>
                    <span className="cat-status">SUBJECT / VERIFIED</span>
                    <p>{cat.note}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </article>
        </section>
      );
    }

    if (activeTab === 'experience') {
      return (
        <section className="timeline" aria-label="experience section">
          {experiences.map((item, index) => (
            <article key={item.title} className="card timeline-item">
              <p className="card-index">LOG / {String(index + 1).padStart(2, '0')}</p>
              <div className="timeline-header">
                <h3>{item.title}</h3>
                <span className="badge">{item.tag}</span>
              </div>
              <p>{item.summary}</p>
              <ul>
                {item.metric && <li>{item.metric.point}</li>}
                {item.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              {item.link && (
                <a
                  onClick={() => trackEvent('out-project-' + (index + 1))}
                  href={item.link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                >
                  {item.link.label}
                </a>
              )}
            </article>
          ))}
        </section>
      );
    }

    return null;
  }, [activeTab]);

  return (
    <div className="app-shell">
      <div className="data-stream" aria-hidden="true">
        <span>SYS.2077 // NEURAL LINK ACTIVE // NIGHT CITY RELAY // BUILDING TOMORROW_</span>
      </div>
      <aside className="sidebar">
        <div className="identity">
          <div className={`identity-bar ${isNight ? 'identity-bar--night' : 'identity-bar--day'}`} style={{ left: `${dayProgress}%` }} />
          <p className="sidebar-label">{isNight ? 'Night Shift' : 'Day Shift'} / Portfolio</p>
          <h1 data-text={profile.name}>{profile.name}</h1>
          <p className="sidebar-title">{profile.title}</p>
        </div>
        <nav className="tab-list" aria-label="Main navigation">
          {tabs.map((tab, index) => (
            <button
              type="button"
              key={tab.key}
              className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <span>0{index + 1}</span>
              {tab.label}
            </button>
          ))}
        </nav>
        <SkinPicker skin="cyberpunk" onChange={onSkinChange} />
        <VisitCounter />
        <div className="signal" aria-label="system status online">
          <span className="signal-dot" />
          <span>Signal online</span>
          <span className="signal-code">BLV / {timeStr}</span>
        </div>
      </aside>

      <main className="content-area">
        <div className="hud-corners" aria-hidden="true" />
        <header className="topbar">
          <div>
            <p className="eyebrow">Channel 07 / Personal Archive</p>
            <h2>Projects <i /> Interests <i /> Notes</h2>
          </div>
          <a
            onClick={() => trackEvent('out-github')}
            href="https://github.com/cheeseQI"
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            GitHub <span aria-hidden="true">↗</span>
          </a>
        </header>

        <div className="content-wrapper">{sectionContent}</div>
      </main>
    </div>
  );
}

const OrbitSite = lazy(() => import('./orbit/OrbitSite'));

export default function App() {
  const [skin, setSkin] = useState(readSkin);

  useEffect(() => {
    startAnalytics(skin);
  }, [skin]);

  function changeSkin(next) {
    if (next === skin) return;
    trackEvent('skin-' + next);
    saveSkin(next);
    setSkin(next);
    window.scrollTo(0, 0);
  }

  if (skin === 'outer-wilds') {
    return (
      <Suspense fallback={<div className="skin-loading" role="status">Loading system map…</div>}>
        <OrbitSite onSkinChange={changeSkin} />
      </Suspense>
    );
  }

  return <Cyberpunk onSkinChange={changeSkin} />;
}
