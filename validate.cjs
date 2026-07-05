const fs = require('fs');
const dirs = ['p0-must-have', 'p1-important', 'p2-nice-to-have'];
const newWFs = ['wf-42', 'wf-43', 'wf-44', 'wf-47', 'wf-50', 'wf-45', 'wf-46', 'wf-49', 'wf-29',
  'wf-06', 'wf-07', 'wf-08', 'wf-09', 'wf-15', 'wf-23', 'wf-24', 'wf-41', 'wf-48'];

for (const wf of newWFs) {
  let found = null;
  for (const d of dirs) {
    const dirPath = 'pucho-workflows/' + d;
    const files = fs.readdirSync(dirPath);
    for (const f of files) {
      if (f.startsWith(wf) && f.endsWith('.json')) { found = dirPath + '/' + f; break; }
    }
    if (found) break;
  }
  if (!found) { console.log('MISSING: ' + wf); continue; }
  try {
    const data = JSON.parse(fs.readFileSync(found, 'utf8'));
    console.log('OK: ' + found + ' | v' + data.template.schemaVersion + ' | ' + data.name);
  } catch (e) {
    console.log('BROKEN: ' + wf + ' - ' + e.message);
  }
}
console.log('DONE');
