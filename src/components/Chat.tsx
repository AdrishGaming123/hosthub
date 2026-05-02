import { useEffect, useRef, useState } from 'react';
import { fileToDataURL, setState, uid, useStore } from '../store';
import type { ReactNode as RN } from 'react';
type ReactNode = RN;
import type { Message, Server, Bot } from '../types';
import { Avatar, UserName } from './Avatar';

const EMOJIS = ['😀','😂','🥹','😍','🤩','😎','🥳','😭','😡','👍','👎','❤️','🔥','💯','🎉','✨','🚀','💜','👀','🙏','💀','🤔','😴','🤯'];

export function ChatView({ channelId, dmId }: { channelId?: string; dmId?: string }) {
  const state = useStore(s => s);
  const me = state.users.find(u => u.id === state.currentUserId);
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showCmds, setShowCmds] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pendingFiles, setPendingFiles] = useState<{ name: string; type: string; data: string }[]>([]);

  let messages: Message[] = [];
  let server: Server | undefined;
  let channelName = '';
  let bots: Bot[] = [];

  if (channelId) {
    server = state.servers.find(s => s.channels.some(c => c.id === channelId));
    const ch = server?.channels.find(c => c.id === channelId);
    channelName = ch?.name || '';
    messages = state.messages.filter(m => m.channelId === channelId);
    bots = server?.bots || [];
  } else if (dmId) {
    const dm = state.dms.find(d => d.id === dmId);
    messages = dm?.messages || [];
    const otherId = dm?.participants.find(p => p !== me?.id);
    const other = state.users.find(u => u.id === otherId);
    channelName = other?.username || 'DM';
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, channelId, dmId]);

  const send = async () => {
    if (!me || (!text.trim() && pendingFiles.length === 0)) return;
    if (text.startsWith('/') && server) {
      const cmdName = text.slice(1).split(' ')[0].toLowerCase();
      const bot = bots.find(b => b.commands.some(c => c.name === cmdName));
      if (bot) {
        const cmd = bot.commands.find(c => c.name === cmdName)!;
        let response = cmd.response;
        if (cmd.name === 'roll') response = `🎲 You rolled a ${Math.ceil(Math.random() * 6)}!`;
        if (cmd.name === 'time') response = `🕐 ${new Date().toLocaleTimeString()}`;
        const myMsg: Message = { id: uid('m'), authorId: me.id, content: text, timestamp: Date.now(), channelId: channelId! };
        const botMsg: Message = { id: uid('m'), authorId: bot.id, content: response, timestamp: Date.now() + 1, channelId: channelId!, isBot: true };
        setState(st => { st.messages.push(myMsg, botMsg); });
        setText('');
        return;
      }
    }
    const mentions: string[] = [];
    if (text.includes('@everyone')) mentions.push('everyone');

    const newMsg: Message = {
      id: uid('m'),
      authorId: me.id,
      content: text,
      timestamp: Date.now(),
      channelId: channelId || `dm-${dmId}`,
      attachments: pendingFiles.length ? pendingFiles : undefined,
      mentions,
    };

    if (channelId) {
      setState(st => { st.messages.push(newMsg); });
      // bot triggers
      setTimeout(() => {
        const lower = text.toLowerCase();
        for (const bot of bots) {
          for (const trig of bot.triggers) {
            if (lower.includes(trig.keyword.toLowerCase())) {
              const botMsg: Message = { id: uid('m'), authorId: bot.id, content: trig.response, timestamp: Date.now(), channelId: channelId!, isBot: true };
              setState(st => { st.messages.push(botMsg); });
              return;
            }
          }
        }
      }, 500);
    } else if (dmId) {
      setState(st => {
        const dm = st.dms.find(d => d.id === dmId);
        if (dm) dm.messages.push(newMsg);
      });
    }
    setText('');
    setPendingFiles([]);
    setShowEmoji(false);
    setShowCmds(false);
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const datas = await Promise.all(files.map(async f => ({ name: f.name, type: f.type, data: await fileToDataURL(f) })));
    setPendingFiles(p => [...p, ...datas]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const deleteMsg = (id: string) => {
    if (channelId) setState(st => { st.messages = st.messages.filter(m => m.id !== id); });
    else if (dmId) setState(st => { const dm = st.dms.find(d => d.id === dmId); if (dm) dm.messages = dm.messages.filter(m => m.id !== id); });
  };

  const saveEdit = (id: string) => {
    if (channelId) setState(st => { const m = st.messages.find(x => x.id === id); if (m) { m.content = editText; m.edited = true; } });
    else if (dmId) setState(st => { const dm = st.dms.find(d => d.id === dmId); const m = dm?.messages.find(x => x.id === id); if (m) { m.content = editText; m.edited = true; } });
    setEditing(null);
  };

  const onTextChange = (v: string) => {
    setText(v);
    setShowCmds(v.startsWith('/') && bots.length > 0);
  };

  if (!me) return null;

  return (
    <div className="flex-1 flex flex-col h-full bg-bg-800 min-w-0">
      <div className="h-14 border-b border-purple-500/10 flex items-center px-4 gap-2 glass">
        <span className="text-purple-400 text-xl">{dmId ? '@' : '#'}</span>
        <span className="font-bold text-white truncate">{channelName}</span>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-1">
        {messages.length === 0 && (
          <div className="text-center text-purple-200/40 py-20">
            <div className="text-6xl mb-2">{dmId ? '💬' : '#'}</div>
            <div>This is the start of your conversation</div>
          </div>
        )}
        {messages.map((m, i) => {
          const author = state.users.find(u => u.id === m.authorId);
          const bot = !author ? bots.find(b => b.id === m.authorId) : null;
          const prev = messages[i - 1];
          const grouped = prev && prev.authorId === m.authorId && (m.timestamp - prev.timestamp) < 300000;
          const canModify = m.authorId === me.id || me.isAdmin;
          const isMine = m.authorId === me.id;
          const mentioned = m.mentions?.includes('everyone');

          return (
            <div key={m.id} className={`group message-hover px-3 py-1 rounded anim-fade ${mentioned ? 'bg-yellow-500/10 border-l-2 border-yellow-500' : ''}`}>
              <div className="flex gap-3">
                {grouped ? (
                  <div className="w-12 text-[10px] text-purple-200/30 text-right pt-1 opacity-0 group-hover:opacity-100">
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                ) : (
                  <div className="w-12 flex justify-center">
                    {author ? <Avatar user={author} size={40} /> : (
                      <div className="w-10 h-10 rounded-full gradient-purple flex items-center justify-center text-lg">🤖</div>
                    )}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  {!grouped && (
                    <div className="flex items-baseline gap-2 flex-wrap">
                      {author ? <UserName user={author} /> : (
                        <span className="font-semibold text-purple-300">{bot?.name || 'Bot'} <span className="text-[10px] bg-purple-600 px-1 rounded text-white">BOT</span></span>
                      )}
                      <span className="text-xs text-purple-200/40">{new Date(m.timestamp).toLocaleString()}</span>
                    </div>
                  )}
                  {editing === m.id ? (
                    <div className="flex gap-2 mt-1">
                      <input value={editText} onChange={e => setEditText(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveEdit(m.id)} autoFocus />
                      <button onClick={() => saveEdit(m.id)} className="btn-primary px-3 rounded text-sm">Save</button>
                      <button onClick={() => setEditing(null)} className="px-3 rounded text-sm bg-bg-700">X</button>
                    </div>
                  ) : (
                    <div className="text-purple-50/95 break-words whitespace-pre-wrap">
                      {renderContent(m.content)}
                      {m.edited && <span className="text-[10px] text-purple-200/40 ml-1">(edited)</span>}
                    </div>
                  )}
                  {m.attachments?.map((a, idx) => <AttachmentView key={idx} a={a} />)}
                </div>
                <div className="opacity-0 group-hover:opacity-100 flex items-start gap-1">
                  {isMine && editing !== m.id && (
                    <button onClick={() => { setEditing(m.id); setEditText(m.content); }} className="p-1 hover:bg-purple-500/20 rounded text-xs">✏️</button>
                  )}
                  {canModify && (
                    <button onClick={() => deleteMsg(m.id)} className="p-1 hover:bg-red-500/20 rounded text-xs">🗑️</button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {pendingFiles.length > 0 && (
        <div className="px-4 py-2 border-t border-purple-500/10 flex gap-2 flex-wrap bg-bg-700/50">
          {pendingFiles.map((f, i) => (
            <div key={i} className="relative bg-bg-700 rounded p-2 flex items-center gap-2 max-w-[200px]">
              {f.type.startsWith('image/') ? <img src={f.data} className="w-12 h-12 object-cover rounded" /> : <div className="text-2xl">📎</div>}
              <span className="text-xs truncate">{f.name}</span>
              <button onClick={() => setPendingFiles(p => p.filter((_, x) => x !== i))} className="text-red-400 px-1">×</button>
            </div>
          ))}
        </div>
      )}

      <div className="p-3 relative">
        {showCmds && (
          <div className="absolute bottom-full left-3 right-3 mb-2 glass rounded-lg p-2 max-h-64 overflow-y-auto anim-slide-up">
            <div className="text-xs text-purple-200/60 px-2 py-1 font-bold">COMMANDS</div>
            {bots.flatMap(b => b.commands.map(c => (
              <div key={b.id + c.name} onClick={() => setText('/' + c.name)} className="px-2 py-2 hover:bg-purple-500/20 rounded cursor-pointer flex justify-between items-center">
                <div>
                  <span className="font-mono text-purple-300">/{c.name}</span>
                  <span className="text-purple-200/60 text-sm ml-2">{c.description}</span>
                </div>
                <span className="text-xs text-purple-200/40">{b.name}</span>
              </div>
            )))}
          </div>
        )}
        {showEmoji && (
          <div className="absolute bottom-full right-3 mb-2 glass rounded-lg p-3 anim-slide-up">
            <div className="grid grid-cols-8 gap-1 max-w-[280px]">
              {EMOJIS.map(e => <button key={e} onClick={() => { setText(t => t + e); setShowEmoji(false); }} className="text-2xl hover:bg-purple-500/20 rounded p-1">{e}</button>)}
              {server?.emojis.map(em => (
                <button key={em.id} onClick={() => { setText(t => t + `:${em.name}:`); setShowEmoji(false); }} className="hover:bg-purple-500/20 rounded p-1">
                  <img src={em.data} className="w-7 h-7" />
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-end gap-2 bg-bg-700 rounded-2xl p-2">
          <button onClick={() => fileRef.current?.click()} className="w-10 h-10 rounded-full hover:bg-purple-500/20 flex items-center justify-center text-xl">➕</button>
          <input ref={fileRef} type="file" multiple onChange={onFile} className="hidden" />
          <textarea
            value={text}
            onChange={e => onTextChange(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={`Message ${dmId ? '@' : '#'}${channelName}`}
            rows={1}
            style={{ minHeight: 40, maxHeight: 120, background: 'transparent', border: 'none', padding: '8px' }}
            className="flex-1 resize-none"
          />
          <button onClick={() => setShowEmoji(v => !v)} className="w-10 h-10 rounded-full hover:bg-purple-500/20 flex items-center justify-center text-xl">😀</button>
          <button onClick={send} className="btn-primary w-10 h-10 rounded-full flex items-center justify-center">➤</button>
        </div>
      </div>
    </div>
  );
}

function AttachmentView({ a }: { a: { name: string; type: string; data: string } }) {
  if (a.type.startsWith('image/')) {
    return <img src={a.data} alt={a.name} className="max-w-sm max-h-80 rounded mt-2 cursor-pointer hover:opacity-90" onClick={() => window.open(a.data, '_blank')} />;
  }
  if (a.type.startsWith('video/')) {
    return <video src={a.data} controls className="max-w-sm max-h-80 rounded mt-2" />;
  }
  if (a.type.startsWith('audio/')) {
    return <audio src={a.data} controls className="mt-2" />;
  }
  return (
    <a href={a.data} download={a.name} className="inline-flex items-center gap-2 mt-2 bg-bg-700 hover:bg-bg-600 px-3 py-2 rounded">
      <span>📄</span> <span className="text-purple-300">{a.name}</span>
    </a>
  );
}

function renderContent(text: string) {
  // bold **text** and mentions
  const parts: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|@everyone|https?:\/\/\S+)/g;
  let last = 0;
  let m;
  let key = 0;
  while ((m = regex.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok === '@everyone') parts.push(<span key={key++} className="bg-yellow-500/30 text-yellow-200 px-1 rounded font-semibold">@everyone</span>);
    else if (tok.startsWith('**')) parts.push(<strong key={key++}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('http')) parts.push(<a key={key++} href={tok} target="_blank" className="text-purple-300 underline">{tok}</a>);
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
