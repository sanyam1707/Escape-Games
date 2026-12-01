const fs = require('fs');
const path = require('path');
const babel = require('/usr/share/nodejs/@babel/core');

const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const DIST_DIR = path.join(ROOT, 'dist');
const OUTPUT_DIR = path.join(ROOT, 'artifacts/file_generation/ttl=63d/output');

function collectTsFiles(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsFiles(full, list);
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      list.push(full);
    }
  }
  return list;
}

const tsFiles = collectTsFiles(SRC_DIR);
console.log(`Compiling ${tsFiles.length} TypeScript modules...`);

const compiledModules = {};

for (const file of tsFiles) {
  const relFromSrc = path.relative(SRC_DIR, file).replace(/\\/g, '/').replace(/\.ts$/, '');
  const code = fs.readFileSync(file, 'utf8');
  const result = babel.transformSync(code, {
    filename: file,
    presets: ['/usr/share/nodejs/@babel/preset-typescript'],
    plugins: ['/usr/share/nodejs/@babel/plugin-transform-modules-commonjs'],
    compact: false
  });
  compiledModules[relFromSrc] = result.code;
}

let bundleJs = `(function() {
  const __modules = {};
  const __cache = {};
`;

for (const [modId, code] of Object.entries(compiledModules)) {
  bundleJs += `  __modules[${JSON.stringify(modId)}] = function(module, exports, require) {
${code}
  };
`;
}

bundleJs += `
  function __resolve(fromId, reqPath) {
    if (!reqPath.startsWith('.')) return reqPath;
    const fromParts = fromId.split('/');
    fromParts.pop();
    const reqParts = reqPath.replace(/\\.ts$/, '').split('/');
    for (const p of reqParts) {
      if (p === '.' || p === '') continue;
      if (p === '..') fromParts.pop();
      else fromParts.push(p);
    }
    const candidate = fromParts.join('/');
    if (__modules[candidate]) return candidate;
    if (__modules[candidate + '/index']) return candidate + '/index';
    throw new Error('Module not found: ' + reqPath + ' (from ' + fromId + ') -> ' + candidate);
  }

  function __require(modId) {
    if (__cache[modId]) return __cache[modId].exports;
    const fn = __modules[modId];
    if (!fn) throw new Error('Unknown module ID: ' + modId);
    const module = { exports: {} };
    __cache[modId] = module;
    fn(module, module.exports, function(req) {
      return __require(__resolve(modId, req));
    });
    return module.exports;
  }

  __require('main');
})();
`;

fs.mkdirSync(DIST_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const cssContent = fs.readFileSync(path.join(SRC_DIR, 'style.css'), 'utf8');
const indexHtmlRaw = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// Extract body markup
const bodyMatch = indexHtmlRaw.match(/<body>([\s\S]*?)<script type="module"/);
const bodyInner = indexHtmlRaw.split('<body>')[1].split('<script type="module"')[0];

const standaloneHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SHADOWBOUND: Rise of the Fallen — Chapter 1: Ashes of Eldoria</title>
  <style>
${cssContent}
  </style>
</head>
<body>
${bodyInner}
  <script>
${bundleJs}
  </script>
</body>
</html>`;

fs.writeFileSync(path.join(DIST_DIR, 'bundle.js'), bundleJs, 'utf8');
fs.writeFileSync(path.join(DIST_DIR, 'index.html'), standaloneHtml, 'utf8');
fs.writeFileSync(path.join(OUTPUT_DIR, 'shadowbound_rise_of_the_fallen.html'), standaloneHtml, 'utf8');

console.log('Successfully built dist/index.html and output/shadowbound_rise_of_the_fallen.html (' + standaloneHtml.length + ' bytes)');
