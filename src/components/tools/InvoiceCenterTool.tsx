import { useMemo, useState } from 'react';
import { Plus, Trash2, Download, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { InvoiceData, ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import {
  computeInvoiceTotals,
  createDefaultInvoice,
  extractInvoiceHeuristicsFromText,
  generateEInvoiceXml,
  parseEInvoiceXml,
  renderInvoiceToPdf,
  validateEInvoiceXml,
} from '../../utils/einvoice';
import { extractPdfTextByPage, generateSamplePdf } from '../../utils/pdfEngine';
import { currencySymbol, downloadBytes, downloadText, uid } from '../../utils/format';
import { loadSavedInvoices, saveInvoices } from '../../utils/storage';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

export function InvoiceCenterTool({ tool, initialFiles, onRecord }: Props) {
  const [invoice, setInvoice] = useState<InvoiceData>(() => createDefaultInvoice());
  const [standard, setStandard] = useState<'xrechnung' | 'zugferd' | 'peppol'>('xrechnung');
  const [xmlInput, setXmlInput] = useState(() => generateEInvoiceXml(createDefaultInvoice(), 'xrechnung'));
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [savedList, setSavedList] = useState<InvoiceData[]>(() => loadSavedInvoices());
  const [status, setStatus] = useState<string | null>(null);

  const handleSaveDraft = () => {
    const next = [invoice, ...savedList.filter((i) => i.id !== invoice.id)].slice(0, 30);
    setSavedList(next);
    saveInvoices(next);
    setStatus(`Saved invoice ${invoice.invoiceNumber} locally.`);
  };

  const handleDeleteDraft = (id: string) => {
    const next = savedList.filter((i) => i.id !== id);
    setSavedList(next);
    saveInvoices(next);
  };

  const isXmlValidator = tool.id === 'validate-einvoice';
  const isXmlToPdf = tool.id === 'xml-to-pdf-invoice';
  const isPdfToEinv = tool.id === 'pdf-to-einvoice';
  const isEinv = tool.id === 'create-einvoice' || isPdfToEinv;

  const totals = useMemo(() => computeInvoiceTotals(invoice), [invoice]);
  const generatedXml = useMemo(() => generateEInvoiceXml(invoice, standard), [invoice, standard]);
  const validation = useMemo(() => validateEInvoiceXml(xmlInput), [xmlInput]);
  const sym = currencySymbol(invoice.currency);

  const updateItem = (id: string, patch: Partial<InvoiceData['items'][number]>) => {
    setInvoice((inv) => ({
      ...inv,
      items: inv.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const handleLoadXmlFile = async (next: File[]) => {
    setFiles(next);
    if (!next.length) return;
    const text = await next[0].text();
    setXmlInput(text);
    const parsed = parseEInvoiceXml(text);
    if (parsed) {
      setInvoice(parsed);
      setStatus(`Parsed ${next[0].name} into editable invoice preview.`);
    } else {
      setStatus('XML file loaded with syntax warnings. See validator output.');
    }
  };

  const handleExtractPdf = async (next: File[]) => {
    setFiles(next);
    if (!next.length) return;
    const pages = await extractPdfTextByPage(next[0]);
    const text = pages.map((p) => p.text).join('\n');
    const extracted = extractInvoiceHeuristicsFromText(text);
    setInvoice(extracted);
    setStatus(`Extracted invoice fields from ${next[0].name}. Verify before exporting XML.`);
  };

  const exportPdf = async () => {
    const bytes = await renderInvoiceToPdf(invoice);
    const name = `${invoice.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    downloadBytes(bytes, name);
    setStatus(`Exported ${name}.`);
    onRecord(invoice.invoiceNumber, name, 0, bytes.byteLength);
  };

  const exportXml = () => {
    const name = `${invoice.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}_${standard}.xml`;
    downloadText(generatedXml, name, 'application/xml');
    setStatus(`Exported ${name}.`);
    onRecord(invoice.invoiceNumber, name, 0, generatedXml.length);
  };

  if (isXmlValidator) {
    return (
      <div className="space-y-5">
        <FileDropzone accept=".xml" files={files} onFilesChange={handleLoadXmlFile} compact title="Drop an XRechnung, ZUGFeRD, or Peppol XML invoice to validate" />
        <textarea
          rows={10}
          value={xmlInput}
          onChange={(e) => setXmlInput(e.target.value)}
          className="w-full p-3 font-mono text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Validation report · {validation.format}
            </h3>
            <span className={`text-xs font-semibold ${validation.valid ? 'text-emerald-600' : 'text-red-600'}`}>
              {validation.valid ? 'Compliant structure' : 'Issues found'}
            </span>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {validation.issues.map((iss, i) => (
              <div key={i} className="py-2.5 flex items-start gap-2.5">
                {iss.severity === 'pass' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : iss.severity === 'warn' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-medium text-slate-900 dark:text-white text-xs">{iss.rule}</p>
                  <p className="text-xs text-slate-500">{iss.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {isXmlToPdf && (
        <FileDropzone accept=".xml" files={files} onFilesChange={handleLoadXmlFile} compact title="Drop an XML e-invoice (UBL / ZUGFeRD / XRechnung) to render PDF" />
      )}
      {isPdfToEinv && (
        <FileDropzone
          accept=".pdf"
          files={files}
          onFilesChange={handleExtractPdf}
          onLoadSample={async () => handleExtractPdf([await generateSamplePdf('Sample Invoice PDF')])}
          compact
          title="Drop a PDF invoice to extract structured e-invoice fields"
        />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-6">
        {/* Form editor */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="text-xs font-medium space-y-1">Invoice #<input value={invoice.invoiceNumber} onChange={(e) => setInvoice({ ...invoice, invoiceNumber: e.target.value })} className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono" /></label>
            <label className="text-xs font-medium space-y-1">Issue Date<input type="date" value={invoice.issueDate} onChange={(e) => setInvoice({ ...invoice, issueDate: e.target.value })} className="w-full h-9 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" /></label>
            <label className="text-xs font-medium space-y-1">Due Date<input type="date" value={invoice.dueDate} onChange={(e) => setInvoice({ ...invoice, dueDate: e.target.value })} className="w-full h-9 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" /></label>
            <label className="text-xs font-medium space-y-1">Currency<select value={invoice.currency} onChange={(e) => setInvoice({ ...invoice, currency: e.target.value as InvoiceData['currency'] })} className="w-full h-9 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"><option value="EUR">EUR (€)</option><option value="USD">USD ($)</option><option value="INR">INR (₹)</option><option value="GBP">GBP (£)</option></select></label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Seller</p>
              <input value={invoice.sellerName} onChange={(e) => setInvoice({ ...invoice, sellerName: e.target.value })} placeholder="Company name" className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
              <input value={invoice.sellerAddress} onChange={(e) => setInvoice({ ...invoice, sellerAddress: e.target.value })} placeholder="Address" className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
              <input value={invoice.sellerIban} onChange={(e) => setInvoice({ ...invoice, sellerIban: e.target.value })} placeholder="IBAN / Bank" className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Buyer</p>
              <input value={invoice.buyerName} onChange={(e) => setInvoice({ ...invoice, buyerName: e.target.value })} placeholder="Client name" className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
              <input value={invoice.buyerAddress} onChange={(e) => setInvoice({ ...invoice, buyerAddress: e.target.value })} placeholder="Client address" className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
              <input value={invoice.buyerEmail} onChange={(e) => setInvoice({ ...invoice, buyerEmail: e.target.value })} placeholder="Client email" className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Line Items</p>
              <button
                type="button"
                onClick={() =>
                  setInvoice({
                    ...invoice,
                    items: [...invoice.items, { id: uid('li'), description: 'Service item', quantity: 1, unitPrice: 100, taxRate: 19, discountPercent: 0 }],
                  })
                }
                className="text-xs font-semibold text-red-600 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add item
              </button>
            </div>
            <div className="space-y-2">
              {invoice.items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                  <input value={item.description} onChange={(e) => updateItem(item.id, { description: e.target.value })} className="col-span-5 h-8 px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                  <input type="number" min={1} value={item.quantity} onChange={(e) => updateItem(item.id, { quantity: Number(e.target.value) || 0 })} title="Qty" className="col-span-2 h-8 px-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                  <input type="number" min={0} value={item.unitPrice} onChange={(e) => updateItem(item.id, { unitPrice: Number(e.target.value) || 0 })} title="Price" className="col-span-2 h-8 px-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                  <input type="number" min={0} max={100} value={item.taxRate} onChange={(e) => updateItem(item.id, { taxRate: Number(e.target.value) || 0 })} title="Tax %" className="col-span-2 h-8 px-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums" />
                  <button type="button" onClick={() => setInvoice({ ...invoice, items: invoice.items.filter((x) => x.id !== item.id) })} className="col-span-1 flex justify-center text-slate-400 hover:text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs">
              {(['swiss', 'slate', 'mono'] as const).map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => setInvoice({ ...invoice, template: tpl })}
                  className={`px-2.5 py-1 rounded border capitalize ${invoice.template === tpl ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  {tpl}
                </button>
              ))}
              <input type="color" value={invoice.accentColor} onChange={(e) => setInvoice({ ...invoice, accentColor: e.target.value })} className="w-7 h-7 rounded cursor-pointer border-0" />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleSaveDraft} className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                Save Draft
              </button>
              <button type="button" onClick={exportPdf} className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Export PDF
              </button>
              <button type="button" onClick={exportXml} className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                Export {standard.toUpperCase()} XML
              </button>
            </div>
          </div>
          {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}

          {savedList.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Saved invoices ({savedList.length})</p>
              <div className="flex flex-wrap gap-2">
                {savedList.map((inv) => (
                  <div key={inv.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
                    <button type="button" onClick={() => setInvoice(inv)} className="font-medium text-slate-800 dark:text-slate-200 hover:text-red-600">
                      {inv.invoiceNumber} · {inv.buyerName.slice(0, 18)}
                    </button>
                    <button type="button" aria-label={`Delete ${inv.invoiceNumber}`} onClick={() => handleDeleteDraft(inv.id)} className="text-slate-400 hover:text-red-600">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Preview / XML Panel */}
        <div className="space-y-4">
          {isEinv && (
            <div className="flex gap-1.5">
              {(['xrechnung', 'zugferd', 'peppol'] as const).map((std) => (
                <button
                  key={std}
                  type="button"
                  onClick={() => setStandard(std)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border uppercase ${standard === std ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900' : 'border-slate-300 dark:border-slate-700'}`}
                >
                  {std}
                </button>
              ))}
            </div>
          )}

          {isEinv ? (
            <pre className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-200 text-[11px] font-mono overflow-auto max-h-[520px] leading-relaxed">
              {generatedXml}
            </pre>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 shadow-sm overflow-hidden">
              <div
                style={{ backgroundColor: invoice.template === 'slate' ? '#0F172A' : invoice.accentColor }}
                className={invoice.template === 'slate' ? 'p-6 text-white flex justify-between' : 'h-2'}
              >
                {invoice.template === 'slate' && (
                  <>
                    <div>
                      <p className="font-display text-xl font-bold">INVOICE</p>
                      <p className="text-xs text-slate-300 font-mono">#{invoice.invoiceNumber}</p>
                    </div>
                    <div className="text-right text-xs">
                      <p className="font-semibold">{invoice.sellerName}</p>
                      <p className="text-slate-300">{invoice.sellerEmail}</p>
                    </div>
                  </>
                )}
              </div>
              <div className="p-6 space-y-5 text-xs">
                {invoice.template !== 'slate' && (
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-display font-bold text-base">{invoice.sellerName}</p>
                      <p className="text-slate-500">{invoice.sellerAddress}</p>
                    </div>
                    <div className="text-right">
                      <p style={{ color: invoice.template === 'mono' ? '#111827' : invoice.accentColor }} className="font-display font-bold text-lg">INVOICE</p>
                      <p className="font-mono text-slate-600">#{invoice.invoiceNumber}</p>
                    </div>
                  </div>
                )}

                <div className="flex justify-between gap-4 pt-3 border-t border-slate-100">
                  <div>
                    <p className="text-slate-400">Bill To</p>
                    <p className="font-semibold">{invoice.buyerName}</p>
                    <p className="text-slate-500">{invoice.buyerAddress}</p>
                  </div>
                  <div className="text-right tabular-nums space-y-0.5">
                    <p><span className="text-slate-400">Issued:</span> {invoice.issueDate}</p>
                    <p><span className="text-slate-400">Due:</span> {invoice.dueDate}</p>
                  </div>
                </div>

                <table className="w-full">
                  <thead className="border-b border-slate-200 text-slate-500 text-left">
                    <tr><th className="py-1.5">Item</th><th className="py-1.5 text-right">Qty</th><th className="py-1.5 text-right">Tax</th><th className="py-1.5 text-right">Amount</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {invoice.items.map((it) => (
                      <tr key={it.id}>
                        <td className="py-2 pr-2">{it.description}</td>
                        <td className="py-2 text-right">{it.quantity}</td>
                        <td className="py-2 text-right">{it.taxRate}%</td>
                        <td className="py-2 text-right font-medium">{sym}{(it.quantity * it.unitPrice * (1 - it.discountPercent / 100)).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="pt-3 border-t border-slate-200 space-y-1 text-right tabular-nums">
                  <p className="text-slate-500">Subtotal: {sym}{totals.subtotal.toFixed(2)}</p>
                  <p className="text-slate-500">Tax: {sym}{totals.totalTax.toFixed(2)}</p>
                  <p className="text-sm font-bold text-slate-900">Total Due: {sym}{totals.grandTotal.toFixed(2)}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
