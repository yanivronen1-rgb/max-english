import { useState } from 'react';
import StarBackground from './components/StarBackground.jsx';
import ChatInterface from './components/ChatInterface.jsx';
import ParentDashboard from './components/ParentDashboard.jsx';
import { AppProvider } from './contexts/AppContext.jsx';

export default function App() {
  const [showParent, setShowParent] = useState(false);

  return (
    <AppProvider>
      <div className="relative w-full h-full overflow-hidden bg-[#050510] font-nunito">
        <StarBackground />
        <ChatInterface onOpenParent={() => setShowParent(true)} />
        {showParent && <ParentDashboard onClose={() => setShowParent(false)} />}
      </div>
    </AppProvider>
  );
}
