// Automatic document check: compares what the member typed with the text read from the document photos.
// The text is read in the member's browser, so this is a first filter only; staff can still revoke any automatic approval.

export type Claim = { name: string; dob: string; docNo: string; docType: string; country: string; address?: Record<string, string> | null };
export type Report = {
  ok: boolean; aadhaar: boolean; chars: number;
  name: boolean; dob: boolean; doc_no: boolean; expiry: "ok" | "expired" | "unknown"; address: boolean | null;
  mrz: null | { valid: boolean; type: string; country: string; doc_no: string; dob: string; expiry: string; surname: string; given: string };
  why: string[];
};

const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const plain = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
// letters/digits OCR often mixes up
const conf = (s: string) => s.replace(/O|Q|D/g, "0").replace(/[IL|]/g, "1").replace(/S/g, "5").replace(/B/g, "8").replace(/Z/g, "2").replace(/G/g, "6");

function lev(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); best = Math.min(best, cur[j]); }
    if (best > max) return max + 1; prev = cur;
  }
  return prev[b.length];
}

// ---- MRZ (passports and many ID cards) ----
const mrzVal = (c: string) => c === "<" ? 0 : /\d/.test(c) ? +c : c.charCodeAt(0) - 55;
const chk = (s: string) => String([...s].reduce((a, c, i) => a + mrzVal(c) * [7, 3, 1][i % 3], 0) % 10);
const okD = (field: string, d: string) => /^[0-9A-Z<]+$/.test(field) && chk(field) === d;
const fixDigits = (s: string) => s.replace(/O/g, "0").replace(/I/g, "1").replace(/S/g, "5").replace(/B/g, "8").replace(/Z/g, "2");
function mrzLines(text: string) {
  return plain(text).split(/\n/).map(l => l.replace(/\s+/g, "").replace(/[«‹(\[{]/g, "<").replace(/[^A-Z0-9<]/g, "")).filter(l => l.length >= 28 && (l.match(/</g) || []).length >= 2);
}
function names(f: string) { const [s, g = ""] = f.split("<<"); return { surname: s.replace(/<+/g, " ").trim(), given: g.replace(/<+/g, " ").trim() }; }
function parseMrz(text: string): Report["mrz"] {
  const L = mrzLines(text);
  for (let i = 0; i < L.length; i++) {
    const a = L[i], b = L[i + 1] || "", c = L[i + 2] || "";
    // TD1: three lines of 30 (ID cards)
    if (a.length >= 30 && b.length >= 30 && c.length >= 28 && /^[ACI]/.test(a)) {
      const l1 = a.slice(0, 30), l2 = fixDigits(b.slice(0, 30));
      const doc = l1.slice(5, 14), dob = l2.slice(0, 6), exp = l2.slice(8, 14);
      const valid = okD(doc, l1[14]) && okD(dob, l2[6]) && okD(exp, l2[14]);
      return { valid, type: "TD1", country: l1.slice(2, 5).replace(/</g, ""), doc_no: doc.replace(/</g, ""), dob, expiry: exp, ...names(c.slice(0, 30)) };
    }
    // TD3 (passport, 2 x 44) and TD2 (2 x 36)
    if (a.length >= 36 && b.length >= 36 && /^[PACIV]/.test(a)) {
      const l2 = b.slice(0, 13) + fixDigits(b.slice(13, 28)) + b.slice(28);
      const doc = l2.slice(0, 9), dob = l2.slice(13, 19), exp = l2.slice(21, 27);
      const valid = okD(doc, l2[9]) && okD(dob, l2[19]) && okD(exp, l2[27]);
      return { valid, type: a.length >= 44 ? "TD3" : "TD2", country: a.slice(2, 5).replace(/</g, ""), doc_no: doc.replace(/</g, ""), dob, expiry: exp, ...names(a.slice(5)) };
    }
  }
  return null;
}
const yymmdd = (iso: string) => iso.slice(2, 4) + iso.slice(5, 7) + iso.slice(8, 10);
function mrzDate(s: string, future: boolean) { // YYMMDD -> YYYY-MM-DD
  if (!/^\d{6}$/.test(s)) return null;
  const yy = +s.slice(0, 2), now = new Date().getUTCFullYear() % 100;
  const y = future ? 2000 + yy : (yy > now ? 1900 + yy : 2000 + yy);
  return `${y}-${s.slice(2, 4)}-${s.slice(4, 6)}`;
}

// all dates written in the text, as YYYY-MM-DD
function datesIn(t: string) {
  const out: string[] = [], add = (y: number, m: number, d: number) => { if (y > 1900 && y < 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) out.push(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`); };
  for (const m of t.matchAll(/(\d{1,2})\s?[./-]\s?(\d{1,2})\s?[./-]\s?(\d{4})/g)) { add(+m[3], +m[2], +m[1]); add(+m[3], +m[1], +m[2]); }
  for (const m of t.matchAll(/(\d{4})\s?[./-]\s?(\d{1,2})\s?[./-]\s?(\d{1,2})/g)) add(+m[1], +m[2], +m[3]);
  for (const m of t.matchAll(/(\d{1,2})\s?[ ./-]?\s?([A-Z]{3})[A-Z]*\s?[ ./-]?\s?(\d{4})/g)) { const mi = MON.indexOf(m[2]); if (mi >= 0) add(+m[3], mi + 1, +m[1]); }
  return out;
}

export function check(c: Claim, front: string, back: string): Report {
  const raw = `${front || ""}\n${back || ""}`, T = plain(raw), why: string[] = [];
  const chars = T.replace(/[^A-Z0-9]/g, "").length;
  const aadhaar = /AADHAAR|AADHAR|UIDAI|UNIQUE\s*IDENTIFICATION\s*AUTHORITY|आधार/.test(T) || /\b\d{4}\s\d{4}\s\d{4}\b/.test(T) && /GOVERNMENT\s*OF\s*INDIA|GOVT\.?\s*OF\s*INDIA/.test(T);
  const mrz = parseMrz(raw);
  const words = T.split(/[^A-Z]+/).filter(w => w.length >= 2);
  const mrzName = mrz ? `${mrz.surname} ${mrz.given}`.split(" ") : [];

  // name: every part of the typed name must be on the document (one letter of OCR error allowed in long parts)
  const parts = plain(c.name).split(/[^A-Z]+/).filter(w => w.length >= 2);
  const found = (p: string) => [...words, ...mrzName].some(w => w === p || (p.length >= 5 && lev(w, p, 1) <= 1));
  const name = parts.length >= 2 && parts.every(found);
  if (!name) why.push("name not found on the document");

  // date of birth in any common layout
  const dates = datesIn(T);
  const dob = (!mrz || !mrz.valid || mrz.dob === yymmdd(c.dob)) && (dates.includes(c.dob) || (!!mrz && mrz.valid && mrz.dob === yymmdd(c.dob)) ||
    conf(T.replace(/[^A-Z0-9]/g, "")).includes(conf(c.dob.slice(8, 10) + MON[+c.dob.slice(5, 7) - 1] + c.dob.slice(0, 4))));
  if (!dob) why.push("date of birth not found on the document");

  // document number, ignoring spaces and look-alike characters
  const no = plain(c.docNo).replace(/[^A-Z0-9]/g, "");
  const doc_no = no.length >= 5 && (conf(T.replace(/[^A-Z0-9]/g, "")).includes(conf(no)) || (!!mrz && conf(mrz.doc_no) === conf(no.slice(0, 9))));
  if (!doc_no) why.push("document number not found on the document");

  // expiry
  const today = new Date().toISOString().slice(0, 10);
  let expiry: Report["expiry"] = "unknown";
  if (mrz && mrz.valid) { const e = mrzDate(mrz.expiry, true); expiry = e && e >= today ? "ok" : "expired"; }
  else if (dates.length) { const last = dates.filter(d => d !== c.dob).sort().pop(); if (last) expiry = last >= today ? "ok" : "expired"; }
  if (expiry === "expired") why.push("document looks expired");
  if (expiry === "unknown") why.push("expiry date not found");

  if (mrz && !mrz.valid) why.push("machine-readable zone failed its check digits");
  if (mrz && /^IND$/.test(mrz.country)) why.push("Indian document");

  // address: information only (driving licences often show it)
  let address: boolean | null = null;
  if (c.address && c.address.line1) {
    const aw = plain(`${c.address.line1} ${c.address.city || ""}`).split(/[^A-Z0-9]+/).filter(w => w.length >= 3);
    address = aw.length > 0 && aw.filter(w => T.includes(w)).length / aw.length >= 0.6;
  }
  if (chars < 40) why.push("too little text could be read from the photos");

  const ok = !aadhaar && chars >= 40 && name && dob && doc_no && expiry === "ok" && !(mrz && !mrz.valid) && !(mrz && mrz.country === "IND");
  return { ok, aadhaar, chars, name, dob, doc_no, expiry, address, mrz, why };
}
