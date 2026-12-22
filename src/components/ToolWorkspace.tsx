import { ArrowLeft, Star } from 'lucide-react';
import { ToolItem } from '../types';
import { getCategoryMeta } from '../data/toolsCatalog';
import { ToolIcon } from './ToolIcon';
import { PageOrganizerTool } from './tools/PageOrganizerTool';
import { MergeAndBatchTool } from './tools/MergeAndBatchTool';
import { PdfCanvasEditorTool } from './tools/PdfCanvasEditorTool';
import { PdfPropertiesTool } from './tools/PdfPropertiesTool';
import { OptimizeColorTool } from './tools/OptimizeColorTool';
import { SecurityTool } from './tools/SecurityTool';
import { ViewCompareTool } from './tools/ViewCompareTool';
import { CreateStudioTool } from './tools/CreateStudioTool';
import { InvoiceCenterTool } from './tools/InvoiceCenterTool';
import { ConvertToPdfTool } from './tools/ConvertToPdfTool';
import { ConvertFromPdfTool } from './tools/ConvertFromPdfTool';
import { ImageToolsTool } from './tools/ImageToolsTool';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onBack: () => void;
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number, pageCount?: number) => void;
}

export function ToolWorkspace({ tool, initialFiles, isFavorite, onToggleFavorite, onBack, onRecord }: Props) {
  const cat = getCategoryMeta(tool.category);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to {cat?.label || 'All Tools'}
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <ToolIcon iconKey={tool.iconKey} className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl lg:text-2xl font-bold text-slate-900 dark:text-white">{tool.name}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{tool.description}</p>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            <span className="font-mono tabular-nums">Tool {String(tool.number).padStart(2, '0')}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            {tool.features.join(' · ')}
            <span className="mx-1.5" aria-hidden="true">·</span>
            Local browser processing
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleFavorite}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border inline-flex items-center gap-1.5 shrink-0 self-start transition-colors ${
            isFavorite
              ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-300'
              : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Star className="w-3.5 h-3.5" fill={isFavorite ? 'currentColor' : 'none'} />
          {isFavorite ? 'Pinned' : 'Pin tool'}
        </button>
      </div>

      {/* Specialized Interactive Studio */}
      {tool.workspace === 'organizer' && <PageOrganizerTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'merge-batch' && <MergeAndBatchTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'canvas-editor' && <PdfCanvasEditorTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'properties' && <PdfPropertiesTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'optimize-color' && <OptimizeColorTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'security' && <SecurityTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'view-compare' && <ViewCompareTool key={tool.id} tool={tool} initialFiles={initialFiles} />}
      {tool.workspace === 'create-studio' && <CreateStudioTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'invoice' && <InvoiceCenterTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'to-pdf' && <ConvertToPdfTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'from-pdf' && <ConvertFromPdfTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
      {tool.workspace === 'image-tools' && <ImageToolsTool key={tool.id} tool={tool} initialFiles={initialFiles} onRecord={onRecord} />}
    </div>
  );
}
