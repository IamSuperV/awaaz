// Voice type + vibe archetype. Archetypes are flavour types, never real singers.
import { midiToName } from './pitch.js';

// Median pitch (MIDI) bands. Humming/singing median sits mid-range, so bands are approximate.
const TYPES = [
  [48, 'Bass'], [52, 'Baritone'], [56, 'Tenor'], [60, 'Alto'], [64, 'Mezzo-Soprano'], [999, 'Soprano'],
];
export function voiceType(f) {
  return TYPES.find(([max]) => f.medianMidi < max)[1];
}

export const ARCHETYPES = {
  softRomantic: { name: 'Soft Romantic', line: 'Gentle, warm, made for late-night playlists.', colors: ['#ff9a9e', '#fad0c4'] },
  crispRap:     { name: 'Crisp Rap', line: 'Rhythm first. Every syllable lands.', colors: ['#f6d365', '#fda085'] },
  nightCrooner: { name: 'Midnight Crooner', line: 'Low, smooth and in no hurry.', colors: ['#434343', '#000000'] },
  stadiumBelter:{ name: 'Stadium Belter', line: 'Big range, big energy, big chorus.', colors: ['#fc4a1a', '#f7b733'] },
  dreamyAir:    { name: 'Dreamy Airy', line: 'Light, floating, a little unreal.', colors: ['#a18cd1', '#fbc2eb'] },
  rawStory:     { name: 'Raw Storyteller', line: 'Imperfect on purpose. You feel every word.', colors: ['#0f2027', '#2c5364'] },
};

export function archetype(f) {
  if (f.changesPerSec > 6 && f.rangeSemis < 9) return ARCHETYPES.crispRap;
  if (f.rangeSemis >= 14 && f.dynamics > 0.45) return ARCHETYPES.stadiumBelter;
  if (f.medianMidi < 52 && f.centsDev < 28) return ARCHETYPES.nightCrooner;
  if (f.medianMidi >= 64 && f.dynamics < 0.45) return ARCHETYPES.dreamyAir;
  if (f.dynamics < 0.35 && f.centsDev < 25) return ARCHETYPES.softRomantic;
  return ARCHETYPES.rawStory;
}

export function buildResult(f) {
  const arche = archetype(f);
  return {
    low: midiToName(f.lowMidi), high: midiToName(f.highMidi), semis: f.rangeSemis,
    type: voiceType(f), arche,
    accuracy: Math.max(0, Math.min(100, Math.round(100 - f.centsDev * 2))), // 100 = every note on pitch
  };
}
