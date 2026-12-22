import { LanguageCode } from '../types';

export interface UiStrings {
  workspace: string;
  allTools: string;
  overview: string;
  recentHistory: string;
  toolCategories: string;
  settingsPrivacy: string;
  helpShortcuts: string;
  openPdf: string;
  hubTitle: string;
  hubSubtitle: string;
  searchPlaceholder: string;
  quickLauncher: string;
  quickLauncherHint: string;
  chooseFiles: string;
  pinnedTools: string;
  recentActivity: string;
  viewFullHistory: string;
  backTo: string;
  trySamplePdf: string;
}

const STRINGS: Record<LanguageCode, UiStrings> = {
  en: {
    workspace: 'Workspace',
    allTools: 'All Tools',
    overview: 'Overview',
    recentHistory: 'Recent & History',
    toolCategories: 'Tool Categories',
    settingsPrivacy: 'Settings & Privacy',
    helpShortcuts: 'Help & Shortcuts',
    openPdf: 'Open PDF',
    hubTitle: 'All PDF tools in one local workspace',
    hubSubtitle: '130 document, invoice, editing, conversion, security, and image tools. Every file stays in your browser for speed and privacy.',
    searchPlaceholder: 'Search 130 tools (e.g. merge, invoice, QR)',
    quickLauncher: 'Quick file launcher',
    quickLauncherHint: 'Drop any PDF, image, Word, Excel, or XML invoice to jump straight into matching tools.',
    chooseFiles: 'Choose Files',
    pinnedTools: 'Pinned tools',
    recentActivity: 'Recent activity',
    viewFullHistory: 'View full history',
    backTo: 'Back to',
    trySamplePdf: 'Try sample PDF',
  },
  'hi-en': {
    workspace: 'Workspace',
    allTools: 'Sabhi Tools',
    overview: 'Overview',
    recentHistory: 'Recent & History',
    toolCategories: 'Tool Categories',
    settingsPrivacy: 'Settings & Privacy',
    helpShortcuts: 'Help & Shortcuts',
    openPdf: 'PDF Kholein',
    hubTitle: 'Sabhi PDF tools ek hi local workspace mein',
    hubSubtitle: '130 document, invoice, editing, conversion, security aur image tools. Saari files browser mein hi process hoti hain — bina server upload.',
    searchPlaceholder: '130 tools khojein (merge, word, invoice, QR)',
    quickLauncher: 'Quick file launcher',
    quickLauncherHint: 'Koi bhi PDF, image, Word, Excel ya XML invoice drop karein aur sahi tool par seedha pahunchein.',
    chooseFiles: 'Files Chunein',
    pinnedTools: 'Pinned tools',
    recentActivity: 'Haal ki activity',
    viewFullHistory: 'Poori history dekhein',
    backTo: 'Wapas jayein:',
    trySamplePdf: 'Sample PDF try karein',
  },
  de: {
    workspace: 'Arbeitsbereich',
    allTools: 'Alle Werkzeuge',
    overview: 'Übersicht',
    recentHistory: 'Verlauf',
    toolCategories: 'Kategorien',
    settingsPrivacy: 'Einstellungen',
    helpShortcuts: 'Hilfe',
    openPdf: 'PDF öffnen',
    hubTitle: 'Alle PDF-Werkzeuge lokal im Browser',
    hubSubtitle: '130 Werkzeuge für Dokumente, Rechnungen, Konvertierung und Sicherheit — ohne Server-Upload.',
    searchPlaceholder: '130 Werkzeuge durchsuchen…',
    quickLauncher: 'Schnellstart',
    quickLauncherHint: 'PDF, Bild, Word, Excel oder XML-Rechnung ablegen, um passende Werkzeuge zu öffnen.',
    chooseFiles: 'Dateien wählen',
    pinnedTools: 'Angeheftet',
    recentActivity: 'Letzte Aktivitäten',
    viewFullHistory: 'Alle anzeigen',
    backTo: 'Zurück zu',
    trySamplePdf: 'Beispiel-PDF laden',
  },
  es: {
    workspace: 'Espacio de trabajo',
    allTools: 'Todas las herramientas',
    overview: 'Resumen',
    recentHistory: 'Historial',
    toolCategories: 'Categorías',
    settingsPrivacy: 'Ajustes',
    helpShortcuts: 'Ayuda',
    openPdf: 'Abrir PDF',
    hubTitle: 'Todas las herramientas PDF en un solo lugar',
    hubSubtitle: '130 herramientas de documentos, facturas, conversión y seguridad — 100% local en tu navegador.',
    searchPlaceholder: 'Buscar entre 130 herramientas…',
    quickLauncher: 'Inicio rápido',
    quickLauncherHint: 'Suelta cualquier PDF, imagen, Word, Excel o XML para abrir herramientas compatibles.',
    chooseFiles: 'Elegir archivos',
    pinnedTools: 'Fijadas',
    recentActivity: 'Actividad reciente',
    viewFullHistory: 'Ver historial',
    backTo: 'Volver a',
    trySamplePdf: 'Probar PDF de ejemplo',
  },
  fr: {
    workspace: 'Espace de travail',
    allTools: 'Tous les outils',
    overview: 'Aperçu',
    recentHistory: 'Historique',
    toolCategories: 'Catégories',
    settingsPrivacy: 'Paramètres',
    helpShortcuts: 'Aide',
    openPdf: 'Ouvrir PDF',
    hubTitle: 'Tous vos outils PDF dans un espace local',
    hubSubtitle: '130 outils pour documents, factures, conversion et sécurité — traités localement.',
    searchPlaceholder: 'Rechercher parmi 130 outils…',
    quickLauncher: 'Lanceur rapide',
    quickLauncherHint: 'Déposez un PDF, image, Word, Excel ou XML pour ouvrir les outils adaptés.',
    chooseFiles: 'Choisir des fichiers',
    pinnedTools: 'Épinglés',
    recentActivity: 'Activité récente',
    viewFullHistory: 'Voir l’historique',
    backTo: 'Retour à',
    trySamplePdf: 'Essayer un PDF exemple',
  },
};

export function getUiStrings(lang: LanguageCode): UiStrings {
  return STRINGS[lang] || STRINGS.en;
}
