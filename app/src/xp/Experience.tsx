import { useEffect, useMemo, useRef, useState } from 'react';
import type { Settings, Wrapped } from '../analytics/types';
import { makeNamer } from './aliases';
import { Gate, type GateChoice } from './Gate';
import { Loader } from './Loader';
import { rewardsFor } from './rewards';
import { sound } from './sound';
import { Story } from './Story';
import './xp.css';

const PREF_KEY = 'ww-xp-prefs';
const readPrefs = (): { sound?: boolean } => { try { return JSON.parse(localStorage.getItem(PREF_KEY) ?? '{}'); } catch { return {}; } };
const writePrefs = (p: { sound: boolean }) => { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch { /* storage can be unavailable */ } };

export interface ExperienceProps {
  w: Wrapped;
  settings: Settings;
  /** Persist a settings change; the parent recomputes `w` from it. */
  update: (patch: Partial<Settings>) => void;
  onClose: () => void;
  /** Extra buttons on the last slide, e.g. "See the numbers". */
  extras?: { label: string; onClick: () => void }[];
  /** Real progress (0..1) of a job running behind the loader, such as a history import. */
  progress?: number | null;
  /** Whether page titles were read, so the niche switch makes sense. */
  nichesAvailable?: boolean;
  /** Skip the start screen (e.g. replaying with the last choices). */
  skipGate?: boolean;
}

/** Start screen → loading screen → playable story. Full screen, same on the website and in the extension. */
export function Experience({ w, settings, update, onClose, extras = [], progress = null, nichesAvailable, skipGate }: ExperienceProps) {
  const [stage, setStage] = useState<'gate' | 'load' | 'story'>(skipGate ? 'load' : 'gate');
  const [run, setRun] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const level = settings.roast;
  const names = settings.names ?? 'roast';
  const name = useMemo(() => makeNamer(names), [names]);
  const r = useMemo(() => rewardsFor(w), [w]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; sound.stop(); };
  }, []);

  const start = (c: GateChoice) => {
    writePrefs({ sound: c.sound });
    update({ roast: c.level, names: c.names, deepNiches: c.niches });
    setStage('load');
  };
  const close = () => { sound.stop(); onClose(); };
  const initial: GateChoice = { level, names, sound: readPrefs().sound ?? true, niches: settings.deepNiches !== false };

  return (
    <div className="xp-overlay" role="dialog" aria-modal="true" aria-label="Your WebWrapped story">
      <div className="xp-frame" ref={frame}>
        {stage === 'gate' && <Gate w={w} initial={initial} nichesAvailable={nichesAvailable ?? !!w.niches} onStart={start} onClose={close} />}
        {stage === 'load' && <Loader key={run} w={w} level={level} name={name} progress={progress} onDone={() => setStage('story')} />}
        {stage === 'story' && <Story key={run} w={w} r={r} level={level} name={name} frame={frame} onClose={close} extras={extras}
          onReplay={() => { setRun((n) => n + 1); setStage('gate'); }} />}
      </div>
    </div>
  );
}
