// 本番ビルドの JavaScript の合計サイズ（gzip 圧縮後）が上限以下か確認する
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT_KB = 200;
const dir = 'dist/assets';
const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
let total = 0;
for (const f of files) {
  const size = gzipSync(readFileSync(join(dir, f))).length;
  total += size;
  console.log(`${(size / 1024).toFixed(1).padStart(7)} KB  ${f}`);
}
console.log(`${(total / 1024).toFixed(1).padStart(7)} KB  合計（上限 ${LIMIT_KB} KB）`);
if (total > LIMIT_KB * 1024) {
  console.error('JavaScript が大きすぎます');
  process.exit(1);
}
