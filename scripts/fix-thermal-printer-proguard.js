// scripts/fix-thermal-printer-proguard.js
// Ensures react-native-thermal-pos-printer/android/consumer-rules.pro exists
// so Gradle release builds (:mergeReleaseConsumerProguardFiles) succeed on EAS.
const fs = require('fs');
const path = require('path');

function ensureThermalPrinterProguard(projectRoot) {
  const pkgAndroidDir = path.join(
    projectRoot,
    'node_modules',
    'react-native-thermal-pos-printer',
    'android',
  );

  if (!fs.existsSync(pkgAndroidDir)) {
    return false;
  }

  const rulesContent = [
    '# Auto-generated consumer ProGuard rules for react-native-thermal-pos-printer',
    '-keep class com.reactnativeposprinter.** { *; }',
    '-dontwarn com.reactnativeposprinter.**',
    '',
  ].join('\n');

  const consumerRulesPath = path.join(pkgAndroidDir, 'consumer-rules.pro');
  if (!fs.existsSync(consumerRulesPath)) {
    fs.writeFileSync(consumerRulesPath, rulesContent, 'utf8');
    console.log('[fix-thermal-printer-proguard] Created missing consumer-rules.pro');
  }

  const proguardRulesPath = path.join(pkgAndroidDir, 'proguard-rules.pro');
  if (!fs.existsSync(proguardRulesPath)) {
    fs.writeFileSync(proguardRulesPath, rulesContent, 'utf8');
    console.log('[fix-thermal-printer-proguard] Created missing proguard-rules.pro');
  }

  return true;
}

if (require.main === module) {
  ensureThermalPrinterProguard(path.resolve(__dirname, '..'));
}

module.exports = { ensureThermalPrinterProguard };
