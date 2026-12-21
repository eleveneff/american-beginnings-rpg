// Tiny WebAudio stingers for the 3D mini-games. v3.6: prefer the master bus in
// world/audio.js (same mute, volume, and iOS unlock). Falls back to a local
// graph if the bus has not been created yet. Mute is never stored in the progress save.
export function makeSfx() {
  // Strictly delegate to window.ABAudio so iPad Safari never allocates a second AudioContext.
  const bus = () => window.ABAudio;
  const silenced = () => !bus() || bus().muted || !bus().ready || document.hidden || !!(window.__world && window.__world.quiet);
  return {
    get mute() { return bus() ? bus().muted : true; },
    setMute(v) { if (bus()) bus().setMuted(!!v); },
    unlock() { const ua = typeof navigator !== 'undefined' && navigator.userActivation; if (ua && !ua.hasBeenActive && !ua.isActive) return; if (bus()) bus().unlock(); },
    play(name) { if (silenced()) return; try { bus().play(name); } catch (e) { } }
  };
}
