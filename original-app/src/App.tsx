import React, { useState } from 'react';
import { Tab } from './types';
import { Home } from './pages/Home';
import { Sermons } from './pages/Sermons';
import { Rosary } from './pages/Rosary';
import { Notices } from './pages/Notices';
import { Profile } from './pages/Profile';
import { Onboarding } from './pages/Onboarding';

import { Missas } from './pages/Missas';
import { Eventos } from './pages/Eventos';
import { Donations } from './pages/Donations';
import { Gallery } from './pages/Gallery';
import { Catequese } from './pages/Catequese';

import { useAppContext } from './context/AppContext';

export default function App() {
  const { state } = useAppContext();
  const [currentTab, setCurrentTab] = useState<Tab>('inicio');

  if (!state.profile.onboardingComplete) {
    return <Onboarding />;
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex justify-center w-full">
      <div className="w-full max-w-3xl relative shadow-2xl bg-white min-h-screen ">
        <div className="relative w-full h-full">
          <div className={`absolute inset-0 overflow-y-auto transition-opacity duration-200 ${currentTab === 'inicio' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Home onNavigate={setCurrentTab} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'sermoes' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Sermons onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'terco' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Rosary onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'avisos' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Notices onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'perfil' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Profile onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'missas' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Missas onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'eventos' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Eventos onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'doacoes' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Donations onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'galeria' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Gallery onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'catequese' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Catequese onBack={() => setCurrentTab('inicio')} />
          </div>

        </div>
        
      </div>
    </div>
  );
}
