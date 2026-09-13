const {withAndroidManifest} = require('expo/config-plugins');
// Existing generated projects can retain tools:node="remove" after the app
// enables recording. Remove only the stale marker for explicitly enabled media.
module.exports = config => withAndroidManifest(config, mod => {
  for (const permission of mod.modResults.manifest['uses-permission'] || []) {
    if (['android.permission.RECORD_AUDIO', 'android.permission.CAMERA'].includes(permission.$['android:name'])) {
      delete permission.$['tools:node'];
    }
  }
  return mod;
});
