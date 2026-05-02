export type User = {
  id: string;
  username: string;
  email: string;
  password: string;
  avatar: string; // data url or empty
  banner: string;
  bio: string;
  isAdmin: boolean;
  banned: boolean;
  decoration: string; // id of decoration
  nameplate: string; // id
  effect: string; // id
  inventory: string[]; // decoration ids owned
  createdAt: number;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  friends: string[]; // user ids
  friendRequests: string[]; // incoming user ids
  pendingSent: string[];
};

export type Message = {
  id: string;
  authorId: string;
  content: string;
  timestamp: number;
  edited?: boolean;
  attachments?: { name: string; type: string; data: string }[];
  channelId: string;
  isBot?: boolean;
  mentions?: string[]; // 'everyone' or user ids
  reactions?: { emoji: string; users: string[] }[];
};

export type Channel = {
  id: string;
  name: string;
  type: 'text' | 'voice';
  serverId: string;
};

export type Server = {
  id: string;
  name: string;
  icon: string;
  banner: string;
  ownerId: string;
  members: string[];
  channels: Channel[];
  isPrivate: boolean;
  inviteCode?: string;
  inviteExpiry?: number; // timestamp or 0 for never
  bots: Bot[];
  emojis: { id: string; name: string; data: string }[];
};

export type DM = {
  id: string;
  participants: [string, string];
  messages: Message[];
};

export type Bot = {
  id: string;
  name: string;
  avatar: string;
  triggers: { keyword: string; response: string }[];
  commands: { name: string; description: string; response: string }[];
};

export type Decoration = {
  id: string;
  name: string;
  type: 'avatar' | 'nameplate' | 'effect';
  className?: string;
  imageData?: string;
};

export type AppSettings = {
  siteName: string;
  siteLogo: string;
  theme: 'purple' | 'dark';
};

export type AppState = {
  users: User[];
  servers: Server[];
  messages: Message[]; // server channel messages
  dms: DM[];
  decorations: Decoration[];
  settings: AppSettings;
  currentUserId: string | null;
  voiceChannelUsers: Record<string, { userId: string; muted: boolean; sharing: boolean }[]>;
};
