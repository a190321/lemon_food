// 檸檬煮食記錄 — Google Apps Script 後端
// 資料存在綁定的 Google 試算表「records」工作表
const SHEET = 'records';
const COLS = ['id','date','dish','ingredients','reaction','amount','note'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(COLS); }
  return sh;
}

function doGet(e) {
  const sh = sheet_();
  const values = sh.getDataRange().getValues();
  const rows = values.slice(1).filter(r => r[0] !== '').map(r => {
    const o = {}; COLS.forEach((c, i) => o[c] = String(r[i] ?? '')); return o;
  });
  return ContentService.createTextOutput(JSON.stringify(rows))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  const sh = sheet_();
  if (body.action === 'add') {
    sh.appendRow(COLS.map(c => body.rec[c] ?? ''));
  } else if (body.action === 'delete') {
    const values = sh.getDataRange().getValues();
    for (let i = values.length - 1; i >= 1; i--) {
      if (String(values[i][0]) === String(body.id)) sh.deleteRow(i + 1);
    }
  }
  return ContentService.createTextOutput(JSON.stringify({ok: true}))
    .setMimeType(ContentService.MimeType.JSON);
}
