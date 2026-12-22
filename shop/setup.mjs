import {randomBytes} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {isIPv4} from 'node:net';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const ip = process.argv[2];
if (!isIPv4(ip) || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)) {
  throw Error('Specify the fixed private IPv4 address of the shop computer.');
}
function compose(...args) {
  const result = spawnSync('docker',['compose',...args],{stdio:'inherit'});
  if (result.error || result.status !== 0) throw result.error || Error('Compose failed. See output above.');
}
if (!process.env.OWNER_PIN?.match(/^\d{4}$/)) throw Error('Set a four-digit OWNER_PIN for initial setup.');
try {
  writeFileSync('.env', 'SHOP_IP='+ip+'\nDB_PASSWORD='+randomBytes(32).toString('hex')+'\n',{flag:'wx',mode:0o600});
} catch(e) {
  if (e.code !== 'EEXIST') throw e;
  const {readFileSync}=await import('node:fs');
  if (!readFileSync('.env','utf8').startsWith('SHOP_IP='+ip+'\n')) throw Error('Existing setup has a different address.');
}
compose('build','app');
compose('up','-d','--wait','db');
compose('run','--rm','app','node_modules/.bin/prisma','migrate','deploy');
compose('run','--rm','-e','OWNER_PIN','app','node_modules/.bin/tsx','prisma/seed.ts');
compose('up','-d');
console.log('Shop address https://'+ip+'/staff');
