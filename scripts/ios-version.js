// Βάζει την έκδοση του package.json και στο iPhone/iPad (Xcode): 0.1.14 → έκδοση 0.1.14, build 114
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const { version } = require(path.join(root, 'package.json'));
const [a, b, c] = version.split('.').map(Number);
const file = path.join(root, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj');
const text = fs.readFileSync(file, 'utf8')
  .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`)
  .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${a * 10000 + b * 100 + c};`);
fs.writeFileSync(file, text);
console.log(`iOS: έκδοση ${version}`);
