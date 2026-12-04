"use client";
import { useEffect, useRef, useState } from "react";

// Dictée vocale gratuite, assurée par le navigateur (Chrome, Edge, Safari). Rien n'est envoyé à nos serveurs.
type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null; onerror: (() => void) | null;
};

export function DictationButton({ onText }: { onText: (text: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "fr-FR";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim());
      }
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(true);
    return () => r.stop();
  }, [onText]);

  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={() => {
        if (listening) rec.current?.stop();
        else { rec.current?.start(); setListening(true); }
      }}
      className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold ${
        listening ? "border-red-300 bg-red-50 text-red-700" : "border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
      }`}
    >
      <span className={`size-2.5 rounded-full ${listening ? "animate-pulse bg-red-500" : "bg-stone-400"}`} />
      {listening ? "J'écoute… (appuyer pour arrêter)" : "Dicter"}
    </button>
  );
}
