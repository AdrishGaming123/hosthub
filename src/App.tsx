import { useStore } from './store';
import { AuthScreen } from './components/Auth';
import { MainLayout } from './components/Layout';

export default function App() {
  const userId = useStore(s => s.currentUserId);
  return userId ? <MainLayout /> : <AuthScreen />;
}
