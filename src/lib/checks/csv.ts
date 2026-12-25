import type {Report} from './excel';

export function inspectCsv(bytes:Uint8Array):Report {
  if (bytes.length > 5*1024*1024) throw Error('CSVは5MBまでです。');
  let text='', encoding='UTF-8';
  try { text = new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
  catch {
    try { text = new TextDecoder('shift_jis',{fatal:true}).decode(bytes); encoding='Shift_JIS'; }
    catch { throw Error('文字コードを判定できません。UTF-8のCSVで保存し直してください。'); }
  }
  if (!text.trim() || text.includes('\0')) throw Error('空ファイルまたは対象外の形式です。');
  const details:string[] = [];
  let issues=0, line=1, start=1, records=0, width=0, cols=1, quoted=false, closed=false, fresh=true;
  let header='', duplicate=false, empty=false;
  const headers=new Set<string>();
  function warn(msg:string) {
    issues++;
    if (details.length<30) details.push(start+'行目　'+msg);
  }
  function field() {
    if (records===0) {
      if (!header.trim()) empty=true;
      else if (headers.has(header.trim())) duplicate=true;
      headers.add(header.trim());
    }
    header=''; fresh=true; closed=false;
  }
  function finish() {
    field();
    if (!records) {
      width=cols;
      if (empty) warn('空の見出しがあります');
      if (duplicate) warn('同じ見出しが複数あります');
      if (width===1) warn('見出しが1列です。カンマ区切りか確認してください');
    } else if (cols!==width) warn('見出しは'+width+'列、このレコードは'+cols+'列です');
    records++; cols=1;
  }
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if (c==='\n'||c==='\r'){
      if (c==='\r' && text[i+1]==='\n') i++;
      if (!quoted) { finish(); start=line+1; }
      else if (!records) header+='\n';
      line++; continue;
    }
    if (quoted) {
      if (c==='"' && text[i+1]==='"') { i++; if (!records) header+='"'; }
      else if (c==='"') { quoted=false; closed=true; }
      else if (!records) header+=c;
      continue;
    }
    if (c===',') {
      field();
      if (++cols>10000) throw Error('1行の列数が10,000を超えています。');
      continue;
    }
    if (closed) { warn('引用符を閉じた後に余分な文字があります'); closed=false; }
    if (c==='"' && fresh) quoted=true;
    else if (c==='"') warn('項目の途中に引用符があります');
    else if (!records) header+=c;
    fresh=false;
  }
  if (quoted) warn('引用符が閉じていません。以降の行は同じ項目として読み取られています');
  if (quoted || !/[\r\n]$/.test(text)) finish();
  if (records===1) warn('見出し以外のデータ行がありません');
  return {title:issues ? '確認が必要な箇所があります' : '検査した形式に問題は見つかりません',
    stats:['文字コード候補 '+encoding,'見出し '+width+'列','データ '+(records-1)+'件','確認 '+issues+'件'],details,
    advice:'行番号はレコードの開始行です。カンマや改行を含む項目は二重引用符で囲み、項目内の二重引用符は2つ重ねます。取込先固有の必須項目や型は別途確認してください。'};
}
