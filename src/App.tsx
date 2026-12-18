import React, { useState, useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';
import { Tab } from '@shared/types';
import { useAppContext } from './context/AppContext';
import { getStreamStatus } from './lib/api';
import { initAppLifecycle } from './lib/lifecycle';
import { BottomNav } from './components/BottomNav';
import { TabletNavRail } from './components/TabletNavRail';
import { FullscreenVideoModal } from './components/FullscreenVideoModal';
import { BingoLiveModal } from './components/BingoLiveModal';
import { SplashScreen } from './components/SplashScreen';
import { Home } from './pages/Home';
import { Missas } from './pages/Missas';
import { Eventos } from './pages/Eventos';
import { Sermons } from './pages/Sermons';
import { Rosary } from './pages/Rosary';
import { LiturgicalCalendar } from './pages/LiturgicalCalendar';
import { Notices } from './pages/Notices';
import { Donations } from './pages/Donations';
import { Gallery } from './pages/Gallery';
import { Catequese } from './pages/Catequese';
import { Intentions } from './pages/Intentions';
import { Pastorais } from './pages/Pastorais';
import { Profile } from './pages/Profile';

export default function App() {
  const {
    parish,
    youtubeVideos,
    isOnline,
    isRefreshing,
    refreshData,
    fullscreenStream,
    openFullscreenStream,
    closeFullscreenStream,
    bingoState,
  } = useAppContext();
  const [currentTab, setCurrentTab] = useState<Tab>('inicio');
  const [showSplash, setShowSplash] = useState<boolean>(true);

  useEffect(() => {
    const cleanupLifecycle = initAppLifecycle();
    if (Capacitor.isNativePlatform()) {
      StatusBar.setBackgroundColor({ color: '#4F0405' }).catch(() => {});
      StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    }
    return cleanupLifecycle;
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentTab]);

  useEffect(() => {
    const listener = CapApp.addListener('backButton', () => {
      if (showSplash) {
        setShowSplash(false);
      } else if (bingoState.active) {
        // Mandatory bingo pop-up stays open while bingo is active
      } else if (fullscreenStream) {
        closeFullscreenStream();
      } else if (currentTab !== 'inicio') {
        setCurrentTab('inicio');
      } else {
        CapApp.exitApp();
      }
    });
    return () => {
      listener.then((l) => l.remove()).catch(() => {});
    };
  }, [showSplash, currentTab, fullscreenStream, closeFullscreenStream, bingoState.active]);

  const goHome = () => setCurrentTab('inicio');
  const liveStream = youtubeVideos.find((v) => getStreamStatus(v) === 'live');

  const renderPage = () => {
    switch (currentTab) {
      case 'inicio':
        return <Home onNavigate={setCurrentTab} />;
      case 'missas':
        return <Missas onBack={goHome} onNavigate={setCurrentTab} />;
      case 'eventos':
        return <Eventos onBack={goHome} />;
      case 'sermoes':
        return <Sermons onBack={goHome} />;
      case 'terco':
        return <Rosary onBack={goHome} />;
      case 'calendario':
        return <LiturgicalCalendar onBack={goHome} />;
      case 'avisos':
        return <Notices onBack={goHome} />;
      case 'doacoes':
        return <Donations onBack={goHome} />;
      case 'galeria':
        return <Gallery onBack={goHome} />;
      case 'catequese':
        return <Catequese onBack={goHome} />;
      case 'intencoes':
        return <Intentions onBack={goHome} />;
      case 'pastorais':
        return <Pastorais onBack={goHome} />;
      case 'perfil':
        return <Profile onBack={goHome} onNavigate={setCurrentTab} />;
      default:
        return <Home onNavigate={setCurrentTab} />;
    }
  };

  return (
    <div className="min-h-screen parish-damask-bg flex w-full">
      <SplashScreen visible={showSplash} onFinish={() => setShowSplash(false)} />
      <TabletNavRail
        currentTab={currentTab}
        onSelect={setCurrentTab}
        parishName={parish.settings.parishName}
        cityState={parish.settings.cityState}
        noticesCount={parish.avisos.length}
        liveStream={liveStream}
        onWatchLive={openFullscreenStream}
        isOnline={isOnline}
        isRefreshing={isRefreshing}
        onRefresh={refreshData}
      />

      <div className="flex-1 min-w-0 bg-transparent min-h-screen relative">
        {renderPage()}
        <BottomNav
          currentTab={currentTab}
          onSelect={setCurrentTab}
          noticesCount={parish.avisos.length}
        />
      </div>

      <FullscreenVideoModal stream={fullscreenStream} onClose={closeFullscreenStream} />
      <BingoLiveModal bingo={bingoState} />
    </div>
  );
}
