import { useState } from 'react';
import { getState, setState, uid, useStore } from '../store';

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const settings = useStore(s => s.settings);

  const submit = () => {
    setError('');
    const s = getState();
    if (mode === 'login') {
      const user = s.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
      if (!user) return setError('Invalid email or password');
      if (user.banned) return setError('This account has been banned');
      setState(st => { st.currentUserId = user.id; });
    } else {
      if (!username || !email || !password) return setError('All fields required');
      if (s.users.find(u => u.email.toLowerCase() === email.toLowerCase())) return setError('Email already used');
      if (s.users.find(u => u.username.toLowerCase() === username.toLowerCase())) return setError('Username taken');
      const newUser = {
        id: uid('usr'),
        username, email, password,
        avatar: '', banner: '', bio: 'New to DISAPP!',
        isAdmin: false, banned: false,
        decoration: '', nameplate: '', effect: '',
        inventory: [],
        createdAt: Date.now(),
        status: 'online' as const,
        friends: [], friendRequests: [], pendingSent: [],
      };
      setState(st => {
        st.users.push(newUser);
        st.currentUserId = newUser.id;
        // auto-join welcome server
        const welcome = st.servers.find(sv => sv.id === 'srv-welcome');
        if (welcome && !welcome.members.includes(newUser.id)) welcome.members.push(newUser.id);
      });
    }
  };

  return (
    <div className="h-full w-full flex items-center justify-center p-4" style={{ background: 'radial-gradient(ellipse at top, #2d1b69 0%, #0a0612 60%)' }}>
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute w-96 h-96 rounded-full bg-purple-600/20 blur-3xl anim-float" style={{ top: '10%', left: '10%' }} />
        <div className="absolute w-96 h-96 rounded-full bg-pink-600/20 blur-3xl anim-float" style={{ bottom: '10%', right: '10%', animationDelay: '1s' }} />
      </div>
      <div className="glass rounded-2xl p-8 w-full max-w-md relative anim-pop">
        <div className="text-center mb-6">
          <div className="text-5xl mb-2 anim-float">💜</div>
          <h1 className="text-3xl font-bold gradient-text">{settings.siteName}</h1>
          <p className="text-purple-200/60 text-sm mt-1">{mode === 'login' ? 'Welcome back!' : 'Create your account'}</p>
        </div>
        <div className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="text-xs text-purple-200/70 font-semibold">USERNAME</label>
              <input value={username} onChange={e => setUsername(e.target.value)} placeholder="cooluser123" />
            </div>
          )}
          <div>
            <label className="text-xs text-purple-200/70 font-semibold">EMAIL</label>
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" type="email" />
          </div>
          <div>
            <label className="text-xs text-purple-200/70 font-semibold">PASSWORD</label>
            <input value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" type="password" onKeyDown={e => e.key === 'Enter' && submit()} />
          </div>
          {error && <div className="text-red-400 text-sm bg-red-500/10 p-2 rounded">{error}</div>}
          <button onClick={submit} className="btn-primary w-full py-3 rounded-lg font-bold text-white mt-2">
            {mode === 'login' ? 'Log In' : 'Create Account'}
          </button>
          <button
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
            className="w-full text-sm text-purple-300 hover:text-purple-200 mt-2"
          >
            {mode === 'login' ? 'Need an account? Register' : 'Have an account? Log In'}
          </button>
        </div>
      </div>
    </div>
  );
}
