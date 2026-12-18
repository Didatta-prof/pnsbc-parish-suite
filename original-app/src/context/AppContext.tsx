import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppState, UserProfile } from '../types';

interface AppContextType {
  state: AppState;
  updateProfile: (profile: Partial<UserProfile>) => void;
  incrementStat: (stat: keyof AppState['stats']) => void;
  workspaceToken: string | null;
}

const defaultState: AppState = {
  profile: {
    name: 'Fiel',
    gender: '',
    birthDate: '',
  },
  stats: {
    missas: 32,
    eventos: 18,
    doacoes: 7,
  }
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('pnsbc-app-state');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return defaultState;
      }
    }
    return defaultState;
  });

  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('pnsbc-app-state', JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'workspace_token') {
        setWorkspaceToken(event.data.token);
      }
    };
    
    window.addEventListener('message', handleMessage);
    
    // Request token on mount
    window.parent.postMessage({ type: 'request_workspace_token' }, '*');
    
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const updateProfile = (profileUpdate: Partial<UserProfile>) => {
    setState(prev => ({
      ...prev,
      profile: { ...prev.profile, ...profileUpdate }
    }));
  };

  const incrementStat = (stat: keyof AppState['stats']) => {
    setState(prev => ({
      ...prev,
      stats: { ...prev.stats, [stat]: prev.stats[stat] + 1 }
    }));
  };

  return (
    <AppContext.Provider value={{ state, updateProfile, incrementStat, workspaceToken }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
}
