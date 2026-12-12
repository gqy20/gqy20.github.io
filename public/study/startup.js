// Godot may reject its WASM download before startGame can show a failure.
// Register before the engine script runs, and only report startup failures.
function reportStartupFailure() {
  if (window.parent !== window && document.getElementById('status')) {
    window.parent.postMessage({ type: 'gqy:run:startup-failed' }, location.origin)
  }
}
window.addEventListener('unhandledrejection', reportStartupFailure)
window.addEventListener('error', event => {
  if (event.target === window || event.target instanceof HTMLScriptElement) reportStartupFailure()
}, true)
