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

// ---------------- BNB Smart Chain / Ethereum (EVM) ----------------
// m/44'/60'/0'   -> member addresses .../0/i (this xpub goes to Bintex admin, "EVM wallet public key")
// m/44'/60'/1'/0/0 -> fee wallet that pays BNB / ETH gas during a sweep
export const EVM = {
  bsc: { name: 'BNB Smart Chain', coin: 'BNB',
    test: { chainId: 97, rpc: 'https://bsc-testnet-rpc.publicnode.com', scan: 'https://testnet.bscscan.com/tx/', tokens: [{ sym: 'USDT', addr: '0x337610d27c682E347C9cD60BD4b3b107C9d34dDd', dec: 18 }] },
    main: { chainId: 56, rpc: 'https://bsc-rpc.publicnode.com', scan: 'https://bscscan.com/tx/', tokens: [{ sym: 'USDT', addr: '0x55d398326f99059fF775485246999027B3197955', dec: 18 }, { sym: 'USDC', addr: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', dec: 18 }] } },
  eth: { name: 'Ethereum', coin: 'ETH',
    test: { chainId: 11155111, rpc: 'https://ethereum-sepolia-rpc.publicnode.com', scan: 'https://sepolia.etherscan.io/tx/', tokens: [{ sym: 'USDC', addr: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', dec: 6 }] },
    main: { chainId: 1, rpc: 'https://ethereum-rpc.publicnode.com', scan: 'https://etherscan.io/tx/', tokens: [{ sym: 'USDT', addr: '0xdAC17F958D2ee523a2206206994597C13D831ec7', dec: 6 }, { sym: 'USDC', addr: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', dec: 6 }] } },
};
export function checksum(a) { const l = a.toLowerCase().replace(/^0x/, ''), h = bytesToHex(keccak_256(new TextEncoder().encode(l))); return '0x' + [...l].map((c, i) => parseInt(h[i], 16) >= 8 ? c.toUpperCase() : c).join(''); }
export const evmAddrOf = pubCompressed => checksum(bytesToHex(keccak_256(secp256k1.ProjectivePoint.fromHex(pubCompressed).toRawBytes(false).slice(1)).slice(-20)));
export function validEvm(a) { if (!/^0x[0-9a-fA-F]{40}$/.test(a)) return false; const b = a.slice(2); return b === b.toLowerCase() || b === b.toUpperCase() || checksum(a) === a; }
export function openEvm(mnemonic) {
  const root = HDKey.fromMasterSeed(mnemonicToSeedSync(normMnemonic(mnemonic)));
  const acct = root.derive("m/44'/60'/0'"), ext = acct.deriveChild(0), fee = root.derive("m/44'/60'/1'/0/0");
  const key = k => ({ priv: k.privateKey, addr: evmAddrOf(k.publicKey) });
  return { xpub: acct.publicExtendedKey, member: i => key(ext.deriveChild(i)), fee: key(fee) };
}
export const evmFromXpub = (xpub, i) => evmAddrOf(HDKey.fromExtendedKey(xpub).deriveChild(0).deriveChild(i).publicKey);
// minimal RLP
const bnBytes = n => { n = BigInt(n); if (n === 0n) return new Uint8Array(0); let h = n.toString(16); if (h.length % 2) h = '0' + h; return hexToBytes(h); };
const cat = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const lenPre = (len, off) => len < 56 ? Uint8Array.of(off + len) : (b => cat(Uint8Array.of(off + 55 + b.length), b))(bnBytes(len));
export function rlp(x) {
  if (Array.isArray(x)) { const b = cat(...x.map(rlp)); return cat(lenPre(b.length, 0xc0), b); }
  const b = x instanceof Uint8Array ? x : bnBytes(x);
  return b.length === 1 && b[0] < 0x80 ? b : cat(lenPre(b.length, 0x80), b);
}
// legacy transaction with EIP-155 replay protection
export function signEvm({ nonce, gasPrice, gasLimit, to, value = 0n, data = '0x', chainId }, priv) {
  const f = [BigInt(nonce), BigInt(gasPrice), BigInt(gasLimit), hexToBytes(to.slice(2).toLowerCase()), BigInt(value), hexToBytes(data.replace(/^0x/, ''))];
  const h = keccak_256(rlp([...f, BigInt(chainId), 0n, 0n])), s = secp256k1.sign(h, priv);
  const raw = rlp([...f, BigInt(chainId) * 2n + 35n + BigInt(s.recovery), s.r, s.s]);
  return { raw: '0x' + bytesToHex(raw), hash: '0x' + bytesToHex(keccak_256(raw)) };
}
export const erc20Transfer = (to, units) => '0xa9059cbb' + to.slice(2).toLowerCase().padStart(64, '0') + BigInt(units).toString(16).padStart(64, '0');
export const erc20BalanceOf = a => '0x70a08231' + a.slice(2).toLowerCase().padStart(64, '0');
