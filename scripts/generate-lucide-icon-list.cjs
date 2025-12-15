const fs = require('fs');
const path = require('path');

// Read the allLucideIcons.ts file
const iconsFilePath = path.join(__dirname, '../resources/js/lib/allLucideIcons.ts');
const outputPath = path.join(__dirname, '../lucide-icons.json');

try {
    const content = fs.readFileSync(iconsFilePath, 'utf8');
    // Find the allLucideIcons array
    const allLucideIconsMatch = content.match(/export const allLucideIcons = \[([\s\S]*?)\];/);
    if (!allLucideIconsMatch) {
        throw new Error('Could not find allLucideIcons array in the file');
    }
    const iconArrayString = allLucideIconsMatch[1];
    // Use a global regex to extract all name values
    const iconNames = [];
    const nameRegex = /name:\s*"([^"]+)"/g;
    let match;
    while ((match = nameRegex.exec(iconArrayString)) !== null) {
        iconNames.push(match[1]);
    }
    if (iconNames.length === 0) {
        throw new Error('No icon names found in the allLucideIcons array');
    }
    // Create the JSON structure
    const icons = iconNames.map(name => ({
        name: name,
        display_name: name.replace(/([A-Z])/g, ' $1').trim(), // Convert camelCase to spaces
        category: 'lucide',
        metadata: {
            tags: [name.toLowerCase()],
            source: 'lucide-react'
        }
    }));
    // Write to JSON file
    fs.writeFileSync(outputPath, JSON.stringify(icons, null, 2));
    console.log(`✅ Successfully generated lucide-icons.json with ${icons.length} icons`);
    console.log(`📁 Output file: ${outputPath}`);
} catch (error) {
    console.error('❌ Error generating lucide-icons.json:', error.message);
    process.exit(1);
} 