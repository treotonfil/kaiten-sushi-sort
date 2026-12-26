// Native iOS Haptics bridge (uses Capacitor Haptics in iOS app, gracefully no-ops on web)
(function (global) {
  function getPlugin() {
    const cap = global.Capacitor;
    if (!cap || !cap.Plugins) return null;
    return cap.Plugins.Haptics || null;
  }

  function impact(style) {
    const h = getPlugin();
    if (!h || typeof h.impact !== 'function') return;
    try {
      h.impact({ style });
    } catch (_) {}
  }

  function notify(type) {
    const h = getPlugin();
    if (!h || typeof h.notification !== 'function') return;
    try {
      h.notification({ type });
    } catch (_) {}
  }

  global.SushiHaptics = {
    light: () => impact('LIGHT'),
    medium: () => impact('MEDIUM'),
    heavy: () => impact('HEAVY'),
    success: () => notify('SUCCESS'),
    warning: () => notify('WARNING'),
    error: () => notify('ERROR')
  };
})(window);
