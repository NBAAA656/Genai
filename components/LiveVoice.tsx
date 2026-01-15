
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { encode, decode, decodeAudioData } from '../utils';

const LiveVoice: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState<string[]>([]);
  
  const audioContextInRef = useRef<AudioContext | null>(null);
  const audioContextOutRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<any>(null);

  const stopSession = useCallback(() => {
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then((session: any) => session.close());
      sessionPromiseRef.current = null;
    }
    setIsConnected(false);
    setIsListening(false);
    activeSourcesRef.current.forEach(s => s.stop());
    activeSourcesRef.current.clear();
  }, []);

  const startSession = async () => {
    try {
      // Create fresh instance right before usage as per guidelines
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      audioContextInRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      audioContextOutRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setIsListening(true);
            
            const source = audioContextInRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = audioContextInRef.current!.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmBlob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              
              // CRITICAL: Always use sessionPromise to send data to prevent stale closures and ensure session is resolved
              sessionPromiseRef.current?.then((session: any) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextInRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.outputTranscription) {
               setTranscript(prev => [...prev.slice(-4), `Sparky: ${message.serverContent?.outputTranscription?.text}`]);
            }
            if (message.serverContent?.inputTranscription) {
               setTranscript(prev => [...prev.slice(-4), `Me: ${message.serverContent?.inputTranscription?.text}`]);
            }

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && audioContextOutRef.current) {
              const ctx = audioContextOutRef.current;
              // Schedule playback to ensure gapless audio stream
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const buffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = buffer;
              source.connect(ctx.destination);
              source.onended = () => activeSourcesRef.current.delete(source);
              
              activeSourcesRef.current.add(source);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
            }

            if (message.serverContent?.interrupted) {
              activeSourcesRef.current.forEach(s => s.stop());
              activeSourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error(e);
            setError("Connection magic failed.");
            stopSession();
          },
          onclose: () => {
            setIsConnected(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
          },
          systemInstruction: "You are Sparky, a friendly magic dragon. Have a fun, helpful, and safe voice conversation with a child.",
          outputAudioTranscription: {},
          inputAudioTranscription: {}
        }
      });
    } catch (err) {
      console.error(err);
      setError("Please allow microphone access to talk to Sparky!");
    }
  };

  useEffect(() => {
    return () => stopSession();
  }, [stopSession]);

  return (
    <div className="max-w-xl mx-auto p-8 glass-card rounded-3xl shadow-xl text-center">
      <div className="mb-8">
        <div className={`w-32 h-32 mx-auto rounded-full flex items-center justify-center transition-all duration-500 ${isListening ? 'bg-pink-500 shadow-[0_0_40px_rgba(236,72,153,0.5)] scale-110' : 'bg-purple-600'}`}>
          <i className={`fas fa-dragon text-5xl text-white ${isListening ? 'animate-bounce' : ''}`}></i>
        </div>
      </div>

      <h2 className="text-3xl font-bold text-purple-900 mb-2">Magic Walkie-Talkie</h2>
      <p className="text-purple-600 mb-6">Talk to Sparky in real-time! Just speak naturally.</p>

      {error && <div className="bg-red-50 text-red-500 p-4 rounded-xl mb-4">{error}</div>}

      <div className="bg-white/50 rounded-2xl p-4 mb-8 min-h-[100px] text-left text-sm text-purple-700 italic border border-purple-100">
        {transcript.length > 0 ? transcript.map((t, i) => (
          <div key={i} className="mb-1">{t}</div>
        )) : "Transcript will appear here..."}
      </div>

      {!isConnected ? (
        <button
          onClick={startSession}
          className="w-full py-4 bg-purple-600 text-white rounded-2xl font-bold text-xl hover:bg-purple-700 transition"
        >
          <i className="fas fa-plug mr-2"></i> Connect to Sparky
        </button>
      ) : (
        <button
          onClick={stopSession}
          className="w-full py-4 bg-red-500 text-white rounded-2xl font-bold text-xl hover:bg-red-600 transition"
        >
          <i className="fas fa-stop mr-2"></i> Hang Up
        </button>
      )}

      <button onClick={onBack} className="mt-8 text-purple-400 hover:text-purple-600">
        Go Back
      </button>
    </div>
  );
};

export default LiveVoice;
