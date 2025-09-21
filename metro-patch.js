// This is a patch file to fix the missing module issue
const fs = require('fs');
const path = require('path');

// Path to the problematic file
const filePath = path.join(__dirname, 'node_modules', '@expo', 'metro-config', 'build', 'serializer', 'reconcileTransformSerializerPlugin.js');

// Read the file content
let content = fs.readFileSync(filePath, 'utf8');

// Replace the problematic import with a mock
content = content.replace(
  "const importLocationsPlugin_1 = require(\"@expo/metro/metro/ModuleGraph/worker/importLocationsPlugin\");",
  "// Mock for the missing module\nconst importLocationsPlugin_1 = { importLocationsPlugin: () => ({}) };"
);

// Write the modified content back to the file
fs.writeFileSync(filePath, content, 'utf8');

console.log('Patch applied successfully!');