import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer, setAudioModeAsync, setIsAudioActiveAsync } from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

type Cue = 'tick' | 'tap' | 'done' | 'swipe' | 'pour';
const preference = 'revital.soundEffects.v1';
export const SoundContext = createContext<(cue: Cue) => void>(() => {});
export const useSound = () => useContext(SoundContext);

export function useAppSounds() {
  // Cache the full clips locally so replay in Expo Go doesn't depend on Metro.
  const tick = useAudioPlayer(require('./assets/sounds/tick.wav'), { downloadFirst: true });
  const tap = useAudioPlayer(require('./assets/sounds/tap.wav'), { downloadFirst: true });
  const done = useAudioPlayer(require('./assets/sounds/done.wav'), { downloadFirst: true });
  const swipe = useAudioPlayer(require('./assets/sounds/fact-swipe.wav'), { downloadFirst: true });
  const pour = useAudioPlayer(require('./assets/sounds/water-pour.wav'), { downloadFirst: true });
  const players = useMemo(() => ({ tick, tap, done, swipe, pour }), [tick, tap, done, swipe, pour]);
  const [enabled, setEnabled] = useState<boolean>();
  const last = useRef<Partial<Record<Cue, number>>>({});
  const muted = useRef(false);
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(preference).then(value => {
      if (live) setEnabled(current => current ?? value !== 'off');
    }).catch(() => { if (live) setEnabled(current => current ?? true); });
    // Request transient focus on Android. Without it Expo Go stayed ready but never played.
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldRouteThroughEarpiece: false,
      interruptionMode: 'duckOthers',
    }).then(() => setIsAudioActiveAsync(true)).catch(console.warn);
    return () => { live = false; };
  }, []);

  const trigger = useCallback(async (cue: Cue) => {
    const now = performance.now();
    const previous = last.current[cue];
    if (previous !== undefined && now - previous < (cue === 'tick' ? 135 : 60)) return;
    last.current[cue] = now;
    const player = players[cue];
    try {
      // Short clips can finish between native position updates.
      if (previous !== undefined) await player.seekTo(0);
      if (muted.current || last.current[cue] !== now) return;
      player.play();
    } catch (error) {
      if (__DEV__) console.warn('Could not play sound effect', cue, error);
    }
  }, [players]);

  const play = useCallback((cue: Cue) => {
    if (enabled) void trigger(cue);
  }, [enabled, trigger]);

  const toggle = (next: boolean) => {
    muted.current = !next;
    setEnabled(next);
    if (next) void trigger('done');
    else Object.values(players).forEach(player => player.pause());
    AsyncStorage.setItem(preference, next ? 'on' : 'off').catch(console.warn);
  };

  return { enabled, toggle, play };
}
