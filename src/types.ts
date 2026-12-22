export type ToolCategoryId =
  | 'create'
  | 'invoice'
  | 'edit'
  | 'organize'
  | 'optimize'
  | 'security'
  | 'view'
  | 'to-pdf'
  | 'from-pdf'
  | 'images'
  | 'desktop';

export type WorkspaceType =
  | 'organizer'
  | 'merge-batch'
  | 'canvas-editor'
  | 'properties'
  | 'optimize-color'
  | 'security'
  | 'view-compare'
  | 'create-studio'
  | 'invoice'
  | 'to-pdf'
  | 'from-pdf'
  | 'image-tools';

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  moduleCode: string;
}

export interface ToolItem {
  id: string;
  number: number;
  name: string;
  description: string;
  category: ToolCategoryId;
  workspace: WorkspaceType;
  features: string[];
  accept?: string;
  multiple?: boolean;
  popular?: boolean;
  iconKey: string;
}

export type AppView =
  | { type: 'hub'; category: ToolCategoryId | 'all' }
  | { type: 'tool'; toolId: string }
  | { type: 'history' }
  | { type: 'dashboard' }
  | { type: 'settings' }
  | { type: 'help' };

export type LanguageCode = 'en' | 'hi-en' | 'de' | 'es' | 'fr';

export interface HistoryRecord {
  id: string;
  toolId: string;
  toolName: string;
  category: ToolCategoryId;
  inputFileName: string;
  outputFileName: string;
  inputSize: number;
  outputSize: number;
  pageCount?: number;
  status: 'completed' | 'error';
  createdAt: string;
  notes?: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  language: LanguageCode;
  defaultPageSize: 'A4' | 'Letter' | 'Legal' | 'A3';
  defaultQuality: number; // 0.3 - 1.0
  autoRecordHistory: boolean;
  autoDeleteNotice: boolean;
  processingMode: 'offline' | 'cloud';
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
  discountPercent: number;
}

export interface InvoiceData {
  id: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: 'EUR' | 'USD' | 'INR' | 'GBP';
  sellerName: string;
  sellerAddress: string;
  sellerEmail: string;
  sellerTaxId: string;
  sellerIban: string;
  buyerName: string;
  buyerAddress: string;
  buyerEmail: string;
  buyerTaxId: string;
  notes: string;
  paymentTerms: string;
  items: InvoiceLineItem[];
  template: 'swiss' | 'slate' | 'mono';
  accentColor: string;
}

export interface PageThumbnailItem {
  id: string;
  sourceFileIndex: number;
  sourceFileName: string;
  pageIndex: number; // 0-based
  rotation: number; // 0, 90, 180, 270
  selected: boolean;
  thumbnailUrl: string;
  width: number;
  height: number;
}

export interface PdfMetadataInfo {
  fileName: string;
  fileSize: number;
  pageCount: number;
  pdfVersion: string;
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string;
  modDate: string;
  encrypted: boolean;
  hasForms: boolean;
  hasSignatures: boolean;
  hasEmbeddedImages: boolean;
  fonts: string[];
  pageDimensions: Array<{ page: number; widthPt: number; heightPt: number; widthMm: number; heightMm: number; orientation: string }>;
}
