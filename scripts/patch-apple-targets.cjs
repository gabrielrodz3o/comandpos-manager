// @bacons/apple-targets 5.0.0 dereferences buildConfigurationList after removing
// the target's reference to it. Keep the object until its removal is complete.
// Idempotent, exact-match workaround; never silently patches an unknown version.
const fs = require('node:fs');
const path = require('node:path');
const filename = path.join(path.dirname(require.resolve('@bacons/apple-targets/package.json')), 'build/with-xcode-changes.js');
const source = fs.readFileSync(filename, 'utf8');
const marker = 'const existingConfigurationList = targetToUpdate.props.buildConfigurationList;';
if (!source.includes(marker)) {
  const start = source.indexOf('    if (targetToUpdate) {\n        // Remove existing build phases');
  const end = source.indexOf('        // Create new build phases', start);
  if (start === -1 || end === -1) throw new Error('Review apple-targets: its prebuild implementation changed.');
  const old = source.slice(start, end);
  if (!old.includes('targetToUpdate.props.buildConfigurationList.removeFromProject();')) throw new Error('Review apple-targets configuration removal before patching.');
  const fixed = old.replace('        // Remove existing build phases', '        ' + marker + '\n        // Remove existing build phases').replaceAll('targetToUpdate.props.buildConfigurationList', 'existingConfigurationList').replace('const existingConfigurationList = existingConfigurationList;', marker);
  fs.writeFileSync(filename, source.slice(0, start) + fixed + source.slice(end));
  console.log('Applied apple-targets configuration-list reference fix.');
}
