import { useState } from 'react';
import { fileToDataURL, setState, useStore } from '../store';
import type { User } from '../types';
import { Avatar, UserName } from './Avatar';

export function ProfileModal({ userId, onClose }: { userId: string; onClose: () => void }) {
  const state = useStore(s => s);
  const me = state.users.find(u => u.id === state.currentUserId)!;
  const user = state.users.find(u => u.id === userId);
  const [editing, setEditing] = useState(false);
  if (!user) return null;
  const isMe = user.id === me.id;
  const canEdit = isMe || me.isAdmin;

  const sendFR = () => {
    setState(st => {
      const u = st.users.find(x => x.id === user.id)!;
      const m = st.users.find(x => x.id === me.id)!;
      if (!u.friendRequests.includes(m.id) && !u.friends.includes(m.id)) u.friendRequests.push(m.id);
      if (!m.pendingSent.includes(u.id)) m.pendingSent.push(u.id);
    });
    onClose();
  };
  const startDM = () => {
    setState(st => {
      let dm = st.dms.find(d => d.participants.includes(me.id) && d.participants.includes(user.id));
      if (!dm) {
        dm = { id: 'dm-' + Math.random().toString(36).slice(2, 10), participants: [me.id, user.id], messages: [] };
        st.dms.push(dm);
      }
    });
    onClose();
    window.dispatchEvent(new CustomEvent('open-dm', { detail: { otherId: user.id } }));
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 anim-fade" onClick={onClose}>
      <div className="bg-bg-800 rounded-2xl w-full max-w-md overflow-hidden anim-pop" onClick={e => e.stopPropagation()}>
        <div className="h-28 gradient-purple relative" style={user.banner ? { backgroundImage: `url(${user.banner})`, backgroundSize: 'cover' } : {}}>
          <button onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center">×</button>
        </div>
        <div className="px-5 -mt-12">
          <Avatar user={user} size={88} showStatus />
        </div>
        <div className="px-5 pb-5 mt-2">
          <div className="text-2xl"><UserName user={user} /></div>
          <div className="text-sm text-purple-200/60">{user.email}</div>
          <div className="my-3 border-t border-purple-500/10" />
          <div className="text-xs font-bold text-purple-200/70 mb-1">ABOUT ME</div>
          <div className="text-sm whitespace-pre-wrap text-purple-100/90">{user.bio || 'No bio yet'}</div>
          <div className="text-xs font-bold text-purple-200/70 mt-3 mb-1">MEMBER SINCE</div>
          <div className="text-sm">{new Date(user.createdAt).toLocaleDateString()}</div>

          <div className="flex gap-2 mt-4 flex-wrap">
            {!isMe && !me.friends.includes(user.id) && !me.pendingSent.includes(user.id) && (
              <button onClick={sendFR} className="btn-primary px-4 py-2 rounded-lg text-sm font-semibold">Add Friend</button>
            )}
            {!isMe && (
              <button onClick={startDM} className="px-4 py-2 rounded-lg text-sm font-semibold bg-bg-700 hover:bg-bg-600">Send Message</button>
            )}
            {canEdit && (
              <button onClick={() => setEditing(true)} className="px-4 py-2 rounded-lg text-sm font-semibold bg-bg-700 hover:bg-bg-600">Edit Profile</button>
            )}
          </div>
        </div>
      </div>
      {editing && <ProfileEditor user={user} onClose={() => setEditing(false)} />}
    </div>
  );
}

export function ProfileEditor({ user, onClose }: { user: User; onClose: () => void }) {
  const [u, setU] = useState({ ...user });
  const decorations = useStore(s => s.decorations);
  const me = useStore(s => s.users.find(x => x.id === s.currentUserId)!);
  const ownedAvatarDecos = decorations.filter(d => d.type === 'avatar' && (u.inventory.includes(d.id) || me.isAdmin));
  const ownedNameplates = decorations.filter(d => d.type === 'nameplate' && (u.inventory.includes(d.id) || me.isAdmin));

  const upload = async (key: 'avatar' | 'banner', e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const data = await fileToDataURL(f);
    setU(prev => ({ ...prev, [key]: data }));
  };

  const save = () => {
    setState(st => {
      const target = st.users.find(x => x.id === u.id);
      if (target) Object.assign(target, u);
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4 anim-fade" onClick={onClose}>
      <div className="bg-bg-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto anim-pop" onClick={e => e.stopPropagation()}>
        <div className="p-5 border-b border-purple-500/10 flex justify-between items-center sticky top-0 bg-bg-800 z-10">
          <h2 className="text-xl font-bold">Edit Profile</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-bg-700 hover:bg-bg-600">×</button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-purple-200/70">USERNAME</label>
              <input value={u.username} onChange={e => setU({ ...u, username: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-bold text-purple-200/70">EMAIL</label>
              <input value={u.email} onChange={e => setU({ ...u, email: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-purple-200/70">BIO</label>
            <textarea value={u.bio} onChange={e => setU({ ...u, bio: e.target.value })} rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-purple-200/70">AVATAR</label>
              <input type="file" accept="image/*" onChange={e => upload('avatar', e)} />
              {u.avatar && <img src={u.avatar} className="w-16 h-16 rounded-full mt-2 object-cover" />}
            </div>
            <div>
              <label className="text-xs font-bold text-purple-200/70">BANNER</label>
              <input type="file" accept="image/*" onChange={e => upload('banner', e)} />
              {u.banner && <img src={u.banner} className="w-full h-12 rounded mt-2 object-cover" />}
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-purple-200/70">STATUS</label>
            <select value={u.status} onChange={e => setU({ ...u, status: e.target.value as any })}>
              <option value="online">🟢 Online</option>
              <option value="idle">🟡 Idle</option>
              <option value="dnd">🔴 Do Not Disturb</option>
              <option value="offline">⚫ Invisible</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold text-purple-200/70">AVATAR DECORATION</label>
            <div className="flex gap-2 flex-wrap mt-1">
              <button onClick={() => setU({ ...u, decoration: '' })} className={`px-3 py-2 rounded ${!u.decoration ? 'bg-purple-600' : 'bg-bg-700'}`}>None</button>
              {ownedAvatarDecos.map(d => (
                <button key={d.id} onClick={() => setU({ ...u, decoration: d.id })} className={`px-3 py-2 rounded ${u.decoration === d.id ? 'bg-purple-600' : 'bg-bg-700'}`}>{d.name}</button>
              ))}
            </div>
            {ownedAvatarDecos.length === 0 && <div className="text-xs text-purple-200/40 mt-1">Ask an admin to grant decorations from the inventory</div>}
          </div>
          <div>
            <label className="text-xs font-bold text-purple-200/70">NAMEPLATE</label>
            <div className="flex gap-2 flex-wrap mt-1">
              <button onClick={() => setU({ ...u, nameplate: '' })} className={`px-3 py-2 rounded ${!u.nameplate ? 'bg-purple-600' : 'bg-bg-700'}`}>None</button>
              {ownedNameplates.map(d => (
                <button key={d.id} onClick={() => setU({ ...u, nameplate: d.id })} className={`px-3 py-2 rounded ${u.nameplate === d.id ? 'bg-purple-600' : 'bg-bg-700'}`}>{d.name}</button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 justify-end pt-3">
            <button onClick={onClose} className="px-4 py-2 rounded bg-bg-700">Cancel</button>
            <button onClick={save} className="btn-primary px-4 py-2 rounded font-semibold">Save</button>
          </div>
        </div>
      </div>
    </div>
  );
}
