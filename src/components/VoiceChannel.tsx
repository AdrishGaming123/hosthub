import { useState } from 'react';
import { setState, useStore } from '../store';
import { Avatar } from './Avatar';

export function VoiceChannelView({ channelId }: { channelId: string }) {
  const state = useStore(s => s);
  const me = state.users.find(u => u.id === state.currentUserId)!;
  const inVoice = state.voiceChannelUsers[channelId] || [];
  const myVoice = inVoice.find(v => v.userId === me.id);
  const [sharing, setSharing] = useState(false);

  const join = () => {
    setState(st => {
      // leave other channels
      Object.keys(st.voiceChannelUsers).forEach(k => {
        st.voiceChannelUsers[k] = st.voiceChannelUsers[k].filter(v => v.userId !== me.id);
      });
      if (!st.voiceChannelUsers[channelId]) st.voiceChannelUsers[channelId] = [];
      st.voiceChannelUsers[channelId].push({ userId: me.id, muted: false, sharing: false });
    });
  };
  const leave = () => {
    setState(st => {
      st.voiceChannelUsers[channelId] = (st.voiceChannelUsers[channelId] || []).filter(v => v.userId !== me.id);
    });
    setSharing(false);
  };
  const toggleMute = () => {
    setState(st => {
      const v = (st.voiceChannelUsers[channelId] || []).find(x => x.userId === me.id);
      if (v) v.muted = !v.muted;
    });
  };
  const toggleShare = async () => {
    if (sharing) { setSharing(false); return; }
    try {
      await navigator.mediaDevices.getDisplayMedia({ video: true });
      setSharing(true);
      setState(st => {
        const v = (st.voiceChannelUsers[channelId] || []).find(x => x.userId === me.id);
        if (v) v.sharing = true;
      });
    } catch {
      alert('Screen share not available');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-bg-800">
      <div className="h-14 border-b border-purple-500/10 flex items-center px-4 gap-2 glass">
        <span className="text-purple-400 text-xl">🔊</span>
        <span className="font-bold text-white">Voice Channel</span>
      </div>
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {inVoice.map(v => {
            const u = state.users.find(x => x.id === v.userId);
            if (!u) return null;
            return (
              <div key={v.userId} className="glass rounded-xl p-6 flex flex-col items-center anim-pop">
                <div className={!v.muted ? 'pulse-ring rounded-full' : ''}>
                  <Avatar user={u} size={80} />
                </div>
                <div className="mt-3 font-semibold">{u.username}</div>
                <div className="flex gap-2 mt-2 text-xl">
                  {v.muted && <span title="Muted">🔇</span>}
                  {v.sharing && <span title="Sharing">🖥️</span>}
                </div>
              </div>
            );
          })}
          {inVoice.length === 0 && (
            <div className="col-span-full text-center py-20 text-purple-200/40">
              <div className="text-6xl mb-3">🎙️</div>
              <div>No one's here yet</div>
            </div>
          )}
        </div>
      </div>
      <div className="p-4 glass flex justify-center gap-3 border-t border-purple-500/10">
        {!myVoice ? (
          <button onClick={join} className="btn-primary px-8 py-3 rounded-full font-bold">🎙️ Join Voice</button>
        ) : (
          <>
            <button onClick={toggleMute} className={`px-6 py-3 rounded-full font-semibold ${myVoice.muted ? 'bg-red-600' : 'bg-bg-700'}`}>
              {myVoice.muted ? '🔇 Unmute' : '🎙️ Mute'}
            </button>
            <button onClick={toggleShare} className={`px-6 py-3 rounded-full font-semibold ${sharing ? 'bg-green-600' : 'bg-bg-700'}`}>
              🖥️ {sharing ? 'Stop Share' : 'Share Screen'}
            </button>
            <button onClick={leave} className="px-6 py-3 rounded-full font-semibold bg-red-600">📞 Leave</button>
          </>
        )}
      </div>
    </div>
  );
}
