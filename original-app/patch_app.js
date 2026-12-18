const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const newApp = `
import React, { useState } from 'react';
import { Tab } from './types';
import { BottomNav } from './components/BottomNav';
import { Home } from './pages/Home';
import { Sermons } from './pages/Sermons';
import { Rosary } from './pages/Rosary';
import { Notices } from './pages/Notices';
import { Profile } from './pages/Profile';
import { Onboarding } from './pages/Onboarding';
import { useAppContext } from './context/AppContext';

export default function App() {
  const { state } = useAppContext();
  const [currentTab, setCurrentTab] = useState<Tab>('inicio');

  if (!state.profile.onboardingComplete) {
    return <Onboarding />;
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex justify-center w-full">
      <div className="w-full max-w-3xl relative shadow-2xl bg-white min-h-screen pb-[80px]">
        <div className="relative w-full h-full">
          <div className={\`absolute inset-0 transition-all duration-400 \${currentTab === 'inicio' ? 'opacity-100 z-10 pointer-events-auto filter-none translate-y-0' : 'opacity-0 z-0 pointer-events-none blur-sm -translate-y-4'}\`}>
            <Home onNavigate={setCurrentTab} />
          </div>
          <div className={\`absolute inset-0 bg-background transition-all duration-400 \${currentTab === 'sermoes' ? 'opacity-100 z-10 pointer-events-auto filter-none translate-y-0' : 'opacity-0 z-0 pointer-events-none blur-sm -translate-y-4'}\`}>
            <Sermons onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={\`absolute inset-0 bg-background transition-all duration-400 \${currentTab === 'terco' ? 'opacity-100 z-10 pointer-events-auto filter-none translate-y-0' : 'opacity-0 z-0 pointer-events-none blur-sm -translate-y-4'}\`}>
            <Rosary onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={\`absolute inset-0 bg-background transition-all duration-400 \${currentTab === 'avisos' ? 'opacity-100 z-10 pointer-events-auto filter-none translate-y-0' : 'opacity-0 z-0 pointer-events-none blur-sm -translate-y-4'}\`}>
            <Notices onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={\`absolute inset-0 bg-background transition-all duration-400 \${currentTab === 'perfil' ? 'opacity-100 z-10 pointer-events-auto filter-none translate-y-0' : 'opacity-0 z-0 pointer-events-none blur-sm -translate-y-4'}\`}>
            <Profile onBack={() => setCurrentTab('inicio')} />
          </div>
        </div>
        <BottomNav currentTab={currentTab} setCurrentTab={setCurrentTab} />
      </div>
    </div>
  );
}
`;

fs.writeFileSync('src/App.tsx', newApp.trim() + '\n');
console.log('App patched.');
