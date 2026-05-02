import { useState } from 'react';
import { fileToDataURL, setState, uid, useStore } from '../store';
import type { Server } from '../types';

export function CreateServerModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const me = useStore(s => s.users.find(u => u.id === s.currentUserId)!);
  const isAdmin = me.isAdmin;
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [err, setErr] = useState('');

  const onIcon = async (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (!f) return; setIcon(await fileToDataURL(f)); };

  const create = () => {
    if (!isAdmin) return setErr('Only admins can create servers');
    if (!name) return setErr('Name required');
    const id = uid('srv');
    const sv: Server = {
      id, name, icon, banner: '',
      ownerId: me.id,
      members: [me.id],
      isPrivate,
      bots: [],
      emojis: [],
      channels: [
        { id: uid('ch'), name: 'general', type: 'text', serverId: id },
        { id: uid('ch'), name: 'voice', type: 'voice', serverId: id },
      ],
    };
    setState(st => { st.servers.push(sv); });
    onCreated(id);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 anim-fade" onClick={onClose}>
      <div className="bg-bg-800 rounded-2xl p-6 w-full max-w-md anim-pop" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold mb-1 text-center">Create a Server</h2>
        <p className="text-sm text-purple-200/60 text-center mb-4">Your server is where you and your friends hang out.</p>
        {!isAdmin && <div className="bg-red-500/10 text-red-300 p-3 rounded mb-3 text-sm">Only admins can create servers. Contact an admin.</div>}
        <div className="space-y-3">
          <div className="flex justify-center">
            <label className="cursor-pointer">
              <input type="file" accept="image/*" onChange={onIcon} className="hidden" />
              <div className="w-20 h-20 rounded-full border-2 border-dashed border-purple-400 flex items-center justify-center text-2xl overflow-hidden">
                {icon ? <img src={icon} className="w-full h-full object-cover" /> : '📷'}
              </div>
            </label>
          </div>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="My Awesome Server" />
          <label className="flex items-center gap-2 cursor-pointer p-2 bg-bg-700 rounded">
            <input type="checkbox" className="!w-auto" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />
            <span className="text-sm">🔒 Private server (invite-only)</span>
          </label>
          {err && <div className="text-red-400 text-sm">{err}</div>}
          <div className="flex gap-2 justify-end">
            <button onClick={onClose} className="px-4 py-2 bg-bg-700 rounded">Cancel</button>
            <button onClick={create} disabled={!isAdmin} className="btn-primary px-4 py-2 rounded font-semibold disabled:opacity-50">Create</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ServerSettingsModal({ serverId, onClose }: { serverId: string; onClose: () => void }) {
  const state = useStore(s => s);
  const orig = state.servers.find(s => s.id === serverId)!;
  const me = state.users.find(u => u.id === state.currentUserId)!;
  const [tab, setTab] = useState<'overview' | 'channels' | 'invite' | 'members'>('overview');
  const [name, setName] = useState(orig.name);
  const [icon, setIcon] = useState(orig.icon);
  const [banner, setBanner] = useState(orig.banner);
  const [chName, setChName] = useState('');
  const [chType, setChType] = useState<'text' | 'voice'>('text');
  const [expiry, setExpiry] = useState(7);
  const [neverExp, setNeverExp] = useState(false);
  const [genLink, setGenLink] = useState('');

  const isOwner = orig.ownerId === me.id || me.isAdmin;
  if (!isOwner) return null;

  const upload = async (k: 'icon' | 'banner', e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const data = await fileToDataURL(f);
    if (k === 'icon') setIcon(data); else setBanner(data);
  };
  const saveOverview = () => {
    setState(st => { const s = st.servers.find(x => x.id === serverId); if (s) { s.name = name; s.icon = icon; s.banner = banner; } });
  };
  const addChannel = () => {
    if (!chName) return;
    setState(st => { const s = st.servers.find(x => x.id === serverId); if (s) s.channels.push({ id: uid('ch'), name: chName, type: chType, serverId }); });
    setChName('');
  };
  const delChannel = (id: string) => setState(st => { const s = st.servers.find(x => x.id === serverId); if (s) s.channels = s.channels.filter(c => c.id !== id); });
  const generateInvite = () => {
    const code = neverExp ? orig.name.replace(/\s/g, '-').toLowerCase() : Math.random().toString(36).slice(2, 10);
    const link = `disapp.com/${code}`;
    const exp = neverExp ? 0 : Date.now() + expiry * 24 * 60 * 60 * 1000;
    setState(st => { const s = st.servers.find(x => x.id === serverId); if (s) { s.inviteCode = code; s.inviteExpiry = exp; } });
    setGenLink(link);
  };
  const kick = (uid: string) => setState(st => { const s = st.servers.find(x => x.id === serverId); if (s) s.members = s.members.filter(m => m !== uid); });

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex anim-fade" onClick={onClose}>
      <div className="flex-1 m-0 md:m-6 bg-bg-900 rounded-none md:rounded-2xl flex flex-col md:flex-row overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="md:hidden h-14 flex items-center px-3 border-b border-purple-500/10">
          <span className="font-bold flex-1">Server Settings</span>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-bg-700">×</button>
        </div>
        <div className="md:hidden border-b border-purple-500/10 overflow-x-auto no-scrollbar flex gap-1 p-2">
          {(['overview','channels','invite','members'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1 rounded whitespace-nowrap text-sm ${tab === t ? 'bg-purple-600' : 'bg-bg-700'}`}>{t}</button>
          ))}
        </div>
        <div className="hidden md:flex w-56 bg-bg-800 flex-col">
          <div className="p-4 flex justify-between items-center">
            <span className="font-bold gradient-text">Server Settings</span>
            <button onClick={onClose} className="w-7 h-7 rounded-full bg-bg-700">×</button>
          </div>
          <div className="px-2 space-y-1">
            {(['overview','channels','invite','members'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} className={`w-full text-left px-3 py-2 rounded capitalize ${tab === t ? 'bg-purple-600' : 'hover:bg-purple-500/20'}`}>{t}</button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'overview' && (
            <div className="space-y-4 max-w-xl">
              <h2 className="text-2xl font-bold">Overview</h2>
              <div>
                <label className="text-xs font-bold">SERVER NAME</label>
                <input value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-bold">SERVER ICON</label>
                <input type="file" accept="image/*" onChange={e => upload('icon', e)} />
                {icon && <img src={icon} className="w-20 h-20 rounded-full mt-2 object-cover" />}
              </div>
              <div>
                <label className="text-xs font-bold">SERVER BANNER</label>
                <input type="file" accept="image/*" onChange={e => upload('banner', e)} />
                {banner && <img src={banner} className="w-full h-24 rounded mt-2 object-cover" />}
              </div>
              <button onClick={saveOverview} className="btn-primary px-4 py-2 rounded font-semibold">Save</button>
            </div>
          )}
          {tab === 'channels' && (
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold mb-4">Channels</h2>
              <div className="space-y-1 mb-4">
                {orig.channels.map(c => (
                  <div key={c.id} className="flex items-center justify-between bg-bg-700 p-2 rounded">
                    <span>{c.type === 'voice' ? '🔊' : '#'} {c.name}</span>
                    <button onClick={() => delChannel(c.id)} className="text-red-400 px-2">Delete</button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={chName} onChange={e => setChName(e.target.value)} placeholder="channel-name" />
                <select value={chType} onChange={e => setChType(e.target.value as any)} className="!w-auto">
                  <option value="text">Text</option>
                  <option value="voice">Voice</option>
                </select>
                <button onClick={addChannel} className="btn-primary px-4 rounded whitespace-nowrap">Add</button>
              </div>
            </div>
          )}
          {tab === 'invite' && (
            <div className="max-w-xl space-y-3">
              <h2 className="text-2xl font-bold">Invite Link</h2>
              <p className="text-sm text-purple-200/60">{orig.isPrivate ? '🔒 Private server - link required to join' : '🌐 Public server'}</p>
              <label className="flex items-center gap-2"><input type="checkbox" className="!w-auto" checked={neverExp} onChange={e => setNeverExp(e.target.checked)} /> Never expire</label>
              {!neverExp && (
                <div>
                  <label className="text-xs">Expires in (days, default 7)</label>
                  <input type="number" value={expiry} onChange={e => setExpiry(+e.target.value || 7)} />
                </div>
              )}
              <button onClick={generateInvite} className="btn-primary px-4 py-2 rounded font-semibold">Generate Invite Link</button>
              {(genLink || orig.inviteCode) && (
                <div className="bg-bg-700 p-3 rounded">
                  <div className="text-xs text-purple-200/60 mb-1">Invite link:</div>
                  <div className="font-mono text-purple-300 break-all">{genLink || `disapp.com/${orig.inviteCode}`}</div>
                  {orig.inviteExpiry !== undefined && (
                    <div className="text-xs mt-1 text-purple-200/60">
                      {orig.inviteExpiry === 0 ? 'Never expires' : `Expires ${new Date(orig.inviteExpiry).toLocaleString()}`}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {tab === 'members' && (
            <div className="max-w-xl">
              <h2 className="text-2xl font-bold mb-4">Members ({orig.members.length})</h2>
              <div className="space-y-1">
                {orig.members.map(mid => {
                  const u = state.users.find(x => x.id === mid);
                  if (!u) return null;
                  return (
                    <div key={mid} className="flex items-center gap-2 bg-bg-700 p-2 rounded">
                      <span className="flex-1">{u.username} {u.id === orig.ownerId && '👑'}</span>
                      {u.id !== orig.ownerId && <button onClick={() => kick(mid)} className="text-red-400 px-2">Kick</button>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function JoinServerModal({ onClose }: { onClose: () => void }) {
  const me = useStore(s => s.users.find(u => u.id === s.currentUserId)!);
  const servers = useStore(s => s.servers);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const join = () => {
    setErr('');
    const c = code.replace('disapp.com/', '').trim();
    const sv = servers.find(s => s.inviteCode === c || s.name.replace(/\s/g, '-').toLowerCase() === c);
    if (!sv) return setErr('Invalid invite');
    if (sv.inviteExpiry && sv.inviteExpiry > 0 && sv.inviteExpiry < Date.now()) return setErr('Invite expired');
    setState(st => { const s = st.servers.find(x => x.id === sv.id); if (s && !s.members.includes(me.id)) s.members.push(me.id); });
    onClose();
  };
  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 anim-fade" onClick={onClose}>
      <div className="bg-bg-800 rounded-2xl p-6 w-full max-w-md anim-pop" onClick={e => e.stopPropagation()}>
        <h2 className="text-2xl font-bold mb-3">Join a Server</h2>
        <input value={code} onChange={e => setCode(e.target.value)} placeholder="disapp.com/inviteCode" />
        {err && <div className="text-red-400 text-sm mt-2">{err}</div>}
        <div className="flex gap-2 justify-end mt-4">
          <button onClick={onClose} className="px-4 py-2 bg-bg-700 rounded">Cancel</button>
          <button onClick={join} className="btn-primary px-4 py-2 rounded font-semibold">Join</button>
        </div>
      </div>
    </div>
  );
}
