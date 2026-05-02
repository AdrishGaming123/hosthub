import { useEffect, useState, useCallback } from 'react';
import type { AppState, User, Decoration } from './types';

const STORAGE_KEY = 'disapp_state_v1';

const ADMIN: User = {
  id: 'admin-root',
  username: 'Admin',
  email: 'admin@gmail.com',
  password: '0987654321',
  avatar: '',
  banner: '',
  bio: 'System Administrator',
  isAdmin: true,
  banned: false,
  decoration: 'gold',
  nameplate: 'admin',
  effect: '',
  inventory: ['gold', 'rainbow', 'fire', 'ice', 'galaxy'],
  createdAt: Date.now(),
  status: 'online',
  friends: [],
  friendRequests: [],
  pendingSent: [],
};

const DEFAULT_DECORATIONS: Decoration[] = [
  { id: 'gold', name: 'Gold Frame', type: 'avatar', className: 'deco-gold' },
  { id: 'rainbow', name: 'Rainbow Ring', type: 'avatar', className: 'deco-rainbow' },
  { id: 'fire', name: 'Fire Aura', type: 'avatar', className: 'deco-fire' },
  { id: 'ice', name: 'Ice Aura', type: 'avatar', className: 'deco-ice' },
  { id: 'galaxy', name: 'Galaxy Aura', type: 'avatar', className: 'deco-galaxy' },
  { id: 'admin', name: 'Admin Nameplate', type: 'nameplate' },
  { id: 'rainbowname', name: 'Rainbow Name', type: 'nameplate' },
];

const DEFAULT_STATE: AppState = {
  users: [ADMIN],
  servers: [
    {
      id: 'srv-welcome',
      name: 'DISAPP Lounge',
      icon: '',
      banner: '',
      ownerId: 'admin-root',
      members: ['admin-root'],
      isPrivate: false,
      bots: [
        {
          id: 'bot-helper',
          name: 'HelperBot',
          avatar: '',
          triggers: [
            { keyword: 'hello', response: '👋 Hey there! Welcome to DISAPP!' },
            { keyword: 'help', response: 'Type / to see all commands!' },
          ],
          commands: [
            { name: 'ping', description: 'Check bot latency', response: '🏓 Pong! 42ms' },
            { name: 'hello', description: 'Say hi', response: '👋 Hello, friend!' },
            { name: 'roll', description: 'Roll a dice', response: '🎲 You rolled a [1-6]!' },
            { name: 'joke', description: 'Random joke', response: '😄 Why do programmers prefer dark mode? Because light attracts bugs!' },
            { name: 'time', description: 'Current time', response: '🕐 The time is now!' },
          ],
        },
      ],
      emojis: [],
      channels: [
        { id: 'ch-general', name: 'general', type: 'text', serverId: 'srv-welcome' },
        { id: 'ch-random', name: 'random', type: 'text', serverId: 'srv-welcome' },
        { id: 'ch-voice', name: 'General Voice', type: 'voice', serverId: 'srv-welcome' },
      ],
    },
  ],
  messages: [
    {
      id: 'm1',
      authorId: 'bot-helper',
      content: '🎉 Welcome to **DISAPP**! Type `/` to see commands, or just say hi!',
      timestamp: Date.now() - 60000,
      channelId: 'ch-general',
      isBot: true,
    },
  ],
  dms: [],
  decorations: DEFAULT_DECORATIONS,
  settings: {
    siteName: 'DISAPP',
    siteLogo: '',
    theme: 'purple',
  },
  currentUserId: null,
  voiceChannelUsers: {},
};

let state: AppState = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // ensure admin always exists
      if (!parsed.users.find((u: User) => u.email === 'admin@gmail.com')) {
        parsed.users.push(ADMIN);
      }
      // ensure decorations
      if (!parsed.decorations || parsed.decorations.length === 0) {
        parsed.decorations = DEFAULT_DECORATIONS;
      }
      return { ...DEFAULT_STATE, ...parsed };
    }
  } catch {}
  return DEFAULT_STATE;
})();

const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

function notify() {
  persist();
  listeners.forEach(l => l());
}

export function getState() { return state; }
export function setState(updater: (s: AppState) => AppState | void) {
  const next = updater(state);
  if (next) state = next;
  else state = { ...state };
  notify();
}

export function useStore<T>(selector: (s: AppState) => T): T {
  const [val, setVal] = useState(() => selector(state));
  useEffect(() => {
    const l = () => setVal(selector(state));
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return val;
}

export function useAppState() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force(x => x + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  const update = useCallback((fn: (s: AppState) => void) => {
    fn(state);
    notify();
  }, []);
  return [state, update] as const;
}

// Cross-tab sync
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY && e.newValue) {
    try {
      state = JSON.parse(e.newValue);
      listeners.forEach(l => l());
    } catch {}
  }
});

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function fileToDataURL(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}
