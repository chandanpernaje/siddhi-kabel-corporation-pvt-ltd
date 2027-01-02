// Zero-dependency OOXML (.xlsx) generator for final quotation downloads.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let j = 0; j < 8; j += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colLetter(index) {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function cellStr(colIdx, rowNum, value, styleId = 0) {
  const ref = `${colLetter(colIdx)}${rowNum}`;
  return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function cellNum(colIdx, rowNum, value, styleId = 0, formula = null) {
  const ref = `${colLetter(colIdx)}${rowNum}`;
  const num = Number.isFinite(Number(value)) ? Number(value) : 0;
  const fTag = formula ? `<f>${escapeXml(formula)}</f>` : '';
  return `<c r="${ref}" t="n" s="${styleId}">${fTag}<v>${num}</v></c>`;
}

function buildZip(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = typeof file.content === 'string' ? encoder.encode(file.content) : file.content;
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    // Local File Header (30 bytes + name)
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE (no compression)
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5d85, true); // valid DOS date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    // Central Directory Header (46 bytes + name)
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8
    cv.setUint16(10, 0, true); // STORE
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5d85, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + endRecord.length;
  const result = new Uint8Array(totalSize);
  let pos = 0;
  for (const part of localParts) {
    result.set(part, pos);
    pos += part.length;
  }
  for (const part of centralParts) {
    result.set(part, pos);
    pos += part.length;
  }
  result.set(endRecord, pos);
  return result;
}

export function buildQuotationXlsxBytes({
  quote,
  companyInfo,
  customerName,
  customerGst,
  contactName,
  contactPhone,
  customerAddress
}) {
  const items = Array.isArray(quote?.items) ? quote.items : [];
  let subtotal = 0;
  const computedItems = items.map((item, idx) => {
    const price = Number(item.price || 0);
    const qty = Math.max(0, Number(item.req ?? 1));
    const lineTotal = Number((price * qty).toFixed(2));
    subtotal += lineTotal;
    return {
      slNo: idx + 1,
      partNo: String(item.partNo || ''),
      description: String(item.description || ''),
      quantity: qty,
      price: Number(price.toFixed(2)),
      lineTotal,
      details: String(item.details || '')
    };
  });

  subtotal = Number(subtotal.toFixed(2));
  const gstAmount = Number((subtotal * 0.18).toFixed(2));
  const rawTotal = subtotal + gstAmount;
  const grandTotal = Math.round(rawTotal);
  const roundOff = Number((grandTotal - rawTotal).toFixed(2));

  const sellerName = companyInfo?.name || 'Siddhi Kabel Corporation Pvt Ltd';
  const sellerAddress =
    typeof companyInfo?.address === 'object' ? companyInfo.address?.full : companyInfo?.address || '';
  const sellerGstin = companyInfo?.gstin || '29AAKCS4821B1Z4';
  const sellerPhone = companyInfo?.phones?.[0] || '9886058511';

  const rowsXml = [];
  let r = 1;

  // Header Banner
  rowsXml.push(
    `<row r="${r}" ht="26" customHeight="1">${cellStr(0, r, `${sellerName} — QUOTATION`, 1)}</row>`
  );
  r += 1;
  rowsXml.push(
    `<row r="${r}">${cellStr(0, r, `${sellerAddress} | GSTIN: ${sellerGstin} | Ph: +91 ${sellerPhone}`, 0)}</row>`
  );
  r += 2;

  // Quotation Metadata
  const metaRows = [
    ['Quotation No', `${quote?.quotationNo || ''} (Rev ${quote?.revision || 1})`, 'Quotation Date', quote?.quotationDate || ''],
    ['Company', customerName || '', 'GSTIN', customerGst || ''],
    ['Contact Person', contactName || '', 'Phone', contactPhone || ''],
    ['Delivery Address', customerAddress || '', 'Payment Terms', quote?.payment || ''],
    ['Products Brand', quote?.productsBrand || '', 'Other Terms', quote?.otherTerms || '']
  ];

  for (const [l1, v1, l2, v2] of metaRows) {
    rowsXml.push(
      `<row r="${r}">${cellStr(0, r, l1, 5)}${cellStr(1, r, v1, 0)}${cellStr(2, r, '', 0)}${cellStr(3, r, l2, 5)}${cellStr(4, r, v2, 0)}</row>`
    );
    r += 1;
  }
  r += 1;

  // Table Headers: SL No, Part No, Description, Qty, Price, Amount, Details
  const headerRowNum = r;
  rowsXml.push(
    `<row r="${headerRowNum}" ht="24" customHeight="1">` +
      cellStr(0, headerRowNum, 'SL No', 2) +
      cellStr(1, headerRowNum, 'Part No', 2) +
      cellStr(2, headerRowNum, 'Description', 2) +
      cellStr(3, headerRowNum, 'Qty', 2) +
      cellStr(4, headerRowNum, 'Price (INR)', 2) +
      cellStr(5, headerRowNum, 'Amount (INR)', 2) +
      cellStr(6, headerRowNum, 'Details', 2) +
      `</row>`
  );
  r += 1;

  const firstItemRow = r;
  for (const row of computedItems) {
    rowsXml.push(
      `<row r="${r}">` +
        cellNum(0, r, row.slNo, 8) +
        cellStr(1, r, row.partNo, 3) +
        cellStr(2, r, row.description, 3) +
        cellNum(3, r, row.quantity, 8) +
        cellNum(4, r, row.price, 4) +
        cellNum(5, r, row.lineTotal, 4, `ROUND(D${r}*E${r},2)`) +
        cellStr(6, r, row.details, 3) +
        `</row>`
    );
    r += 1;
  }
  const lastItemRow = Math.max(firstItemRow, r - 1);

  r += 1;
  const subtotalRow = r;
  rowsXml.push(
    `<row r="${subtotalRow}">` +
      cellStr(4, subtotalRow, 'Subtotal', 5) +
      cellNum(
        5,
        subtotalRow,
        subtotal,
        4,
        computedItems.length > 0 ? `SUM(F${firstItemRow}:F${lastItemRow})` : null
      ) +
      `</row>`
  );
  r += 1;

  const gstRow = r;
  rowsXml.push(
    `<row r="${gstRow}">` +
      cellStr(4, gstRow, 'GST (18%)', 5) +
      cellNum(5, gstRow, gstAmount, 4, `ROUND(F${subtotalRow}*0.18,2)`) +
      `</row>`
  );
  r += 1;

  const roundRow = r;
  rowsXml.push(
    `<row r="${roundRow}">` +
      cellStr(4, roundRow, 'Round Off', 5) +
      cellNum(5, roundRow, roundOff, 4, `ROUND(F${subtotalRow}+F${gstRow},0)-(F${subtotalRow}+F${gstRow})`) +
      `</row>`
  );
  r += 1;

  const grandRow = r;
  rowsXml.push(
    `<row r="${grandRow}" ht="24" customHeight="1">` +
      cellStr(4, grandRow, 'Grand Total (INR)', 7) +
      cellNum(5, grandRow, grandTotal, 6, `ROUND(F${subtotalRow}+F${gstRow},0)`) +
      `</row>`
  );

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="10" customWidth="1"/>
    <col min="2" max="2" width="20" customWidth="1"/>
    <col min="3" max="3" width="54" customWidth="1"/>
    <col min="4" max="4" width="12" customWidth="1"/>
    <col min="5" max="5" width="16" customWidth="1"/>
    <col min="6" max="6" width="20" customWidth="1"/>
    <col min="7" max="7" width="36" customWidth="1"/>
  </cols>
  <sheetData>
    ${rowsXml.join('\n    ')}
  </sheetData>
  <mergeCells count="2">
    <mergeCell ref="A1:G1"/>
    <mergeCell ref="A2:G2"/>
  </mergeCells>
  <pageSetup orientation="landscape" paperSize="9"/>
</worksheet>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="#,##0.00"/>
  </numFmts>
  <fonts count="4">
    <font><sz val="10"/><name val="Calibri"/><color rgb="FF1E293B"/></font>
    <font><b/><sz val="14"/><name val="Calibri"/><color rgb="FF0F172A"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FF0F172A"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1D4ED8"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="9">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Quotation" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  return buildZip([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: rootRelsXml },
    { name: 'xl/workbook.xml', content: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRelsXml },
    { name: 'xl/styles.xml', content: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', content: sheetXml }
  ]);
}

export function downloadQuotationXlsx(params) {
  const bytes = buildQuotationXlsxBytes(params);
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const safeNo = String(params?.quote?.quotationNo || 'Quotation')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const rev = params?.quote?.revision || 1;
  const filename = `${safeNo || 'Quotation'}_Rev${rev}.xlsx`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
