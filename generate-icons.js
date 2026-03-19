const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const srcIcon = 'C:/Users/oluegwuc/.gemini/antigravity/brain/ee954457-20e9-40b4-ab09-4b7fe4d040e6/ocatech_app_icon_1773883835823.png';
const projectRoot = path.resolve(__dirname);

const iconSizes = [
    { size: 48,  density: 'mdpi',    file: 'icon-48.png'  },
    { size: 72,  density: 'hdpi',    file: 'icon-72.png'  },
    { size: 96,  density: 'xhdpi',   file: 'icon-96.png'  },
    { size: 144, density: 'xxhdpi',  file: 'icon-144.png' },
    { size: 192, density: 'xxxhdpi', file: 'icon-192.png' },
    { size: 512, density: 'store',   file: 'icon-512.png' },
];

const iconOutDir = path.join(projectRoot, 'res', 'icon', 'android');
const splashOutDir = path.join(projectRoot, 'res', 'screen', 'android');

fs.mkdirSync(iconOutDir, { recursive: true });
fs.mkdirSync(splashOutDir, { recursive: true });

async function run() {
    console.log('Generating icon sizes...');
    for (const { size, density, file } of iconSizes) {
        const out = path.join(iconOutDir, file);
        await sharp(srcIcon)
            .resize(size, size, { fit: 'cover' })
            .png()
            .toFile(out);
        console.log(`  OK ${density}: ${size}x${size} -> ${file}`);
    }

    // Splash icon (288x288 for Android 12+ style)
    const splashFile = path.join(splashOutDir, 'splash-icon.png');
    await sharp(srcIcon)
        .resize(288, 288, { fit: 'cover' })
        .png()
        .toFile(splashFile);
    console.log(`  OK Splash icon: 288x288 -> splash-icon.png`);

    console.log('\nAll assets generated successfully!');
}

run().catch(err => { console.error(err); process.exit(1); });
