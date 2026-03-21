import type { StateCreator } from 'zustand';

export type ActivePanel = 'chat' | 'canvas' | 'preview';
export type Theme = 'dark' | 'light';
export type ViewMode = 'dashboard' | 'chat';

export interface UISlice {
  sidebarOpen: boolean;
  rightPanelOpen: boolean;
  activePanel: ActivePanel;
  theme: Theme;
  settingsOpen: boolean;
  viewMode: ViewMode;

  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleRightPanel: () => void;
  setRightPanelOpen: (open: boolean) => void;
  setActivePanel: (panel: ActivePanel) => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setSettingsOpen: (open: boolean) => void;
  setViewMode: (mode: ViewMode) => void;
}

const getInitialTheme = (): Theme => {
  if (typeof window === 'undefined') return 'dark';
  const stored = localStorage.getItem('swarm-theme');
  if (stored === 'light' || stored === 'dark') return stored;
  return 'dark';
};

export const createUISlice: StateCreator<UISlice, [], [], UISlice> = (set) => ({
  sidebarOpen: true,
  rightPanelOpen: false,
  activePanel: 'chat',
  theme: getInitialTheme(),
  settingsOpen: false,
  viewMode: 'dashboard',

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleRightPanel: () => set((s) => ({ rightPanelOpen: !s.rightPanelOpen })),
  setRightPanelOpen: (open) => set({ rightPanelOpen: open }),
  setActivePanel: (panel) => set({ activePanel: panel }),
  setTheme: (theme) => {
    localStorage.setItem('swarm-theme', theme);
    document.documentElement.classList.toggle('light', theme === 'light');
    document.documentElement.classList.toggle('dark', theme === 'dark');
    set({ theme });
  },
  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('swarm-theme', next);
      document.documentElement.classList.toggle('light', next === 'light');
      document.documentElement.classList.toggle('dark', next === 'dark');
      return { theme: next };
    }),
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setViewMode: (mode) => set({ viewMode: mode }),
});
