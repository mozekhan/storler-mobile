// plugins/withThermalPrinterProguardFix.js
// Expo config plugin that guarantees react-native-thermal-pos-printer/android/consumer-rules.pro
// exists during `expo prebuild` on EAS cloud builds.
const { withDangerousMod } = require('@expo/config-plugins');
const { ensureThermalPrinterProguard } = require('../scripts/fix-thermal-printer-proguard');

module.exports = function withThermalPrinterProguardFix(config) {
  return withDangerousMod(config, [
    'android',
    async (modConfig) => {
      ensureThermalPrinterProguard(modConfig.modRequest.projectRoot);
      return modConfig;
    },
  ]);
};
