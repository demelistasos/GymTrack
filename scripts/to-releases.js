// Αντιγράφει τα έτοιμα αρχεία στον φάκελο «Εκδόσεις» δίπλα στον κώδικα,
// με τον αριθμό έκδοσης στο όνομα: GymTrack-Windows-0.1.13.zip, GymTrack-Android-0.1.13.apk
// Χρήση: node scripts/to-releases.js windows|android
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const { version } = require(path.join(root, 'package.json'));
const kind = process.argv[2];
const jobs = {
  windows: [path.join(root, 'dist', `GymTrack-Windows-${version}.zip`), 'Windows', `GymTrack-Windows-${version}.zip`],
  android: [path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk'), 'Android', `GymTrack-Android-${version}.apk`]
};
if (!jobs[kind]) { console.error('Χρήση: node scripts/to-releases.js windows|android'); process.exit(1); }
const [from, folder, name] = jobs[kind];
const dir = path.join(root, '..', 'Εκδόσεις', folder);
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(from, path.join(dir, name));
console.log(`Έτοιμο: Εκδόσεις\\${folder}\\${name}`);
