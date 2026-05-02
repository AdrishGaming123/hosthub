import { useEffect, useState } from 'react';
import { setState, useStore } from '../store';
import { Avatar } from './Avatar';
import { ChatView } from './Chat';
import { VoiceChannelView } from './VoiceChannel';
import { FriendsView } from './Friends';
import { ProfileModal, ProfileEditor } from './Profile';
import { AdminPanel } from './AdminPanel';
import { CreateServerModal, ServerSettingsModal, JoinServerModal } from './ServerModals';

type View =
  | { kind: 'home'; sub: 'friends' | 'dm'; dmId?: string }
  | { kind: 'server'; serverId: string; channelId?: string };

export function MainLayout() {
  const state = useStore(s => s);
  const me = state.users.find(u => u.id === state.currentUserId)!;
  const [view, setView] = useState<View>({ kind: 'home', sub: 'friends' });
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showServerSettings, setShowServerSettings] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'channels' | 'chat' | 'members'>('chat');

  // listen to "open-dm" event from profile modal
  useEffect(() => {
    const handler = (e: any) => {
      const otherId = e.detail.otherId;
      const dm = state.dms.find(d => d.participants.includes(me.id) && d.participants.includes(otherId));
      if (dm) {
        setView({ kind: 'home', sub: 'dm', dmId: dm.id });
        setMobilePanel('chat');
      }
    };
    window.addEventListener('open-dm', handler);
    return () => window.removeEventListener('open-dm', handler);
  }, [state.dms, me.id]);

  const myServers = state.servers.filter(s => s.members.includes(me.id));
  const myDMs = state.dms.filter(d => d.participants.includes(me.id));

  const logout = () => setState(st => { st.currentUserId = null; });

  // Determine current channel/server
  let currentServer = view.kind === 'server' ? state.servers.find(s => s.id === view.serverId) : null;
  let currentChannel = currentServer && view.kind === 'server' ? currentServer.channels.find(c => c.id === view.channelId) : null;
  if (currentServer && !currentChannel) {
    currentChannel = currentServer.channels.find(c => c.type === 'text') || currentServer.channels[0];
  }

  return (
    <div className="h-full w-full flex bg-bg-900 overflow-hidden">
      {/* SERVER LIST - always visible on mobile too */}
      <div className="w-[72px] bg-bg-900 border-r border-purple-500/10 flex flex-col items-center py-3 gap-2 overflow-y-auto no-scrollbar shrink-0">
        <button
          onClick={() => { setView({ kind: 'home', sub: 'friends' }); setMobilePanel('chat'); }}
          className={`w-12 h-12 rounded-full gradient-purple flex items-center justify-center text-2xl transition-all hover:rounded-2xl ${view.kind === 'home' ? 'rounded-2xl ring-2 ring-purple-400' : ''}`}
        >
          💜
        </button>
        <div className="w-8 h-0.5 bg-purple-500/20 rounded" />
        {myServers.map(s => (
          <button
            key={s.id}
            onClick={() => { setView({ kind: 'server', serverId: s.id }); setMobilePanel('channels'); }}
            className={`w-12 h-12 rounded-full overflow-hidden flex items-center justify-center font-bold gradient-purple transition-all hover:rounded-2xl relative group ${view.kind === 'server' && view.serverId === s.id ? 'rounded-2xl' : ''}`}
            title={s.name}
          >
            {s.icon ? <img src={s.icon} className="w-full h-full object-cover" /> : s.name.slice(0, 2).toUpperCase()}
            {view.kind === 'server' && view.serverId === s.id && (
              <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-1 h-8 bg-white rounded-r" />
            )}
          </button>
        ))}
        <button onClick={() => setShowCreate(true)} className="w-12 h-12 rounded-full bg-bg-700 hover:bg-green-600 hover:rounded-2xl transition-all flex items-center justify-center text-2xl text-green-400 hover:text-white" title="Create Server">+</button>
        <button onClick={() => setShowJoin(true)} className="w-12 h-12 rounded-full bg-bg-700 hover:bg-blue-600 hover:rounded-2xl transition-all flex items-center justify-center text-xl" title="Join Server">🔗</button>
        {me.isAdmin && (
          <button onClick={() => setShowAdmin(true)} className="w-12 h-12 rounded-full bg-bg-700 hover:bg-yellow-600 hover:rounded-2xl transition-all flex items-center justify-center text-xl mt-auto" title="Admin Panel">👑</button>
        )}
      </div>

      {/* SIDEBAR (channels or DM list) - hidden on mobile when in chat view */}
      <div className={`w-60 bg-bg-800 flex-col shrink-0 ${mobilePanel === 'channels' ? 'flex' : 'hidden'} md:flex`}>
        {view.kind === 'home' ? (
          <>
            <div className="h-14 px-3 flex items-center border-b border-purple-500/10 glass">
              <input placeholder="Find a conversation" className="!py-1.5 text-sm" />
            </div>
            <div className="p-2 flex-1 overflow-y-auto">
              <button onClick={() => { setView({ kind: 'home', sub: 'friends' }); setMobilePanel('chat'); }} className={`w-full text-left px-3 py-2 rounded flex items-center gap-2 ${view.sub === 'friends' ? 'bg-purple-500/20 text-white' : 'text-purple-200/70 hover:bg-purple-500/10'}`}>
                <span>👥</span> <span className="font-semibold">Friends</span>
                {me.friendRequests.length > 0 && <span className="ml-auto bg-red-500 text-white text-xs px-1.5 rounded-full">{me.friendRequests.length}</span>}
              </button>
              <div className="text-xs font-bold text-purple-200/60 mt-4 px-3 mb-1">DIRECT MESSAGES</div>
              {myDMs.map(d => {
                const otherId = d.participants.find(p => p !== me.id)!;
                const other = state.users.find(u => u.id === otherId);
                if (!other) return null;
                return (
                  <button key={d.id} onClick={() => { setView({ kind: 'home', sub: 'dm', dmId: d.id }); setMobilePanel('chat'); }} className={`w-full px-2 py-1.5 rounded flex items-center gap-2 ${view.dmId === d.id ? 'bg-purple-500/20' : 'hover:bg-purple-500/10'}`}>
                    <Avatar user={other} size={32} showStatus />
                    <span className="font-semibold truncate">{other.username}</span>
                  </button>
                );
              })}
              {myDMs.length === 0 && <div className="text-xs text-purple-200/40 px-3 py-2">No DMs yet</div>}
            </div>
          </>
        ) : currentServer && (
          <>
            <div className="h-14 px-3 flex items-center border-b border-purple-500/10 glass">
              <span className="font-bold flex-1 truncate">{currentServer.name}</span>
              {(currentServer.ownerId === me.id || me.isAdmin) && (
                <button onClick={() => setShowServerSettings(currentServer!.id)} className="text-purple-300 hover:text-white">⚙️</button>
              )}
            </div>
            {currentServer.banner && <img src={currentServer.banner} className="w-full h-16 object-cover" />}
            <div className="p-2 flex-1 overflow-y-auto">
              <div className="text-xs font-bold text-purple-200/60 px-2 mt-2 mb-1">TEXT CHANNELS</div>
              {currentServer.channels.filter(c => c.type === 'text').map(c => (
                <button key={c.id} onClick={() => { setView({ kind: 'server', serverId: currentServer!.id, channelId: c.id }); setMobilePanel('chat'); }} className={`w-full text-left px-2 py-1 rounded flex items-center gap-2 ${currentChannel?.id === c.id ? 'bg-purple-500/20 text-white' : 'text-purple-200/70 hover:bg-purple-500/10'}`}>
                  <span>#</span><span className="truncate">{c.name}</span>
                </button>
              ))}
              <div className="text-xs font-bold text-purple-200/60 px-2 mt-3 mb-1">VOICE CHANNELS</div>
              {currentServer.channels.filter(c => c.type === 'voice').map(c => {
                const inVoice = state.voiceChannelUsers[c.id] || [];
                return (
                  <div key={c.id}>
                    <button onClick={() => { setView({ kind: 'server', serverId: currentServer!.id, channelId: c.id }); setMobilePanel('chat'); }} className={`w-full text-left px-2 py-1 rounded flex items-center gap-2 ${currentChannel?.id === c.id ? 'bg-purple-500/20 text-white' : 'text-purple-200/70 hover:bg-purple-500/10'}`}>
                      <span>🔊</span><span className="truncate">{c.name}</span>
                    </button>
                    {inVoice.map(v => {
                      const u = state.users.find(x => x.id === v.userId);
                      return u ? <div key={v.userId} className="ml-8 py-0.5 text-xs flex items-center gap-1"><Avatar user={u} size={20} /> {u.username}</div> : null;
                    })}
                  </div>
                );
              })}
            </div>
          </>
        )}
        {/* User mini-card */}
        <div className="h-14 bg-bg-900 px-2 flex items-center gap-2 border-t border-purple-500/10">
          <button onClick={() => setShowSwitcher(s => !s)} className="flex items-center gap-2 flex-1 hover:bg-purple-500/10 rounded p-1 min-w-0">
            <Avatar user={me} size={32} showStatus />
            <div className="text-left flex-1 min-w-0">
              <div className="text-sm font-semibold truncate">{me.username}</div>
              <div className="text-xs text-purple-200/60 truncate">{me.status}</div>
            </div>
          </button>
          <button onClick={() => setShowSettings(true)} className="w-8 h-8 hover:bg-purple-500/20 rounded flex items-center justify-center" title="Settings">⚙️</button>
          <button onClick={logout} className="w-8 h-8 hover:bg-red-500/20 rounded flex items-center justify-center" title="Logout">🚪</button>
        </div>
        {showSwitcher && <AccountSwitcher onClose={() => setShowSwitcher(false)} />}
      </div>

      {/* MAIN CONTENT */}
      <div className={`flex-1 flex flex-col min-w-0 ${mobilePanel === 'chat' ? 'flex' : 'hidden'} md:flex`}>
        {/* Mobile top bar */}
        <div className="md:hidden h-12 flex items-center px-2 border-b border-purple-500/10 bg-bg-800 gap-2">
          <button onClick={() => setMobilePanel('channels')} className="px-2 py-1 hover:bg-purple-500/20 rounded">☰</button>
          <span className="flex-1 font-semibold truncate">
            {view.kind === 'home' && view.sub === 'friends' && '👥 Friends'}
            {view.kind === 'home' && view.sub === 'dm' && '💬 Direct Message'}
            {view.kind === 'server' && currentServer?.name}
          </span>
          {view.kind === 'server' && <button onClick={() => setMobilePanel('members')} className="px-2 py-1 hover:bg-purple-500/20 rounded">👥</button>}
        </div>
        {view.kind === 'home' && view.sub === 'friends' && <FriendsView onOpenDM={(otherId) => {
          // open or create DM
          let dm = state.dms.find(d => d.participants.includes(me.id) && d.participants.includes(otherId));
          if (!dm) {
            const newDmId = 'dm-' + Math.random().toString(36).slice(2, 10);
            setState(st => { st.dms.push({ id: newDmId, participants: [me.id, otherId], messages: [] }); });
            setView({ kind: 'home', sub: 'dm', dmId: newDmId });
          } else {
            setView({ kind: 'home', sub: 'dm', dmId: dm.id });
          }
          setMobilePanel('chat');
        }} />}
        {view.kind === 'home' && view.sub === 'dm' && view.dmId && <ChatView dmId={view.dmId} />}
        {view.kind === 'server' && currentChannel && currentChannel.type === 'text' && <ChatView channelId={currentChannel.id} />}
        {view.kind === 'server' && currentChannel && currentChannel.type === 'voice' && <VoiceChannelView channelId={currentChannel.id} />}
      </div>

      {/* MEMBERS PANEL (server only, desktop) */}
      {view.kind === 'server' && currentServer && (
        <div className={`w-60 bg-bg-800 border-l border-purple-500/10 ${mobilePanel === 'members' ? 'flex' : 'hidden'} md:flex flex-col shrink-0`}>
          <div className="md:hidden h-12 flex items-center px-2 border-b border-purple-500/10">
            <button onClick={() => setMobilePanel('chat')} className="px-2">←</button>
            <span className="flex-1 font-semibold">Members</span>
          </div>
          <div className="p-3 overflow-y-auto">
            <div className="text-xs font-bold text-purple-200/60 mb-2">MEMBERS — {currentServer.members.length}</div>
            {currentServer.members.map(mid => {
              const u = state.users.find(x => x.id === mid);
              if (!u) return null;
              return (
                <button key={mid} onClick={() => setProfileId(u.id)} className="w-full flex items-center gap-2 p-1.5 rounded hover:bg-purple-500/10">
                  <Avatar user={u} size={32} showStatus />
                  <div className="flex-1 text-left min-w-0">
                    <div className="text-sm font-semibold truncate">{u.username}{u.id === currentServer!.ownerId && ' 👑'}</div>
                  </div>
                </button>
              );
            })}
            {currentServer.bots.map(b => (
              <div key={b.id} className="w-full flex items-center gap-2 p-1.5">
                <div className="w-8 h-8 rounded-full gradient-purple flex items-center justify-center">🤖</div>
                <div className="flex-1 text-sm">{b.name} <span className="text-[10px] bg-purple-600 px-1 rounded">BOT</span></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showCreate && <CreateServerModal onClose={() => setShowCreate(false)} onCreated={(id) => setView({ kind: 'server', serverId: id })} />}
      {showJoin && <JoinServerModal onClose={() => setShowJoin(false)} />}
      {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}
      {showSettings && <ProfileEditor user={me} onClose={() => setShowSettings(false)} />}
      {showServerSettings && <ServerSettingsModal serverId={showServerSettings} onClose={() => setShowServerSettings(null)} />}
      {profileId && <ProfileModal userId={profileId} onClose={() => setProfileId(null)} />}
    </div>
  );
}

function AccountSwitcher({ onClose }: { onClose: () => void }) {
  const state = useStore(s => s);
  const me = state.users.find(u => u.id === state.currentUserId)!;
  // saved accounts via localStorage list
  const [accounts, setAccounts] = useState<{ email: string; password: string }[]>(() => {
    try { return JSON.parse(localStorage.getItem('disapp_accounts') || '[]'); } catch { return []; }
  });
  // ensure current is saved
  useEffect(() => {
    if (!accounts.find(a => a.email === me.email)) {
      const next = [...accounts, { email: me.email, password: me.password }];
      localStorage.setItem('disapp_accounts', JSON.stringify(next));
      setAccounts(next);
    }
  }, []);
  const switchTo = (email: string, password: string) => {
    const u = state.users.find(x => x.email === email && x.password === password);
    if (u) { setState(st => { st.currentUserId = u.id; }); onClose(); }
  };
  const remove = (email: string) => {
    const next = accounts.filter(a => a.email !== email);
    localStorage.setItem('disapp_accounts', JSON.stringify(next));
    setAccounts(next);
  };
  const addNew = () => { setState(st => { st.currentUserId = null; }); };

  return (
    <div className="absolute bottom-16 left-2 right-2 bg-bg-700 rounded-lg shadow-xl p-2 anim-slide-up z-30 max-h-80 overflow-y-auto">
      <div className="text-xs text-purple-200/60 px-2 py-1 font-bold">SWITCH ACCOUNT</div>
      {accounts.map(a => {
        const u = state.users.find(x => x.email === a.email);
        return (
          <div key={a.email} className="flex items-center gap-2 p-1.5 hover:bg-purple-500/10 rounded">
            <button onClick={() => switchTo(a.email, a.password)} className="flex items-center gap-2 flex-1 min-w-0">
              {u ? <Avatar user={u} size={28} /> : <div className="w-7 h-7 rounded-full bg-bg-900" />}
              <div className="text-sm text-left min-w-0">
                <div className="font-semibold truncate">{u?.username || a.email}</div>
                <div className="text-xs text-purple-200/50 truncate">{a.email}</div>
              </div>
              {a.email === me.email && <span className="text-xs">✓</span>}
            </button>
            <button onClick={() => remove(a.email)} className="text-red-400 px-1">×</button>
          </div>
        );
      })}
      <button onClick={addNew} className="w-full mt-1 p-2 bg-purple-600/20 hover:bg-purple-600/40 rounded text-sm font-semibold">+ Add Account</button>
      <button onClick={onClose} className="w-full mt-1 p-1 text-xs text-purple-200/60 hover:text-white">Close</button>
    </div>
  );
}
