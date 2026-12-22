import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { InvoiceData } from '../types';
import { currencySymbol, hexToRgbNorm, PAGE_SIZES_PT, uid } from './format';

export function computeInvoiceTotals(invoice: InvoiceData) {
  let subtotal = 0;
  let totalDiscount = 0;
  let totalTax = 0;

  for (const item of invoice.items) {
    const gross = item.quantity * item.unitPrice;
    const discount = gross * (item.discountPercent / 100);
    const net = gross - discount;
    const tax = net * (item.taxRate / 100);
    subtotal += gross;
    totalDiscount += discount;
    totalTax += tax;
  }

  const netSubtotal = subtotal - totalDiscount;
  const grandTotal = netSubtotal + totalTax;
  return { subtotal, totalDiscount, netSubtotal, totalTax, grandTotal };
}

export function createDefaultInvoice(): InvoiceData {
  const today = new Date();
  const due = new Date(today.getTime() + 14 * 86400000);
  return {
    id: uid('inv'),
    invoiceNumber: `INV-${today.getFullYear()}-1042`,
    issueDate: today.toISOString().slice(0, 10),
    dueDate: due.toISOString().slice(0, 10),
    currency: 'EUR',
    sellerName: 'Nordik Print Solutions GmbH',
    sellerAddress: 'Musterstraße 42, 10115 Berlin, Germany',
    sellerEmail: 'billing@nordikprint.example',
    sellerTaxId: 'DE298765432',
    sellerIban: 'DE89370400440532013000',
    buyerName: 'Metro Archive Systems Ltd.',
    buyerAddress: '18 Harbor Way, London E14 9AB, UK',
    buyerEmail: 'accounts@metroarchive.example',
    buyerTaxId: 'GB123456789',
    notes: 'Thank you for your business. Please include the invoice number on your transfer reference.',
    paymentTerms: 'Net 14 days by SEPA / Bank transfer',
    template: 'swiss',
    accentColor: '#DC2626',
    items: [
      { id: uid('li'), description: 'PDF Archiving & OCR Batch License (Annual)', quantity: 1, unitPrice: 850, taxRate: 19, discountPercent: 0 },
      { id: uid('li'), description: 'On-premise Template Design & Setup', quantity: 4, unitPrice: 120, taxRate: 19, discountPercent: 10 },
    ],
  };
}

function escapeXml(str: string): string {
  return (str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function generateEInvoiceXml(
  invoice: InvoiceData,
  standard: 'xrechnung' | 'peppol' | 'zugferd'
): string {
  const totals = computeInvoiceTotals(invoice);

  if (standard === 'zugferd') {
    // ZUGFeRD / Factur-X Cross Industry Invoice (CII) D16B
    const lines = invoice.items
      .map((item, idx) => {
        const lineTotal = item.quantity * item.unitPrice * (1 - item.discountPercent / 100);
        return `    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument><ram:LineID>${idx + 1}</ram:LineID></ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct><ram:Name>${escapeXml(item.description)}</ram:Name></ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement><ram:NetPriceProductTradePrice><ram:ChargeAmount>${item.unitPrice.toFixed(2)}</ram:ChargeAmount></ram:NetPriceProductTradePrice></ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery><ram:BilledQuantity unitCode="C62">${item.quantity}</ram:BilledQuantity></ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax><ram:TypeCode>VAT</ram:TypeCode><ram:CategoryCode>S</ram:CategoryCode><ram:RateApplicablePercent>${item.taxRate.toFixed(2)}</ram:RateApplicablePercent></ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation><ram:LineTotalAmount>${lineTotal.toFixed(2)}</ram:LineTotalAmount></ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100" xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100" xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter><ram:ID>urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:en16931</ram:ID></ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${escapeXml(invoice.invoiceNumber)}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime><udt:DateTimeString format="102">${invoice.issueDate.replace(/-/g, '')}</udt:DateTimeString></ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
${lines}
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${escapeXml(invoice.sellerName)}</ram:Name>
        <ram:PostalTradeAddress><ram:LineOne>${escapeXml(invoice.sellerAddress)}</ram:LineOne></ram:PostalTradeAddress>
        <ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${escapeXml(invoice.sellerTaxId)}</ram:ID></ram:SpecifiedTaxRegistration>
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${escapeXml(invoice.buyerName)}</ram:Name>
        <ram:PostalTradeAddress><ram:LineOne>${escapeXml(invoice.buyerAddress)}</ram:LineOne></ram:PostalTradeAddress>
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>${invoice.currency}</ram:InvoiceCurrencyCode>
      <ram:SpecifiedTradeSettlementPaymentMeans>
        <ram:TypeCode>58</ram:TypeCode>
        <ram:PayeePartyCreditorFinancialAccount><ram:IBANID>${escapeXml(invoice.sellerIban)}</ram:IBANID></ram:PayeePartyCreditorFinancialAccount>
      </ram:SpecifiedTradeSettlementPaymentMeans>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${totals.netSubtotal.toFixed(2)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${totals.netSubtotal.toFixed(2)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="${invoice.currency}">${totals.totalTax.toFixed(2)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${totals.grandTotal.toFixed(2)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${totals.grandTotal.toFixed(2)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;
  }

  // UBL 2.1 for XRechnung & Peppol BIS Billing 3.0
  const customizationId =
    standard === 'peppol'
      ? 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0'
      : 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0';

  const lines = invoice.items
    .map((item, idx) => {
      const lineTotal = item.quantity * item.unitPrice * (1 - item.discountPercent / 100);
      return `  <cac:InvoiceLine>
    <cbc:ID>${idx + 1}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="EA">${item.quantity}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${invoice.currency}">${lineTotal.toFixed(2)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Name>${escapeXml(item.description)}</cbc:Name>
      <cac:ClassifiedTaxCategory><cbc:ID>S</cbc:ID><cbc:Percent>${item.taxRate.toFixed(2)}</cbc:Percent><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="${invoice.currency}">${item.unitPrice.toFixed(2)}</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>${customizationId}</cbc:CustomizationID>
  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
  <cbc:ID>${escapeXml(invoice.invoiceNumber)}</cbc:ID>
  <cbc:IssueDate>${invoice.issueDate}</cbc:IssueDate>
  <cbc:DueDate>${invoice.dueDate}</cbc:DueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>${invoice.currency}</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyName><cbc:Name>${escapeXml(invoice.sellerName)}</cbc:Name></cac:PartyName>
      <cac:PostalAddress><cbc:StreetName>${escapeXml(invoice.sellerAddress)}</cbc:StreetName></cac:PostalAddress>
      <cac:PartyTaxScheme><cbc:CompanyID>${escapeXml(invoice.sellerTaxId)}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PartyName><cbc:Name>${escapeXml(invoice.buyerName)}</cbc:Name></cac:PartyName>
      <cac:PostalAddress><cbc:StreetName>${escapeXml(invoice.buyerAddress)}</cbc:StreetName></cac:PostalAddress>
      <cac:PartyTaxScheme><cbc:CompanyID>${escapeXml(invoice.buyerTaxId)}</cbc:CompanyID><cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme></cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingCustomerParty>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>58</cbc:PaymentMeansCode>
    <cac:PayeeFinancialAccount><cbc:ID>${escapeXml(invoice.sellerIban)}</cbc:ID></cac:PayeeFinancialAccount>
  </cac:PaymentMeans>
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${invoice.currency}">${totals.totalTax.toFixed(2)}</cbc:TaxAmount>
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${invoice.currency}">${totals.netSubtotal.toFixed(2)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${invoice.currency}">${totals.netSubtotal.toFixed(2)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${invoice.currency}">${totals.grandTotal.toFixed(2)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="${invoice.currency}">${totals.grandTotal.toFixed(2)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${lines}
</Invoice>`;
}

export function parseEInvoiceXml(xmlText: string): InvoiceData | null {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  if (doc.querySelector('parsererror')) return null;

  const getText = (selectors: string[]) => {
    for (const sel of selectors) {
      const nodes = doc.getElementsByTagName(sel);
      if (nodes.length && nodes[0].textContent?.trim()) return nodes[0].textContent.trim();
    }
    return '';
  };

  const base = createDefaultInvoice();
  const isCii = doc.documentElement.tagName.includes('CrossIndustryInvoice');
  const invNum = getText(['cbc:ID', 'ram:ID', 'ID']);
  const issue = getText(['cbc:IssueDate', 'udt:DateTimeString']);
  const formattedIssue = /^\d{8}$/.test(issue)
    ? `${issue.slice(0, 4)}-${issue.slice(4, 6)}-${issue.slice(6, 8)}`
    : issue || base.issueDate;

  const currencyRaw = getText(['cbc:DocumentCurrencyCode', 'ram:InvoiceCurrencyCode']);
  const currency = (['EUR', 'USD', 'INR', 'GBP'].includes(currencyRaw) ? currencyRaw : 'EUR') as InvoiceData['currency'];

  const payable = parseFloat(getText(['cbc:PayableAmount', 'ram:GrandTotalAmount', 'ram:DuePayableAmount'])) || 0;
  const taxAmt = parseFloat(getText(['cbc:TaxAmount', 'ram:TaxTotalAmount'])) || 0;

  const ublLines = Array.from(doc.getElementsByTagName('cac:InvoiceLine'));
  const ciiLines = Array.from(doc.getElementsByTagName('ram:IncludedSupplyChainTradeLineItem'));
  const items = (isCii ? ciiLines : ublLines).map((el, i) => {
    const pick = (tags: string[]) => {
      for (const t of tags) {
        const n = el.getElementsByTagName(t)[0];
        if (n?.textContent?.trim()) return n.textContent.trim();
      }
      return '';
    };
    return {
      id: uid(`xml_${i}`),
      description: pick(['cbc:Name', 'ram:Name']) || `Line item ${i + 1}`,
      quantity: parseFloat(pick(['cbc:InvoicedQuantity', 'ram:BilledQuantity'])) || 1,
      unitPrice: parseFloat(pick(['cbc:PriceAmount', 'ram:ChargeAmount'])) || 0,
      taxRate: parseFloat(pick(['cbc:Percent', 'ram:RateApplicablePercent'])) || 0,
      discountPercent: 0,
    };
  });

  return {
    ...base,
    invoiceNumber: invNum || base.invoiceNumber,
    issueDate: formattedIssue,
    dueDate: getText(['cbc:DueDate']) || formattedIssue,
    currency,
    sellerName: doc.getElementsByTagName(isCii ? 'ram:SellerTradeParty' : 'cac:AccountingSupplierParty')[0]?.getElementsByTagName(isCii ? 'ram:Name' : 'cbc:Name')[0]?.textContent?.trim() || base.sellerName,
    buyerName: doc.getElementsByTagName(isCii ? 'ram:BuyerTradeParty' : 'cac:AccountingCustomerParty')[0]?.getElementsByTagName(isCii ? 'ram:Name' : 'cbc:Name')[0]?.textContent?.trim() || base.buyerName,
    sellerIban: getText(['ram:IBANID']) || base.sellerIban,
    items: items.length
      ? items
      : [{ id: uid('li'), description: 'Imported E-Invoice Total', quantity: 1, unitPrice: Math.max(0, payable - taxAmt), taxRate: payable > taxAmt && taxAmt > 0 ? Math.round((taxAmt / (payable - taxAmt)) * 100) : 0, discountPercent: 0 }],
  };
}

export interface ValidationIssue {
  rule: string;
  severity: 'pass' | 'warn' | 'fail';
  detail: string;
}

export function validateEInvoiceXml(xmlText: string): { format: string; issues: ValidationIssue[]; valid: boolean } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) {
    return {
      format: 'Unknown',
      valid: false,
      issues: [{ rule: 'XML Syntax', severity: 'fail', detail: 'Document is not well-formed XML.' }],
    };
  }

  const root = doc.documentElement.tagName;
  const isCii = root.includes('CrossIndustryInvoice');
  const isUbl = root === 'Invoice' || root.endsWith(':Invoice');
  const format = isCii ? 'ZUGFeRD / Factur-X (CII)' : isUbl ? 'UBL 2.1 (XRechnung / Peppol)' : root;
  const issues: ValidationIssue[] = [];

  const checkTag = (rule: string, tags: string[], required = true) => {
    const found = tags.some((t) => doc.getElementsByTagName(t)[0]?.textContent?.trim());
    if (found) issues.push({ rule, severity: 'pass', detail: 'Present and non-empty.' });
    else issues.push({ rule, severity: required ? 'fail' : 'warn', detail: `Missing expected element (${tags[0]}).` });
  };

  issues.push({ rule: 'XML Well-Formedness', severity: 'pass', detail: `Root element <${root}> parsed cleanly.` });
  checkTag('Invoice Standard Profile', ['cbc:CustomizationID', 'ram:GuidelineSpecifiedDocumentContextParameter']);
  checkTag('Invoice Number (BT-1)', ['cbc:ID', 'ram:ID']);
  checkTag('Issue Date (BT-2)', ['cbc:IssueDate', 'udt:DateTimeString']);
  checkTag('Currency Code (BT-5)', ['cbc:DocumentCurrencyCode', 'ram:InvoiceCurrencyCode']);
  checkTag('Seller Party (BG-4)', ['cac:AccountingSupplierParty', 'ram:SellerTradeParty']);
  checkTag('Buyer Party (BG-7)', ['cac:AccountingCustomerParty', 'ram:BuyerTradeParty']);
  checkTag('Monetary Totals (BG-22)', ['cac:LegalMonetaryTotal', 'ram:SpecifiedTradeSettlementHeaderMonetarySummation']);
  checkTag('Line Items (BG-25)', ['cac:InvoiceLine', 'ram:IncludedSupplyChainTradeLineItem']);
  checkTag('Payment Means / IBAN', ['ram:IBANID', 'cac:PayeeFinancialAccount'], false);

  const valid = !issues.some((i) => i.severity === 'fail');
  return { format, issues, valid };
}

export function extractInvoiceHeuristicsFromText(text: string): InvoiceData {
  const base = createDefaultInvoice();
  const invMatch = text.match(/(?:invoice\s*(?:no|number|#)?[:\s]+)([A-Z0-9\-\/]+)/i);
  const dateMatch = text.match(/(\d{4}-\d{2}-\d{2})/);
  const totalMatch = text.match(/(?:total\s*(?:amount)?[:\s]+)[€$₹£]?\s*([\d,]+\.\d{2})/i);
  const taxMatch = text.match(/(?:tax\s*(?:rate)?[:\s]+)(\d{1,2})%/i);
  const supplierMatch = text.match(/(?:supplier|seller|from)[:\s]+(.+)/i);
  const buyerMatch = text.match(/(?:customer|buyer|bill to)[:\s]+(.+)/i);

  const total = totalMatch ? parseFloat(totalMatch[1].replace(/,/g, '')) : 0;
  const taxRate = taxMatch ? parseFloat(taxMatch[1]) : 19;
  const net = total > 0 ? total / (1 + taxRate / 100) : 0;

  return {
    ...base,
    invoiceNumber: invMatch?.[1] || base.invoiceNumber,
    issueDate: dateMatch?.[1] || base.issueDate,
    sellerName: supplierMatch?.[1]?.trim().slice(0, 60) || base.sellerName,
    buyerName: buyerMatch?.[1]?.trim().slice(0, 60) || base.buyerName,
    items: total > 0
      ? [{ id: uid('ext'), description: 'Extracted Invoice Line', quantity: 1, unitPrice: Number(net.toFixed(2)), taxRate, discountPercent: 0 }]
      : base.items,
  };
}

export async function renderInvoiceToPdf(invoice: InvoiceData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);
  const [width, height] = PAGE_SIZES_PT.A4;
  const page = doc.addPage([width, height]);
  const accent = hexToRgbNorm(invoice.accentColor || '#DC2626');
  const sym = currencySymbol(invoice.currency);
  const totals = computeInvoiceTotals(invoice);
  const safe = (s: string) => (s || '').replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');

  if (invoice.template === 'slate') {
    page.drawRectangle({ x: 0, y: height - 125, width, height: 125, color: rgb(0.08, 0.11, 0.16) });
    page.drawText('INVOICE', { x: 48, y: height - 56, size: 28, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText(safe(invoice.invoiceNumber), { x: 48, y: height - 80, size: 12, font: fontReg, color: rgb(0.75, 0.79, 0.85) });
    page.drawText(safe(invoice.sellerName), { x: width - 48 - fontBold.widthOfTextAtSize(safe(invoice.sellerName), 13), y: height - 54, size: 13, font: fontBold, color: rgb(1, 1, 1) });
    page.drawText(safe(invoice.sellerEmail), { x: width - 48 - fontReg.widthOfTextAtSize(safe(invoice.sellerEmail), 9.5), y: height - 72, size: 9.5, font: fontReg, color: rgb(0.75, 0.79, 0.85) });
  } else {
    page.drawRectangle({ x: 0, y: height - 6, width, height: 6, color: invoice.template === 'mono' ? rgb(0.1, 0.1, 0.1) : rgb(accent.r, accent.g, accent.b) });
    page.drawText(safe(invoice.sellerName), { x: 48, y: height - 52, size: 17, font: fontBold, color: rgb(0.08, 0.1, 0.14) });
    page.drawText('INVOICE', { x: width - 160, y: height - 52, size: 22, font: fontBold, color: invoice.template === 'mono' ? rgb(0.1, 0.1, 0.1) : rgb(accent.r, accent.g, accent.b) });
    page.drawText(safe(invoice.sellerAddress), { x: 48, y: height - 72, size: 9.5, font: fontReg, color: rgb(0.4, 0.44, 0.5) });
    page.drawText(`Tax ID: ${safe(invoice.sellerTaxId)}`, { x: 48, y: height - 86, size: 9, font: fontReg, color: rgb(0.4, 0.44, 0.5) });
    page.drawText(`#${safe(invoice.invoiceNumber)}`, { x: width - 160, y: height - 72, size: 10.5, font: fontBold, color: rgb(0.2, 0.23, 0.28) });
  }

  // Buyer & dates block
  const infoY = height - 156;
  page.drawText('Bill To', { x: 48, y: infoY, size: 9, font: fontBold, color: rgb(0.45, 0.49, 0.56) });
  page.drawText(safe(invoice.buyerName), { x: 48, y: infoY - 16, size: 12, font: fontBold, color: rgb(0.1, 0.12, 0.16) });
  page.drawText(safe(invoice.buyerAddress), { x: 48, y: infoY - 32, size: 9.5, font: fontReg, color: rgb(0.32, 0.36, 0.42) });
  if (invoice.buyerTaxId) {
    page.drawText(`Tax ID: ${safe(invoice.buyerTaxId)}`, { x: 48, y: infoY - 46, size: 9, font: fontReg, color: rgb(0.4, 0.44, 0.5) });
  }

  const metaX = width - 210;
  page.drawText('Issue Date', { x: metaX, y: infoY, size: 9, font: fontBold, color: rgb(0.45, 0.49, 0.56) });
  page.drawText(invoice.issueDate, { x: metaX + 80, y: infoY, size: 9.5, font: fontReg, color: rgb(0.15, 0.18, 0.23) });
  page.drawText('Due Date', { x: metaX, y: infoY - 18, size: 9, font: fontBold, color: rgb(0.45, 0.49, 0.56) });
  page.drawText(invoice.dueDate, { x: metaX + 80, y: infoY - 18, size: 9.5, font: fontReg, color: rgb(0.15, 0.18, 0.23) });
  page.drawText('Currency', { x: metaX, y: infoY - 36, size: 9, font: fontBold, color: rgb(0.45, 0.49, 0.56) });
  page.drawText(invoice.currency, { x: metaX + 80, y: infoY - 36, size: 9.5, font: fontReg, color: rgb(0.15, 0.18, 0.23) });

  // Line items table
  let y = infoY - 90;
  page.drawRectangle({ x: 48, y: y - 22, width: width - 96, height: 24, color: rgb(0.95, 0.96, 0.97) });
  page.drawText('Description', { x: 56, y: y - 14, size: 9, font: fontBold, color: rgb(0.25, 0.28, 0.34) });
  page.drawText('Qty', { x: 306, y: y - 14, size: 9, font: fontBold, color: rgb(0.25, 0.28, 0.34) });
  page.drawText('Price', { x: 354, y: y - 14, size: 9, font: fontBold, color: rgb(0.25, 0.28, 0.34) });
  page.drawText('Disc.', { x: 416, y: y - 14, size: 9, font: fontBold, color: rgb(0.25, 0.28, 0.34) });
  page.drawText('Tax', { x: 454, y: y - 14, size: 9, font: fontBold, color: rgb(0.25, 0.28, 0.34) });
  page.drawText('Amount', { x: 492, y: y - 14, size: 9, font: fontBold, color: rgb(0.25, 0.28, 0.34) });
  y -= 26;

  for (const item of invoice.items) {
    const lineNet = item.quantity * item.unitPrice * (1 - item.discountPercent / 100);
    page.drawLine({ start: { x: 48, y: y - 22 }, end: { x: width - 48, y: y - 22 }, thickness: 0.6, color: rgb(0.89, 0.9, 0.93) });
    page.drawText(safe(item.description).slice(0, 44), { x: 56, y: y - 13, size: 9.5, font: fontReg, color: rgb(0.15, 0.18, 0.23) });
    page.drawText(String(item.quantity), { x: 306, y: y - 13, size: 9.5, font: fontReg, color: rgb(0.25, 0.28, 0.34) });
    page.drawText(`${sym}${item.unitPrice.toFixed(2)}`, { x: 354, y: y - 13, size: 9.2, font: fontReg, color: rgb(0.25, 0.28, 0.34) });
    page.drawText(`${item.discountPercent}%`, { x: 416, y: y - 13, size: 9.2, font: fontReg, color: rgb(0.25, 0.28, 0.34) });
    page.drawText(`${item.taxRate}%`, { x: 454, y: y - 13, size: 9.2, font: fontReg, color: rgb(0.25, 0.28, 0.34) });
    page.drawText(`${sym}${lineNet.toFixed(2)}`, { x: 492, y: y - 13, size: 9.5, font: fontBold, color: rgb(0.12, 0.15, 0.2) });
    y -= 28;
    if (y < 180) break;
  }

  // Totals block
  y -= 18;
  const tx = width - 230;
  const drawTotalRow = (label: string, val: string, bold = false) => {
    page.drawText(label, { x: tx, y, size: bold ? 11.5 : 9.5, font: bold ? fontBold : fontReg, color: rgb(0.25, 0.28, 0.34) });
    const vw = (bold ? fontBold : fontReg).widthOfTextAtSize(val, bold ? 11.5 : 9.5);
    page.drawText(val, { x: width - 48 - vw, y, size: bold ? 11.5 : 9.5, font: bold ? fontBold : fontReg, color: bold ? rgb(0.08, 0.1, 0.14) : rgb(0.2, 0.23, 0.28) });
    y -= bold ? 22 : 17;
  };
  drawTotalRow('Subtotal', `${sym}${totals.subtotal.toFixed(2)}`);
  if (totals.totalDiscount > 0) drawTotalRow('Discount', `-${sym}${totals.totalDiscount.toFixed(2)}`);
  drawTotalRow('Tax Total', `${sym}${totals.totalTax.toFixed(2)}`);
  page.drawLine({ start: { x: tx, y: y + 8 }, end: { x: width - 48, y: y + 8 }, thickness: 1, color: rgb(0.8, 0.82, 0.86) });
  y -= 6;
  drawTotalRow('Total Due', `${sym}${totals.grandTotal.toFixed(2)}`, true);

  // Payment details & footer
  page.drawText(`Payment Terms: ${safe(invoice.paymentTerms)}`, { x: 48, y: 112, size: 9, font: fontBold, color: rgb(0.3, 0.34, 0.4) });
  if (invoice.sellerIban) {
    page.drawText(`IBAN / Bank: ${safe(invoice.sellerIban)}`, { x: 48, y: 96, size: 9, font: fontReg, color: rgb(0.4, 0.44, 0.5) });
  }
  page.drawText(safe(invoice.notes).slice(0, 115), { x: 48, y: 68, size: 9, font: fontReg, color: rgb(0.45, 0.49, 0.56) });

  doc.setTitle(`Invoice ${invoice.invoiceNumber}`);
  doc.setAuthor(invoice.sellerName);
  return doc.save();
}
