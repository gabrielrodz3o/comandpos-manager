/** @type {import('@bacons/apple-targets/app.plugin').Config} */
// Widget "Hoy" para iOS. Los .swift de esta carpeta se compilan en un target
// propio en cada `expo prebuild` (CNG): no se edita nada dentro de /ios.
module.exports = {
  type: 'widget',
  name: 'ComandPOSTodayWidget',
  displayName: 'ComandPOS Hoy',
  bundleIdentifier: '.todaywidget',
  deploymentTarget: '17.0',
  // El mismo App Group que declara la app en app.json → ios.entitlements.
  entitlements: {
    'com.apple.security.application-groups': ['group.com.comandpos.manager'],
  },
};
