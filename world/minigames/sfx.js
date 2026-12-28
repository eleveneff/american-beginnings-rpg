// Tiny WebAudio stingers for the 3D mini-games. v3.6: prefer the master bus in
// world/audio.js (same mute, volume, and iOS unlock). Mute is never stored in the progress save.
export const MG_MUTE_KEY = 'ab_mg_mute';
export function makeSfx() {
  // Strictly delegate to window.ABAudio so iPad Safari never allocates a second AudioContext.
  const bus = () => (typeof window !== 'undefined' ? window.ABAudio : null);
  const silenced = () => !bus() || bus().muted || !bus().ready || (typeof document !== 'undefined' && document.hidden) || !!(typeof window !== 'undefined' && window.__world && window.__world.quiet);
  const edges = new Map();
  const readLocalMute = () => {
    try { return typeof localStorage !== 'undefined' && localStorage.getItem(MG_MUTE_KEY) === '1'; } catch (e) { return false; }
  };
  const writeLocalMute = (v) => {
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(MG_MUTE_KEY, v ? '1' : '0'); } catch (e) { /* storage unavailable */ }
  };
  const unlockedByGesture = () => {
    const ua = typeof navigator !== 'undefined' && navigator.userActivation;
    return !ua || ua.hasBeenActive || ua.isActive;
  };
  return {
    muteKey: MG_MUTE_KEY,
    get mute() { return bus() ? !!bus().muted : readLocalMute(); },
    setMute(v) { const on = !!v; writeLocalMute(on); if (bus()) bus().setMuted(on); },
    syncMuteFromBus() {
      if (!bus()) return readLocalMute();
      const on = !!bus().muted;
      writeLocalMute(on);
      return on;
    },
    unlock() { if (!unlockedByGesture()) return false; if (bus()) { bus().unlock(); return true; } return false; },
    play(name) { if (silenced()) return false; try { bus().play(name); return true; } catch (e) { return false; } },
    playEdge(edgeKey, active, name) {
      const prev = !!edges.get(edgeKey);
      const next = !!active;
      edges.set(edgeKey, next);
      if (!prev && next) return this.play(name);
      return false;
    },
    resetEdges() { edges.clear(); }
  };
}
