import { ToolCategoryMeta, ToolItem } from '../types';

export const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  { id: 'create', label: 'PDF Create Tools', shortLabel: 'Create', description: 'Build PDFs from scratch, camera scans, web markup, images, collages, cards, forms, and QR codes.', moduleCode: 'G' },
  { id: 'invoice', label: 'Invoice Tools', shortLabel: 'Invoices', description: 'Generate visual PDF invoices and standards-compliant XRechnung, ZUGFeRD, and Peppol e-invoices.', moduleCode: 'I' },
  { id: 'edit', label: 'PDF Edit Tools', shortLabel: 'Edit', description: 'Edit text, annotate, fill forms, add watermarks, page numbers, headers, footers, overlay, crop, and metadata.', moduleCode: 'A' },
  { id: 'organize', label: 'Organize PDF Tools', shortLabel: 'Organize', description: 'Merge, assemble, split, rearrange, remove, extract, rotate, impose N-up, booklets, posters, and halve pages.', moduleCode: 'B' },
  { id: 'optimize', label: 'Optimize & Repair', shortLabel: 'Optimize', description: 'Compress file sizes, convert color spaces, invert colors, OCR text extraction, repair, rasterize, and flatten.', moduleCode: 'F' },
  { id: 'security', label: 'Security & Privacy', shortLabel: 'Security', description: 'Protect, unlock, sign, permanently redact confidential content, wipe metadata, and generate strong passwords.', moduleCode: 'D' },
  { id: 'view', label: 'View & Check Tools', shortLabel: 'View & Check', description: 'Read PDFs, compare side-by-side, search across multiple PDFs, validate PDF/A, and inspect signatures.', moduleCode: 'L' },
  { id: 'to-pdf', label: 'Convert to PDF', shortLabel: 'To PDF', description: 'Convert Word, Excel, PowerPoint, images, Markdown, HTML, RTF, OpenDocument, EPUB, and email files to PDF.', moduleCode: 'C' },
  { id: 'from-pdf', label: 'Convert from PDF', shortLabel: 'From PDF', description: 'Export PDF pages to Word, Excel, PowerPoint, images, SVG, HTML, Markdown, RTF, EPUB, CSV, and JSON.', moduleCode: 'C' },
  { id: 'images', label: 'Image Conversion', shortLabel: 'Images', description: 'Compress images and convert between PNG, JPG, WEBP, SVG, and HEIC with batch ZIP downloads.', moduleCode: 'J' },
  { id: 'desktop', label: 'Desktop Suite', shortLabel: 'Desktop Suite', description: 'Web workbenches for Creator batch operations, Virtual PDF Printer, and distraction-free PDF Reader.', moduleCode: 'N' },
];

export const TOOLS_CATALOG: ToolItem[] = [
  // 1. PDF CREATE TOOLS (1-11)
  { id: 'create-pdf', number: 1, name: 'Create PDF', description: 'Convert Word, Excel, images, or multiple documents into one PDF.', category: 'create', workspace: 'to-pdf', features: ['Word to PDF', 'Excel to PDF', 'Images to PDF', 'Multiple Files'], multiple: true, iconKey: 'file-plus' },
  { id: 'write-pdf', number: 2, name: 'Write PDF', description: 'Compose letters, reports, and business offers with instant PDF export.', category: 'create', workspace: 'create-studio', features: ['Add Text', 'Letters', 'Reports', 'Offers'], iconKey: 'pen-line' },
  { id: 'camera-pdf', number: 3, name: 'Create PDF with Camera', description: 'Capture documents directly from your camera and save as PDF.', category: 'create', workspace: 'create-studio', features: ['Camera Scan', 'Document Capture', 'Image Capture'], iconKey: 'camera' },
  { id: 'straighten-scans', number: 4, name: 'Straighten Scans', description: 'Deskew tilted document scans and clean contrast before exporting.', category: 'create', workspace: 'create-studio', features: ['Auto Deskew', 'Correct Tilted Pages'], accept: 'image/*', iconKey: 'scan' },
  { id: 'webpage-to-pdf', number: 5, name: 'Webpage to PDF', description: 'Turn HTML, Markdown, or webpage content into a formatted PDF.', category: 'create', workspace: 'create-studio', features: ['URL/HTML to PDF', 'Page Conversion'], iconKey: 'globe' },
  { id: 'images-to-pdf', number: 6, name: 'Images to PDF', description: 'Combine multiple photos with custom page size, orientation, and margins.', category: 'create', workspace: 'create-studio', features: ['Multiple Images', 'Page Size', 'Orientation', 'Arrangement'], accept: 'image/*', multiple: true, popular: true, iconKey: 'images' },
  { id: 'photo-collage', number: 7, name: 'Create Photo Collage', description: 'Arrange photos into collage templates with custom captions and colors.', category: 'create', workspace: 'create-studio', features: ['Collage Templates', 'Text', 'Stickers', 'Arrangement'], accept: 'image/*', multiple: true, iconKey: 'layout-grid' },
  { id: 'create-card', number: 8, name: 'Create Card', description: 'Design greeting cards, invitations, and gift vouchers for print.', category: 'create', workspace: 'create-studio', features: ['Greeting Cards', 'Invitation Cards', 'Voucher Cards'], iconKey: 'mail' },
  { id: 'create-pdf-form', number: 9, name: 'Create PDF Form', description: 'Build fillable PDFs with text fields, checkboxes, date, and email inputs.', category: 'create', workspace: 'canvas-editor', features: ['Text Fields', 'Checkboxes', 'Input Fields'], accept: '.pdf', iconKey: 'clipboard-list' },
  { id: 'job-application', number: 10, name: 'Create PDF Job Application', description: 'Combine a formatted CV, cover letter, and PDF attachments into one file.', category: 'create', workspace: 'create-studio', features: ['CV', 'Cover Letter', 'Attachments'], accept: '.pdf', multiple: true, iconKey: 'briefcase' },
  { id: 'generate-qr', number: 11, name: 'Generate QR Code', description: 'Create crisp QR codes for URLs, Wi-Fi, vCard contacts, and payments.', category: 'create', workspace: 'create-studio', features: ['URL QR', 'Wi-Fi QR', 'Contact QR', 'Payment QR'], popular: true, iconKey: 'qr-code' },

  // 2. INVOICE TOOLS (12-17)
  { id: 'create-invoice', number: 12, name: 'Create Invoice', description: 'Calculate line items, tax, discounts, and export clean PDF invoices.', category: 'invoice', workspace: 'invoice', features: ['Customer Details', 'Products', 'Tax & Discount', 'Total Amount'], popular: true, iconKey: 'receipt' },
  { id: 'create-invoice-visual', number: 13, name: 'Create Invoice Visually', description: 'Customize Swiss, Slate, or Mono invoice templates with live preview.', category: 'invoice', workspace: 'invoice', features: ['Templates', 'Live Preview', 'Custom Design'], iconKey: 'layout-template' },
  { id: 'create-einvoice', number: 14, name: 'Create Electronic Invoice', description: 'Generate valid ZUGFeRD CII, XRechnung, and Peppol BIS 3.0 XML.', category: 'invoice', workspace: 'invoice', features: ['ZUGFeRD', 'XRechnung', 'Peppol'], iconKey: 'file-code' },
  { id: 'pdf-to-einvoice', number: 15, name: 'PDF Invoice to E-Invoice', description: 'Extract fields from a PDF invoice and export standards-compliant XML.', category: 'invoice', workspace: 'invoice', features: ['PDF Conversion', 'XML Data Extraction'], accept: '.pdf', iconKey: 'arrow-right-left' },
  { id: 'xml-to-pdf-invoice', number: 16, name: 'XML E-Invoice to PDF', description: 'Parse UBL or ZUGFeRD XML files, preview visually, and export to PDF.', category: 'invoice', workspace: 'invoice', features: ['XML Reading', 'Invoice Preview', 'PDF Export'], accept: '.xml', iconKey: 'file-spreadsheet' },
  { id: 'validate-einvoice', number: 17, name: 'Validate E-Invoice', description: 'Verify XML invoice structure, required fields, and standards compliance.', category: 'invoice', workspace: 'invoice', features: ['Validation', 'Format Checking', 'Standards'], accept: '.xml', iconKey: 'check-circle' },

  // 3. PDF EDIT TOOLS (18-29)
  { id: 'edit-pdf', number: 18, name: 'Edit PDF', description: 'Add text, images, and shapes on any PDF page and save permanently.', category: 'edit', workspace: 'canvas-editor', features: ['Add Text', 'Add Images', 'Add Shapes', 'Move & Resize'], accept: '.pdf', popular: true, iconKey: 'file-pen' },
  { id: 'annotate-pdf', number: 19, name: 'Annotate PDF', description: 'Highlight passages, add notes, comments, arrows, and freehand drawings.', category: 'edit', workspace: 'canvas-editor', features: ['Highlight', 'Comments', 'Arrows', 'Drawing'], accept: '.pdf', iconKey: 'highlighter' },
  { id: 'fill-out-pdf', number: 20, name: 'Fill Out PDF', description: 'Type into form fields, toggle checkboxes, and place signatures on PDFs.', category: 'edit', workspace: 'canvas-editor', features: ['Fill Text Fields', 'Checkboxes', 'Signatures'], accept: '.pdf', iconKey: 'pen-tool' },
  { id: 'make-fillable', number: 21, name: 'Make PDF Fillable', description: 'Insert interactive AcroForm text, date, email, and checkbox fields.', category: 'edit', workspace: 'canvas-editor', features: ['Text Fields', 'Date Fields', 'Email Fields', 'Checkboxes'], accept: '.pdf', iconKey: 'form-input' },
  { id: 'add-watermark', number: 22, name: 'Add Watermark', description: 'Stamp text or image watermarks with custom opacity, position, and angle.', category: 'edit', workspace: 'properties', features: ['Text/Image', 'Transparency', 'Position', 'Rotation'], accept: '.pdf', iconKey: 'stamp' },
  { id: 'add-page-numbers', number: 23, name: 'Add Page Numbers', description: 'Insert formatted page numbers with custom color, position, and start index.', category: 'edit', workspace: 'properties', features: ['Page Number', 'Color', 'Position', 'Format'], accept: '.pdf', iconKey: 'hash' },
  { id: 'add-header-footer', number: 24, name: 'Add Header and Footer', description: 'Add dynamic headers and footers with date, page count, and filename tokens.', category: 'edit', workspace: 'properties', features: ['Header Text', 'Footer Text', 'Date', 'File Name'], accept: '.pdf', iconKey: 'panel-top' },
  { id: 'pdf-overlay', number: 25, name: 'PDF Overlay', description: 'Layer a letterhead, stamp, or background PDF onto every page.', category: 'edit', workspace: 'merge-batch', features: ['Combine Layers', 'Background', 'Letterhead'], accept: '.pdf', multiple: true, iconKey: 'layers' },
  { id: 'crop-pdf', number: 26, name: 'Crop PDF', description: 'Trim borders and adjust page margins visually across your PDF.', category: 'edit', workspace: 'canvas-editor', features: ['Crop Pages', 'Adjust Margins', 'Remove Borders'], accept: '.pdf', iconKey: 'crop' },
  { id: 'resize-pdf', number: 27, name: 'Change PDF Page Size', description: 'Standardize pages to A4, A3, Letter, Legal, or custom millimeter sizes.', category: 'edit', workspace: 'properties', features: ['A4', 'A3', 'Letter', 'Legal', 'Custom'], accept: '.pdf', iconKey: 'maximize-2' },
  { id: 'edit-metadata', number: 28, name: 'Change Document Info', description: 'Update Title, Author, Subject, Keywords, and Creator metadata fields.', category: 'edit', workspace: 'properties', features: ['Title', 'Author', 'Subject', 'Keywords'], accept: '.pdf', iconKey: 'info' },
  { id: 'pdf-info', number: 29, name: 'PDF Info', description: 'Inspect page count, file size, PDF version, fonts, images, and dimensions.', category: 'edit', workspace: 'view-compare', features: ['Page Count', 'File Size', 'Fonts', 'Dimensions'], accept: '.pdf', iconKey: 'file-search' },

  // 4. ORGANIZE PDF TOOLS (30-44)
  { id: 'merge-pdf', number: 30, name: 'Merge PDF', description: 'Combine multiple PDF documents in any order into one single file.', category: 'organize', workspace: 'merge-batch', features: ['Multiple Files', 'Arrange Order', 'Combine'], accept: '.pdf', multiple: true, popular: true, iconKey: 'merge' },
  { id: 'assemble-pdf', number: 31, name: 'Assemble PDF', description: 'Insert, move, rotate, and combine pages visually across multiple PDFs.', category: 'organize', workspace: 'organizer', features: ['Insert Pages', 'Move Pages', 'Combine'], accept: '.pdf', multiple: true, iconKey: 'layout-list' },
  { id: 'split-pdf', number: 32, name: 'Split PDF', description: 'Split by individual pages, custom ranges, every N pages, or even/odd.', category: 'organize', workspace: 'organizer', features: ['By Pages', 'Page Range', 'Even/Odd', 'ZIP Export'], accept: '.pdf', popular: true, iconKey: 'scissors' },
  { id: 'rearrange-pages', number: 33, name: 'Rearrange PDF Pages', description: 'Reorder PDF pages visually with drag-and-drop thumbnails.', category: 'organize', workspace: 'organizer', features: ['Drag and Drop', 'Change Order'], accept: '.pdf', iconKey: 'move' },
  { id: 'remove-pages', number: 34, name: 'Remove PDF Pages', description: 'Select unwanted pages visually and export a clean document.', category: 'organize', workspace: 'organizer', features: ['Select Pages', 'Delete Pages'], accept: '.pdf', iconKey: 'trash-2' },
  { id: 'extract-pages', number: 35, name: 'Extract PDF Pages', description: 'Pick specific pages and save them into a new standalone PDF.', category: 'organize', workspace: 'organizer', features: ['Select Pages', 'Extract Selected'], accept: '.pdf', iconKey: 'file-output' },
  { id: 'rotate-pages', number: 36, name: 'Rotate PDF Pages', description: 'Rotate individual or all pages by 90°, 180°, or 270° cleanly.', category: 'organize', workspace: 'organizer', features: ['90 Degrees', '180 Degrees', '270 Degrees'], accept: '.pdf', iconKey: 'rotate-cw' },
  { id: 'pages-per-sheet', number: 37, name: 'Pages per Sheet', description: 'Place 2, 4, 9, or 16 pages on a single sheet for compact handouts.', category: 'organize', workspace: 'merge-batch', features: ['2 Pages', '4 Pages', '9 Pages', '16 Pages'], accept: '.pdf', iconKey: 'grid-2x2' },
  { id: 'print-pdf', number: 38, name: 'Print PDF', description: 'Preview pages, configure duplex notes and layout, and print cleanly.', category: 'organize', workspace: 'properties', features: ['Print Preview', 'Page Selection', 'Settings'], accept: '.pdf', iconKey: 'printer' },
  { id: 'create-booklet', number: 39, name: 'Create Booklet', description: 'Impose pages in saddle-stitch booklet order ready to fold and staple.', category: 'organize', workspace: 'merge-batch', features: ['Booklet Layout', 'Fold', 'Staple'], accept: '.pdf', iconKey: 'book-open' },
  { id: 'print-poster', number: 40, name: 'Print PDF as Poster', description: 'Tile large pages across multiple A4 sheets for wall posters.', category: 'organize', workspace: 'merge-batch', features: ['Poster Printing', 'Multi-Sheet', 'Scaling'], accept: '.pdf', iconKey: 'maximize' },
  { id: 'halve-pages', number: 41, name: 'Halve PDF Pages', description: 'Split wide spreads or A3 pages in half into sequential A4 pages.', category: 'organize', workspace: 'organizer', features: ['Divide Pages', 'A3 to A4', 'Split Layout'], accept: '.pdf', iconKey: 'columns-2' },
  { id: 'bookmark-pdf', number: 42, name: 'Bookmark PDF', description: 'Create a structured Table of Contents page and chapter bookmarks.', category: 'organize', workspace: 'properties', features: ['Add Bookmark', 'Edit Bookmark', 'TOC Page'], accept: '.pdf', iconKey: 'bookmark' },
  { id: 'extract-images', number: 43, name: 'Extract PDF Images', description: 'Render high-res page images from a PDF and download individually or ZIP.', category: 'organize', workspace: 'from-pdf', features: ['All Pages', 'Save Images', 'ZIP Export'], accept: '.pdf', iconKey: 'image-down' },
  { id: 'copy-from-pdf', number: 44, name: 'Copy from PDF', description: 'Extract text, structured tables, and images with CSV/JSON download.', category: 'organize', workspace: 'from-pdf', features: ['Copy Text', 'Extract Tables', 'CSV/JSON'], accept: '.pdf', iconKey: 'copy' },

  // 5. OPTIMIZE AND REPAIR TOOLS (45-55)
  { id: 'compress-pdf', number: 45, name: 'Compress PDF', description: 'Reduce PDF size with adjustable image quality and resolution controls.', category: 'optimize', workspace: 'optimize-color', features: ['Reduce Size', 'Resolution Control', 'Quality'], accept: '.pdf', popular: true, iconKey: 'minimize-2' },
  { id: 'pdf-grayscale', number: 46, name: 'PDF to Grayscale', description: 'Convert color documents to crisp black-and-white grayscale PDFs.', category: 'optimize', workspace: 'optimize-color', features: ['Black & White', 'Grayscale'], accept: '.pdf', iconKey: 'contrast' },
  { id: 'invert-colors', number: 47, name: 'Invert PDF Colors', description: 'Swap light backgrounds to dark mode for comfortable night reading.', category: 'optimize', workspace: 'optimize-color', features: ['Invert Colors', 'Dark Background'], accept: '.pdf', iconKey: 'moon' },
  { id: 'adjust-colors', number: 48, name: 'Adjust PDF Colors', description: 'Fine-tune brightness, contrast, and saturation across every page.', category: 'optimize', workspace: 'optimize-color', features: ['Brightness', 'Contrast', 'Saturation'], accept: '.pdf', iconKey: 'sliders' },
  { id: 'pdf-to-cmyk', number: 49, name: 'PDF to CMYK', description: 'Apply print-gamut color simulation tailored for commercial printing.', category: 'optimize', workspace: 'optimize-color', features: ['RGB to CMYK', 'Print Gamut'], accept: '.pdf', iconKey: 'palette' },
  { id: 'web-optimize', number: 50, name: 'Web Optimize PDF', description: 'Rebuild object streams for clean, fast browser loading.', category: 'optimize', workspace: 'properties', features: ['Object Streams', 'Web Loading'], accept: '.pdf', iconKey: 'zap' },
  { id: 'pdf-ocr', number: 51, name: 'PDF OCR', description: 'Extract readable text layers from PDFs and build searchable text exports.', category: 'optimize', workspace: 'optimize-color', features: ['Text Recognition', 'Searchable Export'], accept: '.pdf,image/*', iconKey: 'scan-text' },
  { id: 'repair-pdf', number: 52, name: 'Repair PDF', description: 'Recover and rebuild broken cross-reference tables cleanly.', category: 'optimize', workspace: 'properties', features: ['Recovery', 'Structure Repair'], accept: '.pdf', iconKey: 'wrench' },
  { id: 'rasterize-pdf', number: 53, name: 'Rasterize PDF', description: 'Convert pages into flattened image-based PDF pages.', category: 'optimize', workspace: 'optimize-color', features: ['Flatten Visuals', 'Image Pages'], accept: '.pdf', iconKey: 'image' },
  { id: 'flatten-pdf', number: 54, name: 'Flatten PDF', description: 'Merge form fields and annotations permanently into static page content.', category: 'optimize', workspace: 'properties', features: ['Flatten Forms', 'Permanent Content'], accept: '.pdf', iconKey: 'layers-2' },
  { id: 'pdf-to-pdfa', number: 55, name: 'PDF to PDF/A', description: 'Standardize document metadata for long-term archival storage.', category: 'optimize', workspace: 'properties', features: ['Archival Export', 'Metadata Cleanup'], accept: '.pdf', iconKey: 'archive' },

  // 6. SECURITY AND PRIVACY TOOLS (56-61)
  { id: 'protect-pdf', number: 56, name: 'Protect PDF', description: 'Encrypt documents locally with AES-256-GCM password protection.', category: 'security', workspace: 'security', features: ['AES-256 Vault', 'Password', 'Permissions'], accept: '.pdf', popular: true, iconKey: 'lock' },
  { id: 'unlock-pdf', number: 57, name: 'Unlock PDF', description: 'Decrypt authorized vault files and restore the original PDF.', category: 'security', workspace: 'security', features: ['Authorized Unlock', 'Decrypt Vault'], accept: '.dbxvault,.pdf', iconKey: 'unlock' },
  { id: 'sign-pdf', number: 58, name: 'Sign PDF', description: 'Draw, type, or upload a signature and stamp it onto any page.', category: 'security', workspace: 'canvas-editor', features: ['Draw Signature', 'Upload', 'Placement'], accept: '.pdf', popular: true, iconKey: 'signature' },
  { id: 'redact-pdf', number: 59, name: 'Redact PDF', description: 'Black out sensitive data and rasterize pages so text is permanently removed.', category: 'security', workspace: 'canvas-editor', features: ['Permanent Removal', 'Hide Info'], accept: '.pdf', iconKey: 'eye-off' },
  { id: 'remove-metadata', number: 60, name: 'Remove PDF Metadata', description: 'Strip author, dates, software tags, and hidden document properties.', category: 'security', workspace: 'properties', features: ['Remove Author', 'Remove Dates', 'Privacy'], accept: '.pdf', iconKey: 'shield-off' },
  { id: 'generate-password', number: 61, name: 'Generate Password', description: 'Create cryptographically random strong passwords with strength checks.', category: 'security', workspace: 'security', features: ['Crypto Random', 'Length', 'Symbols'], iconKey: 'key-round' },

  // 7. VIEW AND CHECK TOOLS (62-67)
  { id: 'view-pdf', number: 62, name: 'View PDF', description: 'Open and inspect PDFs with zoom, page navigation, and thumbnails.', category: 'view', workspace: 'view-compare', features: ['PDF Preview', 'Zoom', 'Navigation'], accept: '.pdf', iconKey: 'eye' },
  { id: 'compare-pdfs', number: 63, name: 'Compare PDFs', description: 'Compare two PDFs visually side-by-side with pixel and text diffs.', category: 'view', workspace: 'view-compare', features: ['Visual Diff', 'Text Comparison'], accept: '.pdf', multiple: true, iconKey: 'git-compare' },
  { id: 'search-pdfs', number: 64, name: 'Search in PDFs', description: 'Search text across multiple PDF files with case matching and snippets.', category: 'view', workspace: 'view-compare', features: ['Multi-PDF Search', 'Case Matching'], accept: '.pdf', multiple: true, iconKey: 'search' },
  { id: 'check-pdfa', number: 65, name: 'Check PDF/A', description: 'Audit metadata, fonts, encryption, and archival readiness checks.', category: 'view', workspace: 'view-compare', features: ['Compliance Check', 'Archival Audit'], accept: '.pdf', iconKey: 'shield-check' },
  { id: 'verify-signatures', number: 66, name: 'Verify PDF Signatures', description: 'Inspect PDFs for digital signature dictionaries and ByteRange markers.', category: 'view', workspace: 'view-compare', features: ['Marker Check', 'ByteRange Scan'], accept: '.pdf', iconKey: 'badge-check' },
  { id: 'viewer-preferences', number: 67, name: 'PDF Viewer Preferences', description: 'Configure opening layout, toolbar visibility, and window fit flags.', category: 'view', workspace: 'properties', features: ['Page Layout', 'Window Fit', 'Display'], accept: '.pdf', iconKey: 'settings-2' },

  // 8. CONVERT TO PDF TOOLS (68-98)
  ...([
    ['convert-to-pdf', 68, 'Convert to PDF', 'Universal converter for documents, spreadsheets, images, and text.', '*/*'],
    ['word-to-pdf', 69, 'Word to PDF', 'Convert Word documents (.docx/.doc) into clean paginated PDFs.', '.doc,.docx'],
    ['powerpoint-to-pdf', 70, 'PowerPoint to PDF', 'Extract slide text from presentations and export to PDF.', '.ppt,.pptx'],
    ['excel-to-pdf', 71, 'Excel to PDF', 'Format spreadsheet sheets and tables into readable PDF pages.', '.xls,.xlsx,.csv'],
    ['publisher-to-pdf', 72, 'Publisher to PDF', 'Inspect and convert publisher files to PDF documents.', '.pub'],
    ['to-pdf-images', 73, 'Images to PDF (Batch)', 'Batch-convert mixed image formats into one PDF file.', 'image/*'],
    ['jpg-to-pdf', 74, 'JPG to PDF', 'Turn JPEG photos into print-ready PDF documents.', '.jpg,.jpeg'],
    ['png-to-pdf', 75, 'PNG to PDF', 'Convert crisp PNG graphics and screenshots to PDF.', '.png'],
    ['webp-to-pdf', 76, 'WEBP to PDF', 'Convert modern WEBP web images directly to PDF.', '.webp'],
    ['heic-to-pdf', 77, 'HEIC to PDF', 'Convert HEIC photos into standard PDF pages where supported.', '.heic,.heif'],
    ['svg-to-pdf', 78, 'SVG to PDF', 'Rasterize vector SVG illustrations into crisp PDF pages.', '.svg'],
    ['tiff-to-pdf', 79, 'TIFF to PDF', 'Convert TIFF scans and documents into shareable PDFs.', '.tif,.tiff'],
    ['docx-to-pdf', 80, 'DOCX to PDF', 'Parse modern .docx XML content with Mammoth directly to PDF.', '.docx'],
    ['pptx-to-pdf', 81, 'PPTX to PDF', 'Parse .pptx slide text streams into a clean PDF document.', '.pptx'],
    ['xlsx-to-pdf', 82, 'XLSX to PDF', 'Convert multi-sheet .xlsx workbooks via SheetJS to PDF.', '.xlsx'],
    ['doc-to-pdf', 83, 'DOC to PDF', 'Convert legacy .doc text documents into PDF format.', '.doc'],
    ['ppt-to-pdf', 84, 'PPT to PDF', 'Convert legacy presentation files into PDF format.', '.ppt'],
    ['xls-to-pdf', 85, 'XLS to PDF', 'Convert legacy Excel .xls sheets into PDF format.', '.xls'],
    ['odt-to-pdf', 86, 'ODT to PDF', 'Extract OpenDocument Text (.odt) XML into a PDF document.', '.odt'],
    ['odg-to-pdf', 87, 'ODG to PDF', 'Convert OpenDocument Graphics (.odg) content to PDF.', '.odg'],
    ['ods-to-pdf', 88, 'ODS to PDF', 'Convert OpenDocument Spreadsheets (.ods) into PDF pages.', '.ods'],
    ['odp-to-pdf', 89, 'ODP to PDF', 'Extract OpenDocument Presentation (.odp) text into PDF.', '.odp'],
    ['text-to-pdf', 90, 'Text to PDF', 'Typeset plain .txt files cleanly into A4 or Letter PDFs.', '.txt'],
    ['rtf-to-pdf', 91, 'RTF to PDF', 'Strip RTF formatting tags and generate a clean PDF.', '.rtf'],
    ['epub-to-pdf', 92, 'EPUB to PDF', 'Unpack EPUB chapters locally and render them into PDF.', '.epub'],
    ['ps-to-pdf', 93, 'PS to PDF', 'Convert PostScript text documents to PDF.', '.ps'],
    ['markdown-to-pdf', 94, 'Markdown to PDF', 'Render Markdown headings and notes cleanly into PDF.', '.md,.markdown'],
    ['pub-to-pdf', 95, 'PUB to PDF', 'Inspect .pub files and export available content to PDF.', '.pub'],
    ['udf-to-pdf', 96, 'UDF to PDF', 'Inspect .udf document files and generate PDF output.', '.udf'],
    ['ofd-to-pdf', 97, 'OFD to PDF', 'Inspect .ofd archive files and generate PDF output.', '.ofd'],
    ['eml-to-pdf', 98, 'EML to PDF', 'Archive email headers and message bodies as clean PDFs.', '.eml'],
  ] as const).map(([id, number, name, description, accept]) => ({
    id,
    number,
    name,
    description,
    category: 'to-pdf' as const,
    workspace: 'to-pdf' as const,
    features: ['Local Conversion', 'Page Size Control', 'Auto Layout'],
    accept,
    multiple: true,
    iconKey: 'file-up',
  })),

  // 9. CONVERT FROM PDF TOOLS (99-118)
  ...([
    ['pdf-to-word', 99, 'PDF to Word', 'Export PDF text and headings into an editable Word (.doc) file.'],
    ['pdf-to-powerpoint', 100, 'PDF to PowerPoint', 'Turn each PDF page into a slide deck ZIP with HTML viewer.'],
    ['pdf-to-excel', 101, 'PDF to Excel', 'Detect rows/columns from PDF coordinates and export .xlsx workbook.'],
    ['pdf-to-images', 102, 'PDF to Images', 'Render all PDF pages to high-quality PNG images in a ZIP archive.'],
    ['pdf-to-jpg', 103, 'PDF to JPG', 'Export every page as a compact JPG image bundled in ZIP.'],
    ['pdf-to-png', 104, 'PDF to PNG', 'Export every page as lossless PNG images bundled in ZIP.'],
    ['pdf-to-svg', 105, 'PDF to SVG', 'Wrap high-resolution rendered PDF pages inside SVG containers.'],
    ['pdf-to-tiff', 106, 'PDF to TIFF', 'Export high-resolution page images formatted for archive bundles.'],
    ['pdf-to-docx', 107, 'PDF to DOCX', 'Export structured PDF prose into a Word-compatible document.'],
    ['pdf-to-pptx', 108, 'PDF to PPTX', 'Export slide images and presentation deck viewer as ZIP.'],
    ['pdf-to-xlsx', 109, 'PDF to XLSX', 'Extract page tables into separate Excel worksheet tabs.'],
    ['pdf-to-odt', 110, 'PDF to ODT', 'Export PDF content as an OpenDocument-compatible text file.'],
    ['pdf-to-ods', 111, 'PDF to ODS', 'Export extracted table rows into an OpenDocument spreadsheet.'],
    ['pdf-to-odp', 112, 'PDF to ODP', 'Export PDF pages into a slide deck archive.'],
    ['pdf-to-text', 113, 'PDF to Text', 'Extract clean plain text from every page of a PDF.'],
    ['pdf-to-rtf', 114, 'PDF to RTF', 'Convert extracted PDF content into Rich Text Format (.rtf).'],
    ['pdf-to-epub', 115, 'PDF to EPUB', 'Package PDF chapters into a real standards-compliant .epub e-book.'],
    ['pdf-to-html', 116, 'PDF to HTML', 'Export styled semantic HTML pages preserving page sections.'],
    ['pdf-to-markdown', 117, 'PDF to Markdown', 'Convert PDF text cleanly into Markdown (.md) notes.'],
    ['convert-pdf-pdfa', 118, 'PDF to PDF/A (Export)', 'Standardize PDF metadata and structure for archival storage.'],
  ] as const).map(([id, number, name, description]) => ({
    id,
    number,
    name,
    description,
    category: 'from-pdf' as const,
    workspace: (id === 'convert-pdf-pdfa' ? 'properties' : 'from-pdf') as ToolItem['workspace'],
    features: ['Local Export', 'Instant Preview', 'Download Ready'],
    accept: '.pdf',
    popular: id === 'pdf-to-jpg' || id === 'pdf-to-word' || id === 'pdf-to-excel',
    iconKey: 'file-down',
  })),

  // 10. IMAGE CONVERSION TOOLS (119-127)
  { id: 'compress-images', number: 119, name: 'Compress Images', description: 'Shrink JPG, PNG, and WEBP file sizes with quality & resize sliders.', category: 'images', workspace: 'image-tools', features: ['Quality Control', 'Max Width', 'ZIP Download'], accept: 'image/*', multiple: true, iconKey: 'minimize' },
  { id: 'png-to-jpg', number: 120, name: 'PNG to JPG', description: 'Convert PNG graphics to smaller JPG files with background fill.', category: 'images', workspace: 'image-tools', features: ['Batch Convert', 'Background Fill'], accept: '.png,image/png', multiple: true, iconKey: 'arrow-right' },
  { id: 'jpg-to-png', number: 121, name: 'JPG to PNG', description: 'Convert JPG photos into lossless PNG image files.', category: 'images', workspace: 'image-tools', features: ['Lossless PNG', 'Batch Export'], accept: '.jpg,.jpeg,image/jpeg', multiple: true, iconKey: 'arrow-right' },
  { id: 'heic-to-jpg', number: 122, name: 'HEIC to JPG', description: 'Convert HEIC images to universally supported JPG files.', category: 'images', workspace: 'image-tools', features: ['Browser Decode', 'Quality Slider'], accept: '.heic,.heif,image/*', multiple: true, iconKey: 'arrow-right' },
  { id: 'heic-to-png', number: 123, name: 'HEIC to PNG', description: 'Convert HEIC images to lossless PNG files locally.', category: 'images', workspace: 'image-tools', features: ['Browser Decode', 'Lossless PNG'], accept: '.heic,.heif,image/*', multiple: true, iconKey: 'arrow-right' },
  { id: 'webp-to-jpg', number: 124, name: 'WEBP to JPG', description: 'Turn WEBP web graphics into standard JPG files.', category: 'images', workspace: 'image-tools', features: ['Batch Convert', 'ZIP Export'], accept: '.webp,image/webp', multiple: true, iconKey: 'arrow-right' },
  { id: 'webp-to-png', number: 125, name: 'WEBP to PNG', description: 'Convert WEBP graphics into crisp lossless PNG files.', category: 'images', workspace: 'image-tools', features: ['Preserve Alpha', 'Batch Export'], accept: '.webp,image/webp', multiple: true, iconKey: 'arrow-right' },
  { id: 'svg-to-jpg', number: 126, name: 'SVG to JPG', description: 'Rasterize vector SVG artwork to high-resolution JPG images.', category: 'images', workspace: 'image-tools', features: ['Rasterize Vector', 'Custom Width'], accept: '.svg,image/svg+xml', multiple: true, iconKey: 'arrow-right' },
  { id: 'svg-to-png', number: 127, name: 'SVG to PNG', description: 'Rasterize vector SVG artwork to crisp transparent PNG images.', category: 'images', workspace: 'image-tools', features: ['Transparent PNG', 'Custom Width'], accept: '.svg,image/svg+xml', multiple: true, iconKey: 'arrow-right' },

  // 11. WINDOWS DESKTOP TOOLS (128-130)
  { id: 'desktop-creator', number: 128, name: 'DocuBox Creator Workbench', description: 'All-in-one batch PDF assembler with drag-drop queue and format profiles.', category: 'desktop', workspace: 'merge-batch', features: ['Merge', 'Split', 'Compress', 'Batch Profiles'], accept: '.pdf,image/*', multiple: true, iconKey: 'app-window' },
  { id: 'desktop-printer', number: 129, name: 'Virtual PDF Printer', description: 'Print any document, text, or image using paper, margin, and profile settings.', category: 'desktop', workspace: 'properties', features: ['Print Profiles', 'Auto Save', 'Paper Setup'], accept: '.pdf,.txt,.md,image/*', iconKey: 'printer' },
  { id: 'desktop-reader', number: 130, name: 'DocuBox Reader', description: 'Distraction-free PDF reader with light, sepia, and dark reading surfaces.', category: 'desktop', workspace: 'view-compare', features: ['Open PDF', 'Reading Modes', 'Print & Nav'], accept: '.pdf', iconKey: 'book-open-text' },
];

export function getToolById(id: string): ToolItem | undefined {
  return TOOLS_CATALOG.find((t) => t.id === id);
}

export function getCategoryMeta(id: string): ToolCategoryMeta | undefined {
  return TOOL_CATEGORIES.find((c) => c.id === id);
}
