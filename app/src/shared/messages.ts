export type Message =
  | { type: 'import:start'; days: number }
  | { type: 'status:get' }
  | { type: 'data:wipe' }
  | { type: 'tracking:set'; enabled: boolean }
  | { type: 'niches:set'; enabled: boolean };

export type ImportProgress = {
  state: 'idle' | 'running' | 'done' | 'error';
  processed: number;
  total: number;
  startedAt?: number;
  finishedAt?: number;
  error?: string;
};

export type Status = {
  consent: boolean;
  tracking: boolean;
  paused: boolean;
  tabsGranted: boolean;
  historyGranted: boolean;
  progress: ImportProgress;
  visits: number;
  sites: number;
  firstVisit: number | null;
  lastVisit: number | null;
};
