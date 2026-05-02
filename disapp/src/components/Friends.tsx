import { useState } from 'react';
import { setState, useStore } from '../store';
import { Avatar } from './Avatar';

export function FriendsView({ onOpenDM }: { onOpenDM: (otherId: string) => void }) {
  const state = useStore(s => s);
  const me = state.users.find(u => u.id === state.currentUserId)!;
  const [tab, setTab] = useState<'all' | 'pending' | 'add'>('all');
  const [addQ, setAddQ] = useState('');
  const [msg, setMsg] = useState('');

  const friends = state.users.filter(u => me.friends.includes(u.id));
  const requests = state.users.filter(u => me.friendRequests.includes(u.id));

  const accept = (id: string) => {
    setState(st => {
      const m = st.users.find(u => u.id === me.id)!;
      const o = st.users.find(u => u.id === id)!;
      m.friendRequests = m.friendRequests.filter(x => x !== id);
      if (!m.friends.includes(id)) m.friends.push(id);
      o.pendingSent = o.pendingSent.filter(x => x !== me.id);
      if (!o.friends.includes(me.id)) o.friends.push(me.id);
    });
  };
  const decline = (id: string) => {
    setState(st => {
      const m = st.users.find(u => u.id === me.id)!;
      m.friendRequests = m.friendRequests.filter(x => x !== id);
    });
  };
  const sendRequest = () => {
    setMsg('');
    if (!addQ) return;
    const target = state.users.find(u => u.username.toLowerCase() === addQ.toLowerCase());
    if (!target) return setMsg('User not found');
    if (target.id === me.id) return setMsg('Cannot add yourself');
    if (me.friends.includes(target.id)) return setMsg('Already friends');
    if (me.pendingSent.includes(target.id)) return setMsg('Request already sent');
    setState(st => {
      const m = st.users.find(u => u.id === me.id)!;
      const t = st.users.find(u => u.id === target.id)!;
      m.pendingSent.push(t.id);
      if (!t.friendRequests.includes(m.id)) t.friendRequests.push(m.id);
    });
    setMsg('Friend request sent!');
    setAddQ('');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-bg-800">
      <div className="h-14 border-b border-purple-500/10 flex items-center px-4 gap-4 glass">
        <span className="text-xl">👥</span>
        <span className="font-bold">Friends</span>
        <div className="flex gap-1 ml-4">
          {(['all', 'pending', 'add'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1 rounded text-sm font-semibold ${tab === t ? 'bg-purple-600 text-white' : 'hover:bg-purple-500/20'}`}>
              {t === 'all' ? 'All' : t === 'pending' ? `Pending${requests.length ? ` (${requests.length})` : ''}` : 'Add Friend'}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'add' && (
          <div className="max-w-xl">
            <h3 className="text-lg font-bold mb-2">Add Friend</h3>
            <p className="text-sm text-purple-200/60 mb-3">You can add friends with their DISAPP username.</p>
            <div className="flex gap-2">
              <input value={addQ} onChange={e => setAddQ(e.target.value)} placeholder="Enter username" onKeyDown={e => e.key === 'Enter' && sendRequest()} />
              <button onClick={sendRequest} className="btn-primary px-4 rounded font-semibold whitespace-nowrap">Send</button>
            </div>
            {msg && <div className="mt-2 text-sm text-purple-300">{msg}</div>}
          </div>
        )}
        {tab === 'all' && (
          <div className="space-y-1">
            {friends.length === 0 && <div className="text-center text-purple-200/40 py-12">No friends yet. Add some!</div>}
            {friends.map(f => (
              <div key={f.id} className="flex items-center gap-3 p-3 rounded hover:bg-purple-500/10 cursor-pointer" onClick={() => onOpenDM(f.id)}>
                <Avatar user={f} size={40} showStatus />
                <div className="flex-1">
                  <div className="font-semibold">{f.username}</div>
                  <div className="text-xs text-purple-200/60">{f.status}</div>
                </div>
                <button className="px-3 py-1 bg-bg-700 hover:bg-purple-600 rounded text-sm">Message</button>
              </div>
            ))}
          </div>
        )}
        {tab === 'pending' && (
          <div className="space-y-1">
            {requests.length === 0 && <div className="text-center text-purple-200/40 py-12">No pending requests</div>}
            {requests.map(r => (
              <div key={r.id} className="flex items-center gap-3 p-3 rounded hover:bg-purple-500/10">
                <Avatar user={r} size={40} />
                <div className="flex-1">
                  <div className="font-semibold">{r.username}</div>
                  <div className="text-xs text-purple-200/60">Incoming friend request</div>
                </div>
                <button onClick={() => accept(r.id)} className="btn-primary px-3 py-1 rounded text-sm">Accept</button>
                <button onClick={() => decline(r.id)} className="px-3 py-1 bg-bg-700 hover:bg-red-600 rounded text-sm">Decline</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
