'use client';

import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { useToast } from '@/components/ui/toast';

interface RoomAmbienceContextValue {
  ambienceOn: boolean;
  toggleRoomAmbience: () => void;
}

const RoomAmbienceContext = createContext<RoomAmbienceContextValue>({
  ambienceOn: false,
  toggleRoomAmbience: () => {},
});

/**
 * RF-A3: Sintetizador Ambiente Acústico de Sala (100% Web Audio API,
 * ruido marrón filtrado pasa-bajos a 340 Hz, cero archivos externos).
 */
export function RoomAmbienceProvider({ children }: { children: React.ReactNode }) {
  const [ambienceOn, setAmbienceOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{ noise: AudioBufferSourceNode; gain: GainNode } | null>(null);
  const { showToast } = useToast();

  const stopAmbience = useCallback(() => {
    const nodes = nodesRef.current;
    const ctx = audioCtxRef.current;
    if (nodes && ctx) {
      try {
        nodes.gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
        const n = nodes.noise;
        setTimeout(() => {
          try {
            n.stop();
          } catch {}
        }, 450);
      } catch {}
      nodesRef.current = null;
    }
  }, []);

  const toggleRoomAmbience = useCallback(() => {
    setAmbienceOn((prev) => {
      const next = !prev;
      if (!next) {
        stopAmbience();
        showToast('Ambiente acústico de sala en silencio.');
        return false;
      }

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }

        const bufferSize = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.018 * white) / 1.018;
          lastOut = data[i];
          data[i] *= 1.8;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 340;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 1.2);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start();

        nodesRef.current = { noise, gain };
        showToast('Ambiente acústico activado: Sala de lectura cálida.', 'accent');
        return true;
      } catch {
        return false;
      }
    });
  }, [stopAmbience, showToast]);

  return (
    <RoomAmbienceContext.Provider value={{ ambienceOn, toggleRoomAmbience }}>
      {children}
    </RoomAmbienceContext.Provider>
  );
}

export function useRoomAmbience() {
  return useContext(RoomAmbienceContext);
}
