// Export published Plasmic pages and follow product links discovered in their content.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const redirects = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).redirects;
const isProductPath = (p) => /^\/(products|accessories)\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/.test(p);
const paths = new Set(redirects.map(r => r.destination).filter(isProductPath));
// These published links are needed to seed the first pass.
for (const p of ['/products/evoluzione-icon/onyxBlack', '/products/evoluzione-xl/blackGrey']) paths.add(p);
const pageFile = 'pages/[[...catchall]].tsx';
const originalPage = fs.readFileSync(pageFile, 'utf8');
if (!originalPage.includes('fallback: "blocking"') || !originalPage.includes('paths: pageModules.map((mod) => ({')) throw new Error('Unexpected page format; review build script.');
const configFile = 'next.config.js';
let config = fs.readFileSync(configFile, 'utf8');
if (!config.includes('reactStrictMode: false,')) throw new Error('Unexpected Next.js config; review build script.');
config = config.replace('reactStrictMode: false,', 'reactStrictMode: false,\n  output: "export",\n  images: { unoptimized: true },');
fs.writeFileSync(configFile, config);
fs.rmSync('pages/api/hello.ts', { force: true });
fs.writeFileSync('public/_redirects', redirects.map(r => r.source + ' ' + r.destination + ' 301\n').join(''));
function writePage() {
 let page = originalPage.replace(/,\s*revalidate:\s*\d+/, '')
  .replace('fallback: "blocking"', 'fallback: false')
  .replace('paths: pageModules.map((mod) => ({', 'paths: [...pageModules.map((mod) => ({')
  .replace('    })),\n    fallback:', '    })), ...' + JSON.stringify([...paths].sort()) + '.map((path) => ({ params: { catchall: path.substring(1).split("/") } }))],\n    fallback:');
 fs.writeFileSync(pageFile, page);
}
function discover(dir) {
 for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
  const file = path.join(dir, entry.name);
  if (entry.isDirectory()) discover(file);
  else if (entry.name.endsWith('.html')) {
   const html = fs.readFileSync(file, 'utf8');
   for (const match of html.matchAll(/\/(?:products|accessories)\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+/g)) if (isProductPath(match[0])) paths.add(match[0]);
  }
 }
}
for (let pass = 1; pass <= 4; pass++) {
 const before = paths.size;
 console.log('Building pass ' + pass + ' with ' + before + ' product and accessory addresses');
 writePage();
 execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });
 discover('out');
 if (paths.size === before) { console.log('All discovered product addresses were built.'); process.exit(0); }
 console.log('Discovered ' + (paths.size - before) + ' additional product addresses.');
}
throw new Error('Product addresses did not converge after four build passes; refusing to deploy an incomplete site.');
