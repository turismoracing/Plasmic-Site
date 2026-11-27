// Prepare the existing Plasmic Next.js app as a static Cloudflare site.
const fs = require('fs');
const { execFileSync } = require('child_process');
const redirects = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).redirects;
const productPaths = new Set(redirects.map(r => r.destination).filter(p => /^\/(products|accessories)\/[^/]+\/[^/]+$/.test(p) && !p.includes('[')));
for (const p of ['/products/evoluzione-icon/onyxBlack', '/products/evoluzione-xl/blackGrey']) productPaths.add(p);
const pageFile = 'pages/[[...catchall]].tsx';
let page = fs.readFileSync(pageFile, 'utf8');
if (!page.includes('fallback: "blocking"') || !page.includes('paths: pageModules.map((mod) => ({')) throw new Error('Unexpected page format; review build script.');
page = page.replace(/,\s*revalidate:\s*\d+/, '')
  .replace('fallback: "blocking"', 'fallback: false')
  .replace('paths: pageModules.map((mod) => ({', 'paths: [...pageModules.map((mod) => ({')
  .replace('    })),\n    fallback:', `    })), ...${JSON.stringify([...productPaths])}.map((path) => ({ params: { catchall: path.substring(1).split("/") } }))],\n    fallback:`);
fs.writeFileSync(pageFile, page);
const configFile = 'next.config.js';
let config = fs.readFileSync(configFile, 'utf8');
if (!config.includes('reactStrictMode: false,')) throw new Error('Unexpected Next.js config; review build script.');
config = config.replace('reactStrictMode: false,', 'reactStrictMode: false,\n  output: "export",\n  images: { unoptimized: true },');
fs.writeFileSync(configFile, config);
fs.rmSync('pages/api/hello.ts', { force: true });
fs.writeFileSync('public/_redirects', redirects.map(r => `${r.source} ${r.destination} 301\n`).join(''));
execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });
