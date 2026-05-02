import { useState } from 'react';
import { fileToDataURL, setState, uid, useStore } from '../store';
import { Avatar } from './Avatar';

const TABS = [
  { id: 'general', label: '⚙️ General', icon: '⚙️' },
  { id: 'users', label: '👥 Users', icon: '👥' },
  { id: 'servers', label: '🏠 Servers', icon: '🏠' },
  { id: 'decorations', label: '✨ Decorations', icon: '✨' },
  { id: 'inventory', label: '🎁 Inventory', icon: '🎁' },
  { id: 'bots', label: '🤖 Bots', icon: '🤖' },
  { id: 'emojis', label: '😀 Emojis', icon: '😀' },
];

export function AdminPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState('general');
  const state = useStore(s => s);
  const me = state.users.find(u => u.id === state.currentUserId);
  if (!me?.isAdmin) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex anim-fade">
      <div className="flex-1 flex flex-col md:flex-row bg-bg-900 m-0 md:m-4 rounded-none md:rounded-2xl overflow-hidden">
        {/* Mobile top bar */}
        <div className="md:hidden h-14 flex items-center px-3 gap-2 border-b border-purple-500/10 glass">
          <span className="font-bold text-lg flex-1">Admin Panel</span>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-bg-700">×</button>
        </div>
        <div className="md:hidden border-b border-purple-500/10 overflow-x-auto no-scrollbar flex gap-1 p-2">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`px-3 py-2 rounded whitespace-nowrap text-sm font-semibold ${tab === t.id ? 'bg-purple-600' : 'bg-bg-700'}`}>
              {t.label}
            </button>
          ))}
        </div>
        {/* Desktop sidebar */}
        <div className="hidden md:flex w-60 bg-bg-800 border-r border-purple-500/10 flex-col">
          <div className="p-4 border-b border-purple-500/10 flex items-center justify-between">
            <span className="font-bold gradient-text text-lg">Admin Panel</span>
            <button onClick={onClose} className="w-7 h-7 rounded-full bg-bg-700 hover:bg-bg-600">×</button>
          </div>
          <div className="p-2 space-y-1 overflow-y-auto">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} className={`w-full text-left px-3 py-2 rounded ${tab === t.id ? 'bg-purple-600 text-white' : 'hover:bg-purple-500/20'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'general' && <GeneralTab />}
          {tab === 'users' && <UsersTab />}
          {tab === 'servers' && <ServersTab />}
          {tab === 'decorations' && <DecorationsTab />}
          {tab === 'inventory' && <InventoryTab />}
          {tab === 'bots' && <BotsTab />}
          {tab === 'emojis' && <EmojisTab />}
        </div>
      </div>
    </div>
  );
}

function GeneralTab() {
  const settings = useStore(s => s.settings);
  const [name, setName] = useState(settings.siteName);
  const [logo, setLogo] = useState(settings.siteLogo);

  const onLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    setLogo(await fileToDataURL(f));
  };
  const save = () => {
    setState(st => { st.settings.siteName = name; st.settings.siteLogo = logo; });
  };

  return (
    <div className="space-y-4 max-w-xl">
      <h2 className="text-2xl font-bold">General Settings</h2>
      <div>
        <label className="text-xs font-bold text-purple-200/70">SITE NAME</label>
        <input value={name} onChange={e => setName(e.target.value)} />
      </div>
      <div>
        <label className="text-xs font-bold text-purple-200/70">SITE LOGO</label>
        <input type="file" accept="image/*" onChange={onLogo} />
        {logo && <img src={logo} className="w-20 h-20 mt-2 rounded" />}
      </div>
      <button onClick={save} className="btn-primary px-4 py-2 rounded font-semibold">Save Settings</button>
    </div>
  );
}

function UsersTab() {
  const state = useStore(s => s);
  const me = state.users.find(u => u.id === state.currentUserId)!;
  const [editing, setEditing] = useState<string | null>(null);

  const toggleAdmin = (id: string) => setState(st => { const u = st.users.find(x => x.id === id); if (u) u.isAdmin = !u.isAdmin; });
  const toggleBan = (id: string) => setState(st => { const u = st.users.find(x => x.id === id); if (u) u.banned = !u.banned; });
  const del = (id: string) => { if (confirm('Delete this user?')) setState(st => { st.users = st.users.filter(u => u.id !== id); }); };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Users ({state.users.length})</h2>
      <div className="space-y-2">
        {state.users.map(u => (
          <div key={u.id} className="glass rounded-lg p-3 flex items-center gap-3">
            <Avatar user={u} size={44} />
            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate">{u.username} {u.isAdmin && '👑'} {u.banned && '🚫'}</div>
              <div className="text-xs text-purple-200/60 truncate">{u.email}</div>
            </div>
            <div className="flex gap-1 flex-wrap">
              <button onClick={() => setEditing(u.id)} className="px-2 py-1 bg-bg-700 hover:bg-purple-600 rounded text-xs">Edit</button>
              {u.id !== me.id && <>
                <button onClick={() => toggleAdmin(u.id)} className="px-2 py-1 bg-bg-700 hover:bg-purple-600 rounded text-xs">{u.isAdmin ? 'Remove Admin' : 'Make Admin'}</button>
                <button onClick={() => toggleBan(u.id)} className="px-2 py-1 bg-bg-700 hover:bg-red-600 rounded text-xs">{u.banned ? 'Unban' : 'Ban'}</button>
                <button onClick={() => del(u.id)} className="px-2 py-1 bg-red-600 rounded text-xs">Delete</button>
              </>}
            </div>
          </div>
        ))}
      </div>
      {editing && <UserEditModal userId={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function UserEditModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const state = useStore(s => s);
  const orig = state.users.find(u => u.id === userId)!;
  const [u, setU] = useState({ ...orig });
  const upload = async (k: 'avatar' | 'banner', e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    setU({ ...u, [k]: await fileToDataURL(f) });
  };
  const save = () => { setState(st => { const t = st.users.find(x => x.id === u.id); if (t) Object.assign(t, u); }); onClose(); };
  return (
    <div className="fixed inset-0 bg-black/80 z-[60] flex items-center justify-center p-4 anim-fade" onClick={onClose}>
      <div className="bg-bg-800 rounded-xl p-5 w-full max-w-md max-h-[90vh] overflow-y-auto anim-pop space-y-3" onClick={e => e.stopPropagation()}>
        <h3 className="text-xl font-bold">Edit User</h3>
        <input value={u.username} onChange={e => setU({ ...u, username: e.target.value })} placeholder="Username" />
        <input value={u.email} onChange={e => setU({ ...u, email: e.target.value })} placeholder="Email" />
        <input value={u.password} onChange={e => setU({ ...u, password: e.target.value })} placeholder="Password" />
        <textarea value={u.bio} onChange={e => setU({ ...u, bio: e.target.value })} placeholder="Bio" rows={2} />
        <div>
          <label className="text-xs">Avatar</label>
          <input type="file" accept="image/*" onChange={e => upload('avatar', e)} />
        </div>
        <div>
          <label className="text-xs">Banner</label>
          <input type="file" accept="image/*" onChange={e => upload('banner', e)} />
        </div>
        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="px-3 py-2 bg-bg-700 rounded">Cancel</button>
          <button onClick={save} className="btn-primary px-3 py-2 rounded">Save</button>
        </div>
      </div>
    </div>
  );
}

function ServersTab() {
  const servers = useStore(s => s.servers);
  const del = (id: string) => { if (confirm('Delete server?')) setState(st => { st.servers = st.servers.filter(s => s.id !== id); st.messages = st.messages.filter(m => !id.includes(m.channelId)); }); };
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Servers ({servers.length})</h2>
      <div className="space-y-2">
        {servers.map(s => (
          <div key={s.id} className="glass rounded-lg p-3 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl gradient-purple flex items-center justify-center font-bold">
              {s.icon ? <img src={s.icon} className="w-full h-full rounded-2xl object-cover" /> : s.name.slice(0, 2)}
            </div>
            <div className="flex-1">
              <div className="font-semibold">{s.name} {s.isPrivate && '🔒'}</div>
              <div className="text-xs text-purple-200/60">{s.members.length} members · {s.channels.length} channels</div>
            </div>
            <button onClick={() => del(s.id)} className="px-3 py-1 bg-red-600 rounded text-sm">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function DecorationsTab() {
  const decos = useStore(s => s.decorations);
  const [name, setName] = useState('');
  const [type, setType] = useState<'avatar' | 'nameplate' | 'effect'>('avatar');
  const [img, setImg] = useState('');
  const onImg = async (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (!f) return; setImg(await fileToDataURL(f)); };
  const create = () => {
    if (!name) return;
    setState(st => { st.decorations.push({ id: uid('dec'), name, type, imageData: img }); });
    setName(''); setImg('');
  };
  const del = (id: string) => setState(st => { st.decorations = st.decorations.filter(d => d.id !== id); });

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">✨ Avatar Maker / Decorations</h2>
      <div className="glass rounded-xl p-4 mb-4 space-y-3">
        <h3 className="font-bold">Create New Decoration</h3>
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Decoration name" />
        <select value={type} onChange={e => setType(e.target.value as any)}>
          <option value="avatar">Avatar Frame</option>
          <option value="nameplate">Nameplate</option>
          <option value="effect">Profile Effect</option>
        </select>
        <input type="file" accept="image/*,video/*,.gif" onChange={onImg} />
        {img && (
          <div>
            <div className="text-xs text-purple-200/60 mb-1">Preview:</div>
            <div className="relative inline-block">
              <div className="absolute inset-0 rounded-full bg-cover" style={{ backgroundImage: `url(${img})` }} />
              <div className="w-20 h-20 rounded-full gradient-purple m-1.5" />
            </div>
          </div>
        )}
        <button onClick={create} className="btn-primary px-4 py-2 rounded font-semibold">Create Decoration</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {decos.map(d => (
          <div key={d.id} className="glass rounded-lg p-3 text-center">
            <div className="text-sm font-semibold mb-1">{d.name}</div>
            <div className="text-xs text-purple-200/60 mb-2">{d.type}</div>
            <button onClick={() => del(d.id)} className="px-2 py-1 bg-red-600 rounded text-xs">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function InventoryTab() {
  const state = useStore(s => s);
  const [selUser, setSelUser] = useState(state.users[0]?.id || '');
  const user = state.users.find(u => u.id === selUser);
  const grant = (decId: string) => setState(st => {
    const u = st.users.find(x => x.id === selUser);
    if (u && !u.inventory.includes(decId)) u.inventory.push(decId);
  });
  const revoke = (decId: string) => setState(st => {
    const u = st.users.find(x => x.id === selUser);
    if (u) u.inventory = u.inventory.filter(d => d !== decId);
  });

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">🎁 User Inventory</h2>
      <select value={selUser} onChange={e => setSelUser(e.target.value)} className="mb-4">
        {state.users.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
      </select>
      {user && (
        <div className="glass rounded-xl p-4">
          <h3 className="font-bold mb-3">Inventory of {user.username}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {state.decorations.map(d => {
              const has = user.inventory.includes(d.id);
              return (
                <div key={d.id} className="flex items-center justify-between bg-bg-700 p-2 rounded">
                  <div>
                    <div className="font-semibold text-sm">{d.name}</div>
                    <div className="text-xs text-purple-200/60">{d.type}</div>
                  </div>
                  <button onClick={() => has ? revoke(d.id) : grant(d.id)} className={`px-3 py-1 rounded text-sm ${has ? 'bg-red-600' : 'btn-primary'}`}>
                    {has ? 'Revoke' : 'Grant'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function BotsTab() {
  const servers = useStore(s => s.servers);
  const [serverId, setServerId] = useState(servers[0]?.id || '');
  const server = servers.find(s => s.id === serverId);
  const [botName, setBotName] = useState('');
  const [trigKey, setTrigKey] = useState('');
  const [trigResp, setTrigResp] = useState('');
  const [cmdName, setCmdName] = useState('');
  const [cmdDesc, setCmdDesc] = useState('');
  const [cmdResp, setCmdResp] = useState('');
  const [selBot, setSelBot] = useState<string | null>(null);

  const createBot = () => {
    if (!botName || !server) return;
    setState(st => {
      const sv = st.servers.find(s => s.id === serverId);
      if (sv) sv.bots.push({ id: uid('bot'), name: botName, avatar: '', triggers: [], commands: [] });
    });
    setBotName('');
  };
  const addTrig = () => {
    if (!selBot || !trigKey) return;
    setState(st => {
      const sv = st.servers.find(s => s.id === serverId);
      const b = sv?.bots.find(x => x.id === selBot);
      if (b) b.triggers.push({ keyword: trigKey, response: trigResp });
    });
    setTrigKey(''); setTrigResp('');
  };
  const addCmd = () => {
    if (!selBot || !cmdName) return;
    setState(st => {
      const sv = st.servers.find(s => s.id === serverId);
      const b = sv?.bots.find(x => x.id === selBot);
      if (b) b.commands.push({ name: cmdName, description: cmdDesc, response: cmdResp });
    });
    setCmdName(''); setCmdDesc(''); setCmdResp('');
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">🤖 Discord Bots</h2>
      <select value={serverId} onChange={e => { setServerId(e.target.value); setSelBot(null); }} className="mb-4">
        {servers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <div className="glass rounded-xl p-4 mb-4 flex gap-2">
        <input value={botName} onChange={e => setBotName(e.target.value)} placeholder="New bot name" />
        <button onClick={createBot} className="btn-primary px-4 rounded font-semibold whitespace-nowrap">Create Bot</button>
      </div>
      {server?.bots.map(b => (
        <div key={b.id} className="glass rounded-xl p-4 mb-3">
          <div className="flex justify-between items-center cursor-pointer" onClick={() => setSelBot(selBot === b.id ? null : b.id)}>
            <div className="font-bold">🤖 {b.name}</div>
            <div className="text-xs text-purple-200/60">{b.triggers.length} triggers · {b.commands.length} commands</div>
          </div>
          {selBot === b.id && (
            <div className="mt-3 space-y-3">
              <div className="border-t border-purple-500/10 pt-3">
                <h4 className="font-semibold text-sm mb-2">Quick Reply Triggers</h4>
                <div className="space-y-1 mb-2">
                  {b.triggers.map((t, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm bg-bg-700 p-2 rounded">
                      <span className="font-mono text-purple-300">"{t.keyword}"</span>
                      <span>→</span>
                      <span className="flex-1">{t.response}</span>
                      <button onClick={() => setState(st => { const sv = st.servers.find(s => s.id === serverId); const bb = sv?.bots.find(x => x.id === b.id); if (bb) bb.triggers.splice(i, 1); })} className="text-red-400">×</button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={trigKey} onChange={e => setTrigKey(e.target.value)} placeholder="keyword" className="!w-32" />
                  <input value={trigResp} onChange={e => setTrigResp(e.target.value)} placeholder="response" />
                  <button onClick={addTrig} className="btn-primary px-3 rounded text-sm whitespace-nowrap">Add</button>
                </div>
              </div>
              <div className="border-t border-purple-500/10 pt-3">
                <h4 className="font-semibold text-sm mb-2">Slash Commands</h4>
                <div className="space-y-1 mb-2">
                  {b.commands.map((c, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm bg-bg-700 p-2 rounded">
                      <span className="font-mono text-purple-300">/{c.name}</span>
                      <span className="text-purple-200/60">{c.description}</span>
                      <span className="flex-1 truncate">→ {c.response}</span>
                      <button onClick={() => setState(st => { const sv = st.servers.find(s => s.id === serverId); const bb = sv?.bots.find(x => x.id === b.id); if (bb) bb.commands.splice(i, 1); })} className="text-red-400">×</button>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input value={cmdName} onChange={e => setCmdName(e.target.value)} placeholder="name" />
                  <input value={cmdDesc} onChange={e => setCmdDesc(e.target.value)} placeholder="description" />
                  <input value={cmdResp} onChange={e => setCmdResp(e.target.value)} placeholder="response" />
                </div>
                <button onClick={addCmd} className="btn-primary px-3 py-1 rounded text-sm mt-2">Add Command</button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function EmojisTab() {
  const servers = useStore(s => s.servers);
  const [serverId, setServerId] = useState(servers[0]?.id || '');
  const server = servers.find(s => s.id === serverId);
  const [name, setName] = useState('');
  const [data, setData] = useState('');
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (!f) return; setData(await fileToDataURL(f)); };
  const add = () => {
    if (!name || !data || !server) return;
    setState(st => {
      const sv = st.servers.find(s => s.id === serverId);
      if (sv) sv.emojis.push({ id: uid('em'), name, data });
    });
    setName(''); setData('');
  };
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">😀 Custom Emojis</h2>
      <select value={serverId} onChange={e => setServerId(e.target.value)} className="mb-4">
        {servers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <div className="glass rounded-xl p-4 mb-4 space-y-2">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="emoji_name (no spaces)" />
        <input type="file" accept="image/*,.gif" onChange={onFile} />
        {data && <img src={data} className="w-12 h-12" />}
        <button onClick={add} className="btn-primary px-4 py-2 rounded font-semibold">Add Emoji</button>
      </div>
      <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
        {server?.emojis.map(em => (
          <div key={em.id} className="glass rounded p-2 text-center">
            <img src={em.data} className="w-10 h-10 mx-auto" />
            <div className="text-xs mt-1 truncate">:{em.name}:</div>
            <button onClick={() => setState(st => { const sv = st.servers.find(s => s.id === serverId); if (sv) sv.emojis = sv.emojis.filter(e => e.id !== em.id); })} className="text-red-400 text-xs mt-1">Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}
