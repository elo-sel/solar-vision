'use client';

import React, { createContext, useCallback, useContext, useState, useSyncExternalStore } from 'react';

type ViewMode = 'operator' | 'client';

interface UIContextType {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
  isMenuOpen: boolean;
  setIsMenuOpen: (open: boolean) => void;
  toggleMenu: () => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

const VIEW_MODE_STORAGE_KEY = 'solarvision-viewmode';
const DEFAULT_VIEW_MODE: ViewMode = 'operator';

// --- Store externo do modo de visualização (localStorage) ---
// useSyncExternalStore evita setState dentro de effect e a divergência de hidratação:
// no servidor (e na hidratação) vale o padrão 'operator'; no navegador, o valor salvo.
const viewModeListeners = new Set<() => void>();

const readViewMode = (): ViewMode => {
  const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
  return saved === 'client' || saved === 'operator' ? saved : DEFAULT_VIEW_MODE;
};

const readServerViewMode = (): ViewMode => DEFAULT_VIEW_MODE;

const subscribeViewMode = (listener: () => void): (() => void) => {
  viewModeListeners.add(listener);
  // 'storage' dispara quando outra aba altera o modo
  window.addEventListener('storage', listener);
  return () => {
    viewModeListeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

const writeViewMode = (mode: ViewMode): void => {
  localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
  viewModeListeners.forEach((listener) => listener());
};

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const viewMode = useSyncExternalStore(subscribeViewMode, readViewMode, readServerViewMode);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Fecha o menu ao mudar de modo para evitar Sidebar aberta sobrepondo
  const setViewMode = useCallback((mode: ViewMode): void => {
    writeViewMode(mode);
    setIsMenuOpen(false);
  }, []);

  const toggleViewMode = (): void => setViewMode(readViewMode() === 'operator' ? 'client' : 'operator');
  const toggleMenu = (): void => setIsMenuOpen(prev => !prev);

  return (
    <UIContext.Provider value={{
      viewMode,
      setViewMode,
      toggleViewMode,
      isMenuOpen,
      setIsMenuOpen,
      toggleMenu
    }}>
      {children}
    </UIContext.Provider>
  );
};

export const useUI = () => {
  const context = useContext(UIContext);
  if (!context) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
};
