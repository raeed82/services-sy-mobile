const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'node_modules', 'expo-modules-core', 'android', 'src', 'main', 'java', 'expo', 'modules', 'adapters', 'react', 'permissions', 'PermissionsService.kt');
if (!fs.existsSync(file)) process.exit(0);
const oldText = 'return requestedPermissions.contains(permission)';
const newText = 'return requestedPermissions?.contains(permission) == true';
const source = fs.readFileSync(file, 'utf8');
if (source.includes(oldText)) fs.writeFileSync(file, source.replace(oldText, newText));
