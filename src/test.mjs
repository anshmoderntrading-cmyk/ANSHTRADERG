import * as W from './core.js';
import { readFileSync } from 'fs';
import { secp256k1 } from '@noble/curves/secp256k1';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
const a = W.openWallet('abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about');
console.log('vector #0', a.member(0).addr, a.member(0).addr === 'TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH');
const m = readFileSync(process.argv[2], 'utf8'), t = W.openWallet(m);
console.log('testnet xpub same as admin:', t.xpub === 'xpub6DDh6tBiQr1cHK78HdpCpzyzBcdd8qegfeCvpNSLzkVGF1tqx4u35iiYGH9cdPSeNVqGMcayTkHAHJiYcqYqwth3MnVYZoRW9DhoFSzG82t');
console.log('#0 #1', t.member(0).addr, t.member(1).addr, 'xpub derive ok:', W.addrFromXpub(t.xpub, 7) === t.member(7).addr, 'fee', t.fee.addr);
const raw = 'deadbeef0011223344', tx = { raw_data_hex: raw, txID: bytesToHex(sha256(hexToBytes(raw))) };
const s = W.signTx(tx, t.member(3).priv).signature[0];
const sig = secp256k1.Signature.fromCompact(s.slice(0, 128)).addRecoveryBit(parseInt(s.slice(128), 16) - 27);
const pub = sig.recoverPublicKey(hexToBytes(tx.txID)).toRawBytes(true);
console.log('signature recovers to #3:', W.toBase58(W.addrBytes(pub)) === t.member(3).addr, 'len', s.length);
try { W.signTx({ ...tx, txID: 'ab' + tx.txID.slice(2) }, t.member(3).priv); console.log('BAD: tampered accepted'); } catch (e) { console.log('tampered txID refused:', e.message); }
console.log('valid', W.validAddr(t.member(0).addr), 'invalid', W.validAddr('TTwyENbKwQarhgGh57kkncyNKSZvXCUni5'), 'mn ok', W.okMnemonic(m), W.okMnemonic('abandon abandon'));
console.log('abi', W.abiAddr('TTwyENbKwQarhgGh57kkncyNKSZvXCUni4'), W.abiUint(12500000));
