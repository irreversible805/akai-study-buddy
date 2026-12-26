const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'src', 'native', 'focus-helper.cs');
const output = path.join(root, 'src', 'native', 'focus-helper.exe');

const candidates = [
  path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
  path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework', 'v4.0.30319', 'csc.exe'),
];
const csc = candidates.find((file) => fs.existsSync(file));
if (!csc) {
  console.error('找不到 .NET Framework 的 csc.exe，无法编译前台窗口监测助手。');
  process.exit(1);
}

const result = spawnSync(csc, ['/nologo', '/optimize+', '/target:exe', `/out:${output}`, source], {
  encoding: 'utf8',
});
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.status !== 0) process.exit(result.status || 1);
console.log(`helper built: ${output}`);
