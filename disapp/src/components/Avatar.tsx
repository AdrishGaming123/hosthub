import type { User } from '../types';
import { useStore } from '../store';

export function Avatar({ user, size = 40, showStatus = false, onClick }: { user?: User | null; size?: number; showStatus?: boolean; onClick?: () => void }) {
  const decorations = useStore(s => s.decorations);
  if (!user) {
    return <div style={{ width: size, height: size }} className="rounded-full bg-bg-700" />;
  }
  const deco = decorations.find(d => d.id === user.decoration && d.type === 'avatar');
  const initials = user.username.slice(0, 2).toUpperCase();
  const ringSize = size + 6;
  return (
    <div className="relative inline-block" style={{ width: ringSize, height: ringSize }} onClick={onClick}>
      {deco && (
        <div
          className={`absolute inset-0 rounded-full ${deco.className || ''}`}
          style={deco.imageData ? { backgroundImage: `url(${deco.imageData})`, backgroundSize: 'cover' } : {}}
        />
      )}
      <div
        className="absolute rounded-full overflow-hidden flex items-center justify-center text-white font-bold gradient-purple"
        style={{ width: size, height: size, left: 3, top: 3, fontSize: size * 0.4, cursor: onClick ? 'pointer' : undefined }}
      >
        {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" alt="" /> : initials}
      </div>
      {showStatus && (
        <div
          className="absolute rounded-full border-2 border-bg-800"
          style={{
            width: size * 0.3,
            height: size * 0.3,
            right: 0,
            bottom: 0,
            background: user.status === 'online' ? '#10b981' : user.status === 'idle' ? '#f59e0b' : user.status === 'dnd' ? '#ef4444' : '#6b7280',
          }}
        />
      )}
    </div>
  );
}

export function UserName({ user, className = '' }: { user: User; className?: string }) {
  const decorations = useStore(s => s.decorations);
  const np = decorations.find(d => d.id === user.nameplate && d.type === 'nameplate');
  let cls = 'font-semibold ' + className;
  if (np?.id === 'rainbowname') cls += ' text-rainbow';
  else if (np?.id === 'admin') cls += ' text-yellow-300';
  return <span className={cls}>{user.username}{user.isAdmin && ' 👑'}</span>;
}
