// Tie local CSS/JS URLs to their contents so cached pages cannot mix revisions.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

function versionPageAssets(html, pageFile) {
  return html.replace(/\b(href|src)="((?:\.\.?\/)[^"?#]+\.(?:css|js))(?:\?[^"#]*)?"/g, (_, attribute, url) => {
    const file = path.resolve(path.dirname(pageFile), url);
    const version = createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 12);
    return `${attribute}="${url}?v=${version}"`;
  });
}

module.exports = versionPageAssets;
if (require.main === module) {
  for (const name of process.argv.slice(2)) {
    const file = path.resolve(name);
    fs.writeFileSync(file, versionPageAssets(fs.readFileSync(file, 'utf8'), file));
  }
}
