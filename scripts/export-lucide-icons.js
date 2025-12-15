const fs = require('fs');
const LucideIcons = require('lucide-react');

const icons = Object.entries(LucideIcons)
  .filter(([name, val]) =>
    typeof val === 'function' ||
    (typeof val === 'object' && val !== null && '$$typeof' in val && typeof val.render === 'function')
  )
  .map(([name]) => ({
    name,
    display_name: name.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()).trim(),
    category: 'lucide',
    metadata: {},
  }));

fs.writeFileSync('lucide-icons.json', JSON.stringify(icons, null, 2));
console.log(`Exported ${icons.length} Lucide icons to lucide-icons.json.`); 