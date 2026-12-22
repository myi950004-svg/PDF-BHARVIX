import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Download, Camera, Loader2, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import { createTextDocumentPdf, mergePdfFiles } from '../../utils/pdfEngine';
import { imagesToPdf, loadImageElement } from '../../utils/converters';
import { downloadBlob, downloadBytes, downloadText, formatBytes, PAGE_SIZES_PT, sanitizeBaseName } from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

export function CreateStudioTool({ tool, initialFiles, onRecord }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Write PDF / Webpage / Job App
  const [docTitle, setDocTitle] = useState(tool.id === 'job-application' ? 'Jordan Rivera — Product Designer' : 'Formal Business Letter');
  const [docSubtitle, setDocSubtitle] = useState(tool.id === 'job-application' ? 'jordan.rivera@example.com · Berlin, Germany' : new Date().toISOString().slice(0, 10));
  const [docBody, setDocBody] = useState(
    tool.id === 'job-application'
      ? '# Cover Letter\nDear Hiring Team,\nI am excited to apply for the open role. Over the past 6 years I have led design and documentation workflows across distributed product teams.\n\n# Experience\n## Lead Designer — Studio North (2022–Present)\nBuilt modular design systems and automated document workflows.\n\n# Education\nB.A. Communication Design, Berlin University of the Arts'
      : '# Overview\nDear Client,\n\nThank you for your inquiry. Please find our formal summary and next steps outlined below.\n\n## Deliverables\n- Project scoping and document templates\n- Quality assurance and compliance checks\n- Final PDF delivery packet\n\nBest regards,\nDocuBox Team'
  );
  const [pageSize, setPageSize] = useState<'A4' | 'Letter' | 'Legal' | 'A3' | 'Fit'>('A4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [imgMarginPt, setImgMarginPt] = useState(20);

  // QR Code
  const [qrKind, setQrKind] = useState<'url' | 'wifi' | 'vcard' | 'payment'>('url');
  const [qrUrl, setQrUrl] = useState('https://docubox.local');
  const [wifiSsid, setWifiSsid] = useState('OfficeNetwork');
  const [wifiPass, setWifiPass] = useState('SecurePass2026');
  const [contactName, setContactName] = useState('Alex Mercer');
  const [contactPhone, setContactPhone] = useState('+49 30 1234567');
  const [contactEmail, setContactEmail] = useState('alex@example.org');
  const [payIban, setPayIban] = useState('DE89370400440532013000');
  const [payAmount, setPayAmount] = useState('49.00');
  const [qrColor, setQrColor] = useState('#111827');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrSvg, setQrSvg] = useState('');

  // Card Designer
  const [cardKind, setCardKind] = useState<'Greeting' | 'Invitation' | 'Voucher'>('Invitation');
  const [cardHeading, setCardHeading] = useState("You're Invited");
  const [cardMessage, setCardMessage] = useState('Join us for our Annual Design Showcase on Saturday, 6:00 PM at Harbor Hall.');
  const [cardFrom, setCardFrom] = useState('With warm regards, The Studio Team');
  const [cardBg, setCardBg] = useState('#0F172A');

  // Camera
  const videoRef = useRef<HTMLVideoElement>(null);
  const [camActive, setCamActive] = useState(false);
  const [captures, setCaptures] = useState<string[]>([]);

  // Straighten
  const [skewAngle, setSkewAngle] = useState(0);
  const [contrastBoost, setContrastBoost] = useState(1.1);
  const [scanPreview, setScanPreview] = useState('');

  // Collage
  const [collageTitle, setCollageTitle] = useState('Photo Collage');
  const [collageBg, setCollageBg] = useState('#FFFFFF');

  const qrPayload =
    qrKind === 'url'
      ? qrUrl
      : qrKind === 'wifi'
        ? `WIFI:T:WPA;S:${wifiSsid};P:${wifiPass};;`
        : qrKind === 'vcard'
          ? `BEGIN:VCARD\nVERSION:3.0\nFN:${contactName}\nTEL:${contactPhone}\nEMAIL:${contactEmail}\nEND:VCARD`
          : `BCD\n002\n1\nSCT\n\nDocuBox Recipient\n${payIban}\nEUR${payAmount}\n\n\nPayment`;

  useEffect(() => {
    if (tool.id !== 'generate-qr') return;
    QRCode.toDataURL(qrPayload || ' ', { width: 512, margin: 2, color: { dark: qrColor, light: '#FFFFFF' } })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
    QRCode.toString(qrPayload || ' ', { type: 'svg', margin: 2, color: { dark: qrColor, light: '#FFFFFF' } })
      .then(setQrSvg)
      .catch(() => setQrSvg(''));
  }, [tool.id, qrPayload, qrColor]);

  useEffect(() => {
    if (tool.id !== 'straighten-scans' || !files.length) return;
    const url = URL.createObjectURL(files[0]);
    setScanPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [tool.id, files]);

  // Camera cleanup
  useEffect(() => {
    const vid = videoRef.current;
    return () => {
      if (vid?.srcObject) {
        (vid.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamActive(true);
    } catch {
      setError('Camera access was blocked or unavailable. You can also upload photos below.');
    }
  };

  const snapPhoto = () => {
    const v = videoRef.current;
    if (!v) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth || 1280;
    c.height = v.videoHeight || 720;
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
    setCaptures((prev) => [...prev, c.toDataURL('image/jpeg', 0.88)]);
  };

  const exportQrPdf = async () => {
    if (!qrDataUrl) return;
    const doc = await PDFDocument.create();
    const page = doc.addPage(PAGE_SIZES_PT.A4);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const bin = atob(qrDataUrl.split(',')[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const img = await doc.embedPng(arr);
    page.drawText(`${qrKind.toUpperCase()} QR Code`, { x: 195, y: 690, size: 18, font, color: rgb(0.1, 0.12, 0.16) });
    page.drawImage(img, { x: 158, y: 390, width: 280, height: 280 });
    const bytes = await doc.save();
    downloadBytes(bytes, `qr_${qrKind}.pdf`);
    onRecord(`qr_${qrKind}`, `qr_${qrKind}.pdf`, 0, bytes.byteLength);
  };

  const handleWriteOrJobPdf = async () => {
    setProcessing(true);
    setError(null);
    try {
      const baseBytes = await createTextDocumentPdf({
        title: docTitle,
        subtitle: docSubtitle,
        body: docBody,
        pageSize: pageSize === 'Fit' ? 'A4' : pageSize,
      });
      let finalBytes = baseBytes;
      if (tool.id === 'job-application' && files.length) {
        const copy = new Uint8Array(baseBytes.byteLength);
        copy.set(baseBytes);
        const cvFile = new File([copy], 'cv_cover.pdf', { type: 'application/pdf' });
        finalBytes = await mergePdfFiles([cvFile, ...files]);
      }
      const outName = `${sanitizeBaseName(docTitle)}.pdf`;
      downloadBytes(finalBytes, outName);
      setStatus(`Exported ${outName} (${formatBytes(finalBytes.byteLength)}).`);
      onRecord(docTitle, outName, 0, finalBytes.byteLength);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'PDF creation failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleImagesPdf = async () => {
    if (!files.length) return;
    setProcessing(true);
    try {
      const bytes = await imagesToPdf(files, { pageSize, orientation, marginPt: imgMarginPt });
      const outName = `images_${files.length}.pdf`;
      downloadBytes(bytes, outName);
      setStatus(`Created ${outName} (${formatBytes(bytes.byteLength)}).`);
      onRecord(files[0].name, outName, files.reduce((s, f) => s + f.size, 0), bytes.byteLength);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to convert images.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCardPdf = async () => {
    const doc = await PDFDocument.create();
    const page = doc.addPage([595.28, 420.94]); // A5 Landscape
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await doc.embedFont(StandardFonts.Helvetica);
    const bgHex = cardBg.replace('#', '');
    const r = parseInt(bgHex.slice(0, 2), 16) / 255;
    const g = parseInt(bgHex.slice(2, 4), 16) / 255;
    const b = parseInt(bgHex.slice(4, 6), 16) / 255;
    page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 420.94, color: rgb(r, g, b) });
    page.drawRectangle({ x: 24, y: 24, width: 547.28, height: 372.94, borderColor: rgb(1, 1, 1), borderWidth: 1, opacity: 0.4 });
    page.drawText(cardKind.toUpperCase(), { x: 54, y: 344, size: 11, font: fontBold, color: rgb(0.95, 0.85, 0.65) });
    page.drawText(cardHeading.slice(0, 42), { x: 54, y: 288, size: 32, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText(cardMessage.slice(0, 95), { x: 54, y: 224, size: 13, font: fontReg, color: rgb(0.92, 0.94, 0.97) });
    page.drawText(cardFrom.slice(0, 64), { x: 54, y: 84, size: 12, font: fontBold, color: rgb(0.95, 0.85, 0.65) });
    const bytes = await doc.save();
    downloadBytes(bytes, `${cardKind.toLowerCase()}_card.pdf`);
    onRecord(cardHeading, `${cardKind.toLowerCase()}_card.pdf`, 0, bytes.byteLength);
  };

  const handleExportCollage = async () => {
    if (!files.length) return;
    setProcessing(true);
    try {
      const imgs = await Promise.all(files.slice(0, 4).map((f) => loadImageElement(f)));
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 900;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = collageBg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(collageTitle, 40, 64);

      const slots =
        imgs.length === 1
          ? [[40, 96, 1120, 764]]
          : imgs.length === 2
            ? [[40, 96, 545, 764], [615, 96, 545, 764]]
            : [[40, 96, 545, 368], [615, 96, 545, 368], [40, 492, 545, 368], [615, 492, 545, 368]];

      imgs.forEach((im, i) => {
        const [sx, sy, sw, sh] = slots[i];
        ctx.drawImage(im, sx, sy, sw, sh);
      });
      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/png'));
      downloadBlob(blob, 'photo_collage.png');
      onRecord(`${files.length} images`, 'photo_collage.png', files.reduce((s, f) => s + f.size, 0), blob.size);
    } finally {
      setProcessing(false);
    }
  };

  const handleStraightenExport = async () => {
    if (!files.length) return;
    const im = await loadImageElement(files[0]);
    const canvas = document.createElement('canvas');
    canvas.width = im.naturalWidth;
    canvas.height = im.naturalHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.filter = `contrast(${contrastBoost})`;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((skewAngle * Math.PI) / 180);
    ctx.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
    const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.9));
    const fixedFile = new File([blob], 'straightened.jpg', { type: 'image/jpeg' });
    const bytes = await imagesToPdf([fixedFile], { pageSize: 'A4', orientation: 'auto', marginPt: 20 });
    downloadBytes(bytes, `${sanitizeBaseName(files[0].name)}_straightened.pdf`);
    onRecord(files[0].name, `${sanitizeBaseName(files[0].name)}_straightened.pdf`, files[0].size, bytes.byteLength);
  };

  const handleCameraPdf = async () => {
    if (!captures.length) return;
    const capFiles: File[] = [];
    for (let i = 0; i < captures.length; i++) {
      const res = await fetch(captures[i]);
      const blob = await res.blob();
      capFiles.push(new File([blob], `scan_${i + 1}.jpg`, { type: 'image/jpeg' }));
    }
    const bytes = await imagesToPdf(capFiles, { pageSize: 'A4', orientation: 'auto', marginPt: 18 });
    downloadBytes(bytes, 'camera_scan.pdf');
    onRecord(`${captures.length} scan(s)`, 'camera_scan.pdf', 0, bytes.byteLength);
  };

  // Render specialized studio based on tool.id
  if (tool.id === 'generate-qr') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {([
              ['url', 'URL'],
              ['wifi', 'Wi-Fi'],
              ['vcard', 'Contact (vCard)'],
              ['payment', 'Payment (EPC)'],
            ] as const).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setQrKind(k)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  qrKind === k ? 'bg-red-600 text-white border-red-600' : 'border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {qrKind === 'url' && (
            <label className="block text-xs font-medium space-y-1">Website URL<input value={qrUrl} onChange={(e) => setQrUrl(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
          )}
          {qrKind === 'wifi' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium space-y-1">Network name (SSID)<input value={wifiSsid} onChange={(e) => setWifiSsid(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
              <label className="text-xs font-medium space-y-1">Password<input value={wifiPass} onChange={(e) => setWifiPass(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
            </div>
          )}
          {qrKind === 'vcard' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium space-y-1">Full name<input value={contactName} onChange={(e) => setContactName(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
              <label className="text-xs font-medium space-y-1">Phone<input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
              <label className="text-xs font-medium space-y-1 sm:col-span-2">Email<input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
            </div>
          )}
          {qrKind === 'payment' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-medium space-y-1">IBAN<input value={payIban} onChange={(e) => setPayIban(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs" /></label>
              <label className="text-xs font-medium space-y-1">Amount (EUR)<input value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-sm" /></label>
            </div>
          )}
          <label className="inline-flex items-center gap-2 text-xs font-medium">
            Foreground color
            <input type="color" value={qrColor} onChange={(e) => setQrColor(e.target.value)} className="w-9 h-8 rounded cursor-pointer border-0" />
          </label>
        </div>

        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col items-center gap-4">
          {qrDataUrl && <img src={qrDataUrl} alt="Generated QR code" className="w-56 h-56 rounded-lg border border-slate-100 bg-white p-2" />}
          <div className="grid grid-cols-3 gap-2 w-full">
            <a href={qrDataUrl} download={`qr_${qrKind}.png`} className="py-2 text-center text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">PNG</a>
            <button type="button" onClick={() => downloadText(qrSvg, `qr_${qrKind}.svg`, 'image/svg+xml')} className="py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">SVG</button>
            <button type="button" onClick={exportQrPdf} className="py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700">PDF</button>
          </div>
        </div>
      </div>
    );
  }

  if (tool.id === 'create-card') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex gap-2">
            {(['Greeting', 'Invitation', 'Voucher'] as const).map((k) => (
              <button key={k} type="button" onClick={() => setCardKind(k)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg border ${cardKind === k ? 'bg-red-600 text-white border-red-600' : 'border-slate-300 dark:border-slate-700'}`}>{k}</button>
            ))}
          </div>
          <label className="block text-xs font-medium space-y-1">Heading<input value={cardHeading} onChange={(e) => setCardHeading(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
          <label className="block text-xs font-medium space-y-1">Message<textarea rows={3} value={cardMessage} onChange={(e) => setCardMessage(e.target.value)} className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
          <label className="block text-xs font-medium space-y-1">Footer / Sender<input value={cardFrom} onChange={(e) => setCardFrom(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
          <label className="flex items-center gap-2 text-xs font-medium">Card background<input type="color" value={cardBg} onChange={(e) => setCardBg(e.target.value)} className="w-10 h-8 rounded cursor-pointer border-0" /></label>
          <button type="button" onClick={handleCardPdf} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 inline-flex items-center gap-2"><Download className="w-4 h-4" /> Export Card PDF</button>
        </div>
        <div style={{ backgroundColor: cardBg }} className="rounded-xl p-8 text-white aspect-[1.41/1] flex flex-col justify-between shadow-lg border border-white/15">
          <p className="text-xs tracking-widest font-semibold text-amber-200 uppercase">{cardKind}</p>
          <div className="space-y-3">
            <h3 className="font-display text-3xl font-bold">{cardHeading}</h3>
            <p className="text-sm text-white/85 leading-relaxed">{cardMessage}</p>
          </div>
          <p className="text-xs font-semibold text-amber-200">{cardFrom}</p>
        </div>
      </div>
    );
  }

  if (tool.id === 'camera-pdf') {
    return (
      <div className="space-y-5">
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={startCamera} className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 inline-flex items-center gap-2">
              <Camera className="w-4 h-4" /> {camActive ? 'Restart Camera' : 'Start Camera'}
            </button>
            {camActive && (
              <button type="button" onClick={snapPhoto} className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700">
                Capture Page ({captures.length})
              </button>
            )}
            {captures.length > 0 && (
              <button type="button" onClick={handleCameraPdf} className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white inline-flex items-center gap-1.5">
                <Download className="w-4 h-4" /> Export {captures.length} Scan(s) to PDF
              </button>
            )}
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <video ref={videoRef} playsInline muted className={`w-full max-w-xl rounded-lg bg-black ${camActive ? 'block' : 'hidden'}`} />
          {captures.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {captures.map((src, i) => (
                <div key={i} className="relative rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                  <img src={src} alt={`Scan ${i + 1}`} className="w-full h-36 object-cover" />
                  <button type="button" onClick={() => setCaptures((c) => c.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 p-1 bg-black/60 text-white rounded">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (tool.id === 'straighten-scans') {
    return (
      <div className="space-y-5">
        <FileDropzone accept="image/*" files={files} onFilesChange={setFiles} compact={files.length > 0} title="Drop a tilted scanned image to straighten" />
        {scanPreview && (
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-medium space-y-1">Tilt correction ({skewAngle.toFixed(1)}°)<input type="range" min={-15} max={15} step={0.5} value={skewAngle} onChange={(e) => setSkewAngle(Number(e.target.value))} className="w-full accent-red-600" /></label>
              <label className="text-xs font-medium space-y-1">Contrast boost ({Math.round(contrastBoost * 100)}%)<input type="range" min={0.8} max={1.6} step={0.05} value={contrastBoost} onChange={(e) => setContrastBoost(Number(e.target.value))} className="w-full accent-red-600" /></label>
            </div>
            <div className="p-6 rounded-lg bg-slate-100 dark:bg-slate-950 flex justify-center overflow-hidden">
              <img src={scanPreview} alt="Scan preview" style={{ transform: `rotate(${skewAngle}deg)`, filter: `contrast(${contrastBoost})` }} className="max-h-96 shadow rounded" />
            </div>
            <button type="button" onClick={handleStraightenExport} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 inline-flex items-center gap-2"><Download className="w-4 h-4" /> Export Straightened PDF</button>
          </div>
        )}
      </div>
    );
  }

  if (tool.id === 'images-to-pdf' || tool.id === 'photo-collage') {
    return (
      <div className="space-y-5">
        <FileDropzone accept="image/*" multiple files={files} onFilesChange={setFiles} compact={files.length > 0} title={tool.id === 'photo-collage' ? 'Drop up to 4 images for your collage' : 'Drop one or more images to combine into a PDF'} />
        {files.length > 0 && (
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            {tool.id === 'images-to-pdf' ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="text-xs font-medium space-y-1">Page size<select value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"><option value="A4">A4</option><option value="Letter">Letter</option><option value="A3">A3</option><option value="Fit">Fit to image</option></select></label>
                  <label className="text-xs font-medium space-y-1">Orientation<select value={orientation} onChange={(e) => setOrientation(e.target.value as typeof orientation)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"><option value="auto">Auto</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></label>
                  <label className="text-xs font-medium space-y-1">Margin ({imgMarginPt}pt)<input type="range" min={0} max={60} value={imgMarginPt} onChange={(e) => setImgMarginPt(Number(e.target.value))} className="w-full accent-red-600 mt-2" /></label>
                </div>
                {files.length > 1 && (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800">
                    {files.map((f, i) => (
                      <div key={`${f.name}_${i}`} className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="truncate font-medium">{i + 1}. {f.name}</span>
                        <div className="flex gap-1 shrink-0">
                          <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => setFiles((prev) => { const n = [...prev]; [n[i], n[i - 1]] = [n[i - 1], n[i]]; return n; })} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ArrowUp className="w-3.5 h-3.5" /></button>
                          <button type="button" aria-label="Move down" disabled={i === files.length - 1} onClick={() => setFiles((prev) => { const n = [...prev]; [n[i], n[i + 1]] = [n[i + 1], n[i]]; return n; })} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ArrowDown className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-xs font-medium space-y-1">Collage caption<input value={collageTitle} onChange={(e) => setCollageTitle(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
                <label className="text-xs font-medium flex items-end gap-2">Background<input type="color" value={collageBg} onChange={(e) => setCollageBg(e.target.value)} className="w-10 h-9 rounded cursor-pointer border-0" /></label>
              </div>
            )}
            <button type="button" disabled={processing} onClick={tool.id === 'photo-collage' ? handleExportCollage : handleImagesPdf} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 inline-flex items-center gap-2">
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {tool.id === 'photo-collage' ? 'Download Collage PNG' : 'Create & Download PDF'}
            </button>
            {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}
          </div>
        )}
      </div>
    );
  }

  // Write PDF, Webpage to PDF, Job Application
  return (
    <div className="space-y-5">
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="text-xs font-medium space-y-1 sm:col-span-2">Title<input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
          <label className="text-xs font-medium space-y-1">Page size<select value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"><option value="A4">A4</option><option value="Letter">Letter</option><option value="Legal">Legal</option></select></label>
        </div>
        <label className="block text-xs font-medium space-y-1">Subtitle / Date<input value={docSubtitle} onChange={(e) => setDocSubtitle(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
        <label className="block text-xs font-medium space-y-1">
          {tool.id === 'webpage-to-pdf' ? 'Paste HTML, Markdown, or webpage content' : 'Content (use # for headings, ## for subheadings)'}
          <textarea rows={10} value={docBody} onChange={(e) => setDocBody(e.target.value)} className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono" />
        </label>
        {tool.id === 'job-application' && (
          <FileDropzone accept=".pdf" multiple files={files} onFilesChange={setFiles} compact title="Optional: Attach supporting PDF certificates or portfolio" />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={processing} onClick={handleWriteOrJobPdf} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 inline-flex items-center gap-2">
            {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Generate & Download PDF
          </button>
          {status && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</span>}
          {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
        </div>
      </div>
    </div>
  );
}
