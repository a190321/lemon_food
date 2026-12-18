// 檸檬煮食記錄 — Google Apps Script 後端
// 資料存在綁定的 Google 試算表「records」工作表
const SHEET = 'records';
const COLS = ['id','date','dish','ingredients','reaction','amount','note'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(COLS); }
  // id、date 欄設成純文字，避免試算表把 "2026-12-18" 自動轉成日期、把 id 轉成數字
  sh.getRange('A:B').setNumberFormat('@');
  return sh;
}

// 試算表裡已經被轉成 Date 的舊資料，輸出時轉回 yyyy-MM-dd
function cell_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  return String(v ?? '');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const sh = sheet_();
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const values = sh.getDataRange().getValues();
  const rows = values.slice(1).filter(r => r[0] !== '').map(r => {
    const o = {}; COLS.forEach((c, i) => o[c] = cell_(r[i], tz)); return o;
  });
  return json_(rows);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const body = JSON.parse(e.postData.contents);
    const sh = sheet_();
    const ids = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => String(r[0]));
    if (body.action === 'add') {
      const id = String(body.rec.id);
      // 前端會重送失敗的請求，同一個 id 已存在就不重複新增
      if (ids.indexOf(id) < 1) sh.appendRow(COLS.map(c => String(body.rec[c] ?? '')));
    } else if (body.action === 'delete') {
      for (let i = ids.length - 1; i >= 1; i--) {
        if (ids[i] === String(body.id)) sh.deleteRow(i + 1);
      }
    } else {
      return json_({ok: false, error: 'unknown action'});
    }
    return json_({ok: true});
  } catch (err) {
    return json_({ok: false, error: String(err)});
  } finally {
    lock.releaseLock();
  }
}
