// Wallet maths shared by the owner tool and its tests. Nothing here touches the network.
import { HDKey } from '@scure/bip32';
import { generateMnemonic, mnemonicToSeedSync, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
import { keccak_256 } from '@noble/hashes/sha3';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { secp256k1 } from '@noble/curves/secp256k1';
import { base58 } from '@scure/base';

export const NETS = {
  nile: { name: 'Nile testnet', host: 'https://nile.trongrid.io', usdt: 'TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf', scan: 'https://nile.tronscan.org/#/transaction/' },
  mainnet: { name: 'Mainnet', host: 'https://api.trongrid.io', usdt: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', scan: 'https://tronscan.org/#/transaction/' },
};
export const newMnemonic = () => generateMnemonic(wordlist, 256);
export const normMnemonic = m => String(m || '').trim().toLowerCase().split(/\s+/).join(' ');
export const okMnemonic = m => validateMnemonic(normMnemonic(m), wordlist);

function b58check(p) { const c = sha256(sha256(p)).slice(0, 4), o = new Uint8Array(p.length + 4); o.set(p); o.set(c, p.length); return base58.encode(o); }
export function addrBytes(pubCompressed) { const pub = secp256k1.ProjectivePoint.fromHex(pubCompressed).toRawBytes(false); const a = new Uint8Array(21); a[0] = 0x41; a.set(keccak_256(pub.slice(1)).slice(-20), 1); return a; }
export const toBase58 = b => b58check(b);
export function fromBase58(a) { const b = base58.decode(a); if (b.length !== 25 || b[0] !== 0x41) throw new Error('bad address'); const c = sha256(sha256(b.slice(0, 21))).slice(0, 4); if (!c.every((x, i) => x === b[21 + i])) throw new Error('bad checksum'); return b.slice(0, 21); }
export function validAddr(a) { try { return /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a) && !!fromBase58(a); } catch (e) { return false; } }

// m/44'/195'/0'  -> member addresses are .../0/i (the xpub goes to Bintex admin)
// m/44'/195'/1'/0/0 -> fee wallet that pays TRX network fees during a sweep
export function openWallet(mnemonic) {
  const root = HDKey.fromMasterSeed(mnemonicToSeedSync(normMnemonic(mnemonic)));
  const acct = root.derive("m/44'/195'/0'"), ext = acct.deriveChild(0), fee = root.derive("m/44'/195'/1'/0/0");
  const key = k => ({ priv: k.privateKey, addr: toBase58(addrBytes(k.publicKey)) });
  return { xpub: acct.publicExtendedKey, member: i => key(ext.deriveChild(i)), fee: key(fee) };
}
export function addrFromXpub(xpub, i) { return toBase58(addrBytes(HDKey.fromExtendedKey(xpub).deriveChild(0).deriveChild(i).publicKey)); }

// sign a TronGrid transaction after checking that the txID really is the hash of the raw data
export function signTx(tx, priv) {
  const raw = hexToBytes(tx.raw_data_hex), id = bytesToHex(sha256(raw));
  if (id !== tx.txID) throw new Error('Transaction ID does not match its data');
  const s = secp256k1.sign(hexToBytes(id), priv);
  return { ...tx, signature: [s.r.toString(16).padStart(64, '0') + s.s.toString(16).padStart(64, '0') + (s.recovery + 27).toString(16)] };
}
export const hex = b => bytesToHex(b);
export const abiAddr = a => bytesToHex(fromBase58(a).slice(1)).padStart(64, '0');
export const abiUint = n => BigInt(n).toString(16).padStart(64, '0');
