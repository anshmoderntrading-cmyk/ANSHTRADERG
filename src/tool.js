import * as W from './core.js';
const $ = s => document.querySelector(s), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let wal = null, ew = null, net = 'nile', chain = 'tron', scanRows = [], stop = false;
const N = () => W.NETS[net];
const EC = () => W.EVM[chain][net === 'mainnet' ? 'main' : 'test'], EN = () => W.EVM[chain];
const unitFmt = (v, dec) => (Number(v) / 10 ** dec).toLocaleString('en-US', { maximumFractionDigits: 6 });
const usdtFmt = v => (Number(v) / 1e6).toLocaleString('en-US', { maximumFractionDigits: 6 });
const trxFmt = v => (Number(v) / 1e6).toLocaleString('en-US', { maximumFractionDigits: 3 });
const sleep = ms => new Promise(r => setTimeout(r, ms));
function log(t, cls) { const d = document.createElement('div'); d.className = cls || ''; d.innerHTML = t; $('#log').prepend(d); }

// ---- TronGrid ----
async function tg(path, body) {
  const h = { 'Content-Type': 'application/json' }, k = $('#apik').value.trim(); if (k) h['TRON-PRO-API-KEY'] = k;
  for (let i = 0; i < 4; i++) {
    const r = await fetch(N().host + path, body ? { method: 'POST', headers: h, body: JSON.stringify(body) } : { headers: h });
    if (r.status === 429 || r.status >= 500) { await sleep(1500 * (i + 1)); continue; }
    const j = await r.json(); if (!r.ok) throw new Error((j && (j.Error || j.message)) || 'TronGrid ' + r.status); return j;
  }
  throw new Error('TronGrid is busy. Add a TronGrid API key or try again later.');
}
async function trxBal(a) { const j = await tg('/wallet/getaccount', { address: a, visible: true }); return BigInt(j.balance || 0); }
async function usdtBal(a) {
  const j = await tg('/wallet/triggerconstantcontract', { owner_address: N().usdt, contract_address: N().usdt, function_selector: 'balanceOf(address)', parameter: W.abiAddr(a), visible: true });
  if (!j.constant_result || !j.constant_result[0]) throw new Error('Could not read USDT balance'); return BigInt('0x' + (j.constant_result[0] || '0'));
}
async function broadcast(tx) { const r = await tg('/wallet/broadcasttransaction', tx); if (!r.result) throw new Error(r.message ? hexMsg(r.message) : r.code || 'Broadcast failed'); return tx.txID; }
const hexMsg = m => { try { return /^[0-9a-f]+$/i.test(m) ? decodeURIComponent(m.replace(/../g, '%$&')) : m; } catch (e) { return m; } };
async function waitTx(id, contract) {
  for (let i = 0; i < 40 && !stop; i++) { await sleep(3000); const j = await tg('/wallet/gettransactioninfobyid', { value: id }); if (j && j.blockNumber) { if (contract && j.receipt && j.receipt.result && j.receipt.result !== 'SUCCESS') throw new Error('Failed on chain: ' + j.receipt.result); return j; } }
  throw new Error('Not confirmed in 2 minutes. Check it in the explorer.');
}
async function sendTrx(from, to, sun) {
  const tx = await tg('/wallet/createtransaction', { owner_address: from.addr, to_address: to, amount: Number(sun), visible: true });
  if (!tx.raw_data_hex) throw new Error(tx.Error || 'Could not build TRX transfer');
  if (!tx.raw_data_hex.includes(W.hex(W.fromBase58(to)))) throw new Error('TronGrid returned a different destination. Stopped.');
  return broadcast(W.signTx(tx, from.priv));
}
async function sendUsdt(from, to, units, feeLimit) {
  const p = W.abiAddr(to) + W.abiUint(units);
  const r = await tg('/wallet/triggersmartcontract', { owner_address: from.addr, contract_address: N().usdt, function_selector: 'transfer(address,uint256)', parameter: p, fee_limit: Number(feeLimit), call_value: 0, visible: true });
  const tx = r.transaction; if (!tx || !tx.raw_data_hex) throw new Error((r.result && r.result.message && hexMsg(r.result.message)) || 'Could not build USDT transfer');
  if (!tx.raw_data_hex.includes(p)) throw new Error('TronGrid returned a different transfer. Stopped.');
  return broadcast(W.signTx(tx, from.priv));
}
// ---- BNB Smart Chain / Ethereum JSON-RPC ----
async function erpc(method, params, c) {
  c = c || EC();
  for (let i = 0; i < 4; i++) {
    const r = await fetch(c.rpc, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
    if (r.status === 429 || r.status >= 500) { await sleep(1500 * (i + 1)); continue; }
    const j = await r.json(); if (j.error) throw new Error(j.error.message || 'RPC error'); return j.result;
  }
  throw new Error('The network node is busy. Try again later.');
}
const nativeBal = (a, c) => erpc('eth_getBalance', [a, 'latest'], c).then(BigInt);
const tokBal = (t, a) => erpc('eth_call', [{ to: t.addr, data: W.erc20BalanceOf(a) }, 'latest']).then(v => BigInt(v && v !== '0x' ? v : 0));
async function sendEvm(from, tx) {
  const nonce = BigInt(await erpc('eth_getTransactionCount', [from.addr, 'pending']));
  const s = W.signEvm({ ...tx, nonce, chainId: EC().chainId }, from.priv);
  const h = await erpc('eth_sendRawTransaction', [s.raw]); if (h && h.toLowerCase() !== s.hash) throw new Error('The node returned a different transaction. Stopped.');
  return s.hash;
}
async function waitEvm(h) {
  for (let i = 0; i < 60 && !stop; i++) { await sleep(3000); const r = await erpc('eth_getTransactionReceipt', [h]); if (r && r.blockNumber) { if (r.status !== '0x1') throw new Error('Failed on chain'); return r; } }
  throw new Error('Not confirmed in 3 minutes. Check it in the explorer.');
}
const etx = h => '<a href="' + EC().scan + h + '" target="_blank" rel="noopener noreferrer">' + h.slice(0, 10) + '…</a>';
const txa = id => '<a href="' + N().scan + id + '" target="_blank" rel="noopener noreferrer">' + id.slice(0, 10) + '…</a>';

// ---- UI ----
function setNet(v) { net = v; document.body.dataset.net = v; $('#netb').textContent = N().name; scanRows = []; $('#scanT').innerHTML = ''; $('#sum').textContent = ''; showWallet(); setChain(chain); }
function setChain(v) {
  chain = v; scanRows = []; $('#scanT').innerHTML = ''; $('#sum').textContent = ''; const tr = v === 'tron'; document.body.classList.toggle('evm', !tr);
  $('#tronOpts').hidden = !tr; $('#evmNote').hidden = tr;
  $('#coinT').textContent = tr ? 'USDT' : EC().tokens.map(t => t.sym).join(' / ');
  $('#dest').placeholder = tr ? 'T…' : '0x…'; $('#destL').textContent = 'Company wallet address on ' + (tr ? 'TRON' : EN().name) + ' (where the money should go)';
  if (!tr) $('#evmNote').innerHTML = 'For every address with ' + EC().tokens.map(t => t.sym).join(' or ') + ': the fee wallet first sends a little ' + EN().coin + ' for gas, then the tokens go to the company wallet. The gas price is read from the network; you see the total before anything is sent.';
}
function showWallet() {
  const b = $('#walB'); if (!wal) { b.hidden = true; $('#s2').classList.add('off'); $('#s3').classList.add('off'); return; }
  b.hidden = false; $('#s2').classList.remove('off'); $('#s3').classList.remove('off');
  $('#xpub').textContent = wal.xpub; $('#m0').textContent = wal.member(0).addr; $('#feeA').textContent = wal.fee.addr;
  $('#feeBal').textContent = '…'; trxBal(wal.fee.addr).then(v => $('#feeBal').textContent = trxFmt(v) + ' TRX').catch(e => $('#feeBal').textContent = 'could not read (' + e.message + ')');
  $('#exp').textContent = ew.xpub; $('#e0').textContent = ew.member(0).addr; $('#efA').textContent = ew.fee.addr; $('#efBal').textContent = '…';
  const md = net === 'mainnet' ? 'main' : 'test';
  Promise.all(['bsc', 'eth'].map(k => nativeBal(ew.fee.addr, W.EVM[k][md]).then(v => unitFmt(v, 18) + ' ' + W.EVM[k].coin).catch(() => W.EVM[k].coin + ' ?'))).then(a => $('#efBal').textContent = a.join(' · '));
}
function lock() { wal = null; ew = null; $('#mn').value = ''; $('#newW').innerHTML = ''; scanRows = []; $('#scanT').innerHTML = ''; $('#sum').textContent = ''; showWallet(); log('Wallet locked. The recovery phrase is no longer in this page.'); }
function useMnemonic(m) {
  if (!W.okMnemonic(m)) return alert('These words are not a valid recovery phrase. Check spelling and order.');
  wal = W.openWallet(m); ew = W.openEvm(m); $('#mn').value = ''; showWallet(); log('Wallet opened. Member address #0: ' + esc(wal.member(0).addr));
}
$('#genB').onclick = () => {
  const m = W.newMnemonic(), w = m.split(' ');
  $('#newW').innerHTML = '<div class="warn">Write these 24 words on paper, in this order, and keep two copies in two safe places. Never type them into a phone, email, chat, cloud note or any website. Anyone with these words owns all the money. If you lose them, nobody can recover the money.</div><ol class="words">' + w.map(x => '<li>' + x + '</li>').join('') + '</ol>' +
    '<p>Check: type word <b id="q1"></b>, word <b id="q2"></b> and word <b id="q3"></b>.</p><div class="row"><input id="a1" autocomplete="off"><input id="a2" autocomplete="off"><input id="a3" autocomplete="off"></div><button id="cfB">I wrote them down — open this wallet</button>';
  const q = []; while (q.length < 3) { const i = Math.floor(Math.random() * 24); if (!q.includes(i)) q.push(i); } q.sort((a, b) => a - b);
  q.forEach((i, k) => $('#q' + (k + 1)).textContent = '#' + (i + 1));
  $('#cfB').onclick = () => { if (q.some((i, k) => $('#a' + (k + 1)).value.trim().toLowerCase() !== w[i])) return alert('The words do not match. Look at your paper again.'); $('#newW').innerHTML = ''; useMnemonic(m); };
};
$('#openB').onclick = () => useMnemonic($('#mn').value);
$('#lockB').onclick = lock;
$('#net').onchange = e => { if (e.target.value === 'mainnet' && !confirm('Mainnet uses REAL USDT and TRX. Continue?')) { e.target.value = net; return; } setNet(e.target.value); };
document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => navigator.clipboard.writeText($(b.dataset.copy).textContent).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1200); }));

$('#chain').onchange = e => setChain(e.target.value);
async function evmScan(n) {
  const toks = EC().tokens, t = $('#scanT'); t.innerHTML = '<tr><th>#</th><th>Address</th>' + toks.map(k => '<th>' + k.sym + '</th>').join('') + '<th>' + EN().coin + '</th></tr>'; let tot = 0n, empty = 0;
  for (let i = 0; i < n + 20 && !stop; i++) {
    const m = ew.member(i), b = []; for (const k of toks) b.push(await tokBal(k, m.addr)); const x = await nativeBal(m.addr);
    const any = b.some(v => v > 0n); scanRows.push({ i, addr: m.addr, b, x }); b.forEach((v, j) => tot += v * 10n ** BigInt(18 - toks[j].dec));
    if (any || x > 0n || i < n) { empty = 0; t.insertAdjacentHTML('beforeend', '<tr class="' + (any ? 'has' : '') + '"><td>' + i + '</td><td class="mono">' + m.addr + '</td>' + b.map((v, j) => '<td>' + unitFmt(v, toks[j].dec) + '</td>').join('') + '<td>' + unitFmt(x, 18) + '</td></tr>'); } else if (++empty >= 20) break;
    $('#sum').textContent = 'Checked ' + (i + 1) + ' · total ' + unitFmt(tot, 18) + ' ' + toks.map(k => k.sym).join('+');
  }
  $('#sum').textContent = 'Checked ' + scanRows.length + ' addresses · total ' + unitFmt(tot, 18) + ' ' + toks.map(k => k.sym).join('+') + ' on ' + scanRows.filter(r => r.b.some(v => v > 0n)).length + ' addresses';
}
async function evmSweep() {
  const dest = $('#dest').value.trim(), toks = EC().tokens, coin = EN().coin;
  if (!W.validEvm(dest)) return alert('Enter the company wallet address on ' + EN().name + ' (starts with 0x, 42 characters).');
  if (scanRows.some(r => r.addr.toLowerCase() === dest.toLowerCase()) || dest.toLowerCase() === ew.fee.addr.toLowerCase()) return alert('The company wallet must be a different address, not a member address or the fee wallet.');
  const minF = parseFloat($('#minU').value) || 0, min = toks.map(k => BigInt(Math.round(minF * 100)) * 10n ** BigInt(k.dec) / 100n);
  const todo = scanRows.map(r => ({ ...r, go: r.b.map((v, j) => v > 0n && v >= min[j]) })).filter(r => r.go.some(Boolean));
  if (!todo.length) return alert('Nothing to move. Press "Check addresses" first, or lower the minimum.');
  const gp = BigInt(await erpc('eth_gasPrice', [])) * 12n / 10n; let need = 0n;
  for (const r of todo) { r.gas = []; for (let j = 0; j < toks.length; j++) if (r.go[j]) { let g; try { g = BigInt(await erpc('eth_estimateGas', [{ from: r.addr, to: toks[j].addr, data: W.erc20Transfer(dest, r.b[j]) }])) * 13n / 10n; } catch (e) { g = 100000n; } r.gas[j] = g; } r.cost = r.gas.reduce((a, g) => a + (g || 0n), 0n) * gp; r.top = r.x < r.cost ? r.cost - r.x : 0n; need += r.top + (r.top ? 21000n * gp : 0n); }
  const feeB = await nativeBal(ew.fee.addr).catch(() => 0n);
  if (feeB < need) return alert('The fee wallet needs about ' + unitFmt(need, 18) + ' ' + coin + ', it has ' + unitFmt(feeB, 18) + '. Send ' + coin + ' to ' + ew.fee.addr + ' first.');
  const sumTxt = toks.map((k, j) => unitFmt(todo.reduce((a, r) => a + (r.go[j] ? r.b[j] : 0n), 0n), k.dec) + ' ' + k.sym).join(' + ');
  if (!confirm('Move ' + sumTxt + ' from ' + todo.length + ' addresses to\n' + dest + '\non ' + EN().name + ' (' + (net === 'mainnet' ? 'MAINNET, real money' : 'testnet') + ')?\nGas: about ' + unitFmt(need, 18) + ' ' + coin + ' from the fee wallet.')) return;
  stop = false; $('#sweepB').disabled = true; let ok = 0;
  for (const r of todo) {
    if (stop) break; const m = ew.member(r.i);
    try {
      const x = await nativeBal(m.addr), cost = r.cost;
      if (x < cost) { const h = await sendEvm(ew.fee, { gasPrice: gp, gasLimit: 21000n, to: m.addr, value: cost - x }); log('#' + r.i + ' gas ' + coin + ' sent ' + etx(h)); await waitEvm(h); }
      for (let j = 0; j < toks.length; j++) {
        if (!r.go[j]) continue; const v = await tokBal(toks[j], m.addr); if (v === 0n) { log('#' + r.i + ' ' + toks[j].sym + ' is empty now, skipped'); continue; }
        const h = await sendEvm(m, { gasPrice: gp, gasLimit: r.gas[j], to: toks[j].addr, data: W.erc20Transfer(dest, v) }); log('#' + r.i + ' sending ' + unitFmt(v, toks[j].dec) + ' ' + toks[j].sym + ' ' + etx(h)); await waitEvm(h);
        log('#' + r.i + ' done: ' + unitFmt(v, toks[j].dec) + ' ' + toks[j].sym + ' moved', 'good');
      }
      ok++;
    } catch (e) { log('#' + r.i + ' ' + esc(m.addr) + ': ' + esc(e.message), 'bad'); }
  }
  log('Finished: ' + ok + ' of ' + todo.length + ' addresses moved.', ok === todo.length ? 'good' : 'bad');
  $('#sweepB').disabled = false; showWallet();
}
$('#scanB').onclick = async () => {
  if (!wal) return;
  if (chain !== 'tron') { const n = Math.max(1, Math.min(5000, parseInt($('#cnt').value) || 0)); stop = false; scanRows = []; $('#scanB').disabled = true; try { await evmScan(n); } catch (e) { log('Scan stopped: ' + esc(e.message), 'bad'); } $('#scanB').disabled = false; return; } const n = Math.max(1, Math.min(5000, parseInt($('#cnt').value) || 0)); stop = false; scanRows = [];
  const t = $('#scanT'); t.innerHTML = '<tr><th>#</th><th>Address</th><th>USDT</th><th>TRX</th></tr>'; $('#scanB').disabled = true; let tot = 0n, empty = 0;
  try {
    for (let i = 0; i < n + 20 && !stop; i++) {
      const m = wal.member(i), u = await usdtBal(m.addr), x = await trxBal(m.addr);
      scanRows.push({ i, addr: m.addr, u, x }); tot += u;
      if (u > 0n || x > 0n || i < n) { empty = 0; t.insertAdjacentHTML('beforeend', '<tr class="' + (u > 0n ? 'has' : '') + '"><td>' + i + '</td><td class="mono">' + m.addr + '</td><td>' + usdtFmt(u) + '</td><td>' + trxFmt(x) + '</td></tr>'); } else if (++empty >= 20) break;
      $('#sum').textContent = 'Checked ' + (i + 1) + ' · total ' + usdtFmt(tot) + ' USDT';
    }
    $('#sum').textContent = 'Checked ' + scanRows.length + ' addresses · total ' + usdtFmt(tot) + ' USDT on ' + scanRows.filter(r => r.u > 0n).length + ' addresses';
  } catch (e) { log('Scan stopped: ' + esc(e.message), 'bad'); }
  $('#scanB').disabled = false;
};
$('#stopB').onclick = () => { stop = true; log('Stopping after the current step…'); };
$('#sweepB').onclick = async () => {
  if (!wal) return; if (chain !== 'tron') return evmSweep(); const dest = $('#dest').value.trim();
  if (!W.validAddr(dest)) return alert('Enter the company wallet address (TRON, starts with T).');
  if (scanRows.some(r => r.addr === dest) || dest === wal.fee.addr) return alert('The company wallet must be a different address, not a member address or the fee wallet.');
  const min = BigInt(Math.round((parseFloat($('#minU').value) || 0) * 1e6)), top = BigInt(Math.round((parseFloat($('#top').value) || 0) * 1e6)), lim = BigInt(Math.round((parseFloat($('#lim').value) || 0) * 1e6));
  const todo = scanRows.filter(r => r.u > 0n && r.u >= min); if (!todo.length) return alert('Nothing to move. Press "Check addresses" first, or lower the minimum.');
  const need = todo.reduce((a, r) => a + (r.x < top ? top - r.x : 0n), 0n), feeB = await trxBal(wal.fee.addr).catch(() => 0n);
  if (feeB < need) return alert('The fee wallet needs about ' + trxFmt(need) + ' TRX, it has ' + trxFmt(feeB) + ' TRX. Send TRX to ' + wal.fee.addr + ' first.');
  const total = todo.reduce((a, r) => a + r.u, 0n);
  if (!confirm('Move ' + usdtFmt(total) + ' USDT from ' + todo.length + ' addresses to\n' + dest + '\non ' + N().name + '?\nNetwork fees: up to ' + trxFmt(need) + ' TRX from the fee wallet.')) return;
  stop = false; $('#sweepB').disabled = true; let moved = 0n, ok = 0;
  for (const r of todo) {
    if (stop) break; const m = wal.member(r.i);
    try {
      let x = await trxBal(m.addr);
      if (x < top) { const id = await sendTrx(wal.fee, m.addr, top - x); log('#' + r.i + ' fee TRX sent ' + txa(id)); await waitTx(id); }
      const u = await usdtBal(m.addr); if (u === 0n) { log('#' + r.i + ' is empty now, skipped'); continue; }
      const id = await sendUsdt(m, dest, u, lim); log('#' + r.i + ' sending ' + usdtFmt(u) + ' USDT ' + txa(id)); await waitTx(id, true);
      moved += u; ok++; log('#' + r.i + ' done: ' + usdtFmt(u) + ' USDT moved', 'good');
    } catch (e) { log('#' + r.i + ' ' + esc(m.addr) + ': ' + esc(e.message), 'bad'); }
  }
  log('Finished: ' + usdtFmt(moved) + ' USDT moved from ' + ok + ' of ' + todo.length + ' addresses.', ok === todo.length ? 'good' : 'bad');
  $('#sweepB').disabled = false; showWallet();
};
setNet('nile');
window.addEventListener('pagehide', () => { wal = null; });
