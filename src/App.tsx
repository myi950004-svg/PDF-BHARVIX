import { useEffect, useState } from 'react';
import { AppSettings, AppView, HistoryRecord } from './types';
import { getToolById } from './data/toolsCatalog';
import {
  appendHistoryRecord,
  clearHistoryStorage,
  loadFavorites,
  loadHistory,
  loadSettings,
  saveFavorites,
  saveSettings,
} from './utils/storage';
import { uid } from './utils/format';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ToolHub } from './components/ToolHub';
import { ToolWorkspace } from './components/ToolWorkspace';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { HelpView } from './components/HelpView';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [view, setView] = useState<AppView>({ type: 'hub', category: 'all' });
  const [preloadFiles, setPreloadFiles] = useState<File[] | undefined>(undefined);
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [history, setHistory] = useState<HistoryRecord[]>(() => loadHistory());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [settings.theme]);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const toggleFavorite = (toolId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [...prev, toolId];
      saveFavorites(next);
      return next;
    });
  };

  const openTool = (toolId: string, files?: File[]) => {
    setPreloadFiles(files);
    setView({ type: 'tool', toolId });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleNavigate = (next: AppView) => {
    setPreloadFiles(undefined);
    setView(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const recordOperation = (
    toolId: string,
    inputName: string,
    outputName: string,
    inputSize: number,
    outputSize: number,
    pageCount?: number
  ) => {
    if (!settings.autoRecordHistory) return;
    const tool = getToolById(toolId);
    if (!tool) return;
    const next = appendHistoryRecord({
      id: uid('hist'),
      toolId: tool.id,
      toolName: tool.name,
      category: tool.category,
      inputFileName: inputName,
      outputFileName: outputName,
      inputSize,
      outputSize,
      pageCount,
      status: 'completed',
      createdAt: new Date().toISOString(),
    });
    setHistory(next);
  };

  const handleClearHistory = () => {
    clearHistoryStorage();
    setHistory([]);
  };

  const activeTool = view.type === 'tool' ? getToolById(view.toolId) : undefined;

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Sidebar
        view={view}
        onNavigate={handleNavigate}
        openMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        historyCount={history.length}
        language={settings.language}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          view={view}
          onNavigate={handleNavigate}
          onOpenMobile={() => setMobileMenuOpen(true)}
          theme={settings.theme}
          onToggleTheme={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
          language={settings.language}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {view.type === 'hub' && (
            <ToolHub
              category={view.category}
              onCategoryChange={(cat) => handleNavigate({ type: 'hub', category: cat })}
              onSelectTool={openTool}
              onNavigate={handleNavigate}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              history={history}
              language={settings.language}
            />
          )}

          {view.type === 'tool' && activeTool && (
            <ToolWorkspace
              tool={activeTool}
              initialFiles={preloadFiles}
              isFavorite={favorites.includes(activeTool.id)}
              onToggleFavorite={() => toggleFavorite(activeTool.id)}
              onBack={() => handleNavigate({ type: 'hub', category: activeTool.category })}
              onRecord={(inName, outName, inSize, outSize, pageCount) =>
                recordOperation(activeTool.id, inName, outName, inSize, outSize, pageCount)
              }
            />
          )}

          {(view.type === 'history' || view.type === 'dashboard') && (
            <HistoryView
              mode={view.type}
              history={history}
              onClearHistory={handleClearHistory}
              onOpenTool={(id) => openTool(id)}
            />
          )}

          {view.type === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdate={updateSettings}
              onClearHistory={handleClearHistory}
              onReloadAll={() => {
                setSettings(loadSettings());
                setHistory(loadHistory());
                setFavorites(loadFavorites());
              }}
            />
          )}

          {view.type === 'help' && (
            <HelpView onSelectCategory={(id) => handleNavigate({ type: 'hub', category: id })} />
          )}
        </main>
      </div>
    </div>
  );
}
