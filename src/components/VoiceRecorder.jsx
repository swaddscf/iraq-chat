import { useState, useRef, useEffect } from 'react';
import { Mic, Send, X, Play, Pause } from 'lucide-react';
import { formatTime } from '../lib/utils';

const MAX_DURATION = 120;

export default function VoiceRecorder({ onSend, onError }) {
  const [state, setState] = useState('idle');
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState(null);
  const [playing, setPlaying] = useState(false);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const streamRef = useRef(null);
  const audioRef = useRef(null);
  const barsRef = useRef(null);
  const animFrameRef = useRef(null);
  const audioCtxRef = useRef(null);

  const cleanup = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    if (audioCtxRef.current) { try { audioCtxRef.current.close(); } catch {} audioCtxRef.current = null; }
  };

  useEffect(() => () => cleanup(), []);

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) { onError?.('المتصفح لا يدعم تسجيل الصوت'); return; }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        setState('preview');
      };
      recorder.onerror = () => { onError?.('خطأ في التسجيل'); cleanup(); setState('idle'); };

      recorder.start();
      setState('recording');
      setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds(s => { if (s + 1 >= MAX_DURATION) { stopRecording(); return s; } return s + 1; });
      }, 1000);

      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const drawBars = () => {
        analyser.getByteFrequencyData(dataArray);
        if (barsRef.current) {
          const bars = barsRef.current.children;
          for (let i = 0; i < bars.length; i++) {
            const val = dataArray[i] || 0;
            bars[i].style.height = `${Math.max(4, (val / 255) * 100)}%`;
          }
        }
        animFrameRef.current = requestAnimationFrame(drawBars);
      };
      drawBars();
    } catch (err) {
      if (err.name === 'NotAllowedError') onError?.('تم رفض إذن الميكروفون');
      else if (err.name === 'NotFoundError') onError?.('لا يوجد ميكروفون متاح');
      else onError?.('لا يمكن الوصول إلى الميكروفون');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (audioCtxRef.current) { try { audioCtxRef.current.close(); } catch {} audioCtxRef.current = null; }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') mediaRecorderRef.current.stop();
    cleanup();
    setState('idle'); setSeconds(0); setAudioUrl(null);
  };

  const sendVoice = () => {
    if (!audioUrl) return;
    fetch(audioUrl).then(r => r.blob()).then(blob => {
      onSend(blob, seconds);
      setState('idle'); setSeconds(0); setAudioUrl(null);
    });
  };

  const togglePreview = () => {
    if (!audioRef.current) return;
    if (playing) { audioRef.current.pause(); setPlaying(false); }
    else { audioRef.current.play(); setPlaying(true); }
  };

  if (state === 'idle') {
    return (
      <button onClick={startRecording} className="flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/5 hover:bg-emerald-500/20 text-gray-400 hover:text-emerald-400 flex items-center justify-center transition-all" title="تسجيل صوتي">
        <Mic size={20} />
      </button>
    );
  }

  if (state === 'recording') {
    return (
      <div className="flex items-center gap-1.5 flex-1 min-w-0 bg-red-500/10 rounded-full px-2 py-2 border border-red-500/30">
        <button onClick={cancelRecording} className="flex-shrink-0 text-red-400 hover:text-red-300"><X size={18} /></button>
        <span className="flex-shrink-0 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
        <span className="flex-shrink-0 text-red-400 text-xs font-mono">{formatTime(seconds)}</span>
        <div ref={barsRef} className="flex items-center gap-0.5 h-8 flex-1 min-w-0 overflow-hidden">
          {Array.from({ length: 16 }, (_, i) => (<div key={i} className="flex-1 bg-red-400/60 rounded-full" style={{ height: '20%' }} />))}
        </div>
        <button onClick={stopRecording} className="flex-shrink-0 w-9 h-9 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-all">
          <div className="w-3 h-3 bg-white rounded-sm" />
        </button>
      </div>
    );
  }

  if (state === 'preview') {
    return (
      <div className="flex items-center gap-1.5 flex-1 min-w-0 bg-emerald-500/10 rounded-full px-2 py-2 border border-emerald-500/30">
        <button onClick={cancelRecording} className="flex-shrink-0 text-gray-400 hover:text-red-400"><X size={18} /></button>
        <button onClick={togglePreview} className="flex-shrink-0 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center">
          {playing ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
        </button>
        <span className="flex-shrink-0 text-emerald-400 text-xs font-mono">{formatTime(seconds)}</span>
        <div className="flex items-center gap-0.5 h-6 flex-1 min-w-0">
          {Array.from({ length: 20 }, (_, i) => (<div key={i} className="flex-1 bg-emerald-400/40 rounded-full" style={{ height: `${20 + ((i * 37) % 60) * 0.5}%` }} />))}
        </div>
        <button onClick={sendVoice} className="flex-shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 hover:scale-105 transition-all">
          <Send size={14} />
        </button>
        <audio ref={audioRef} src={audioUrl} onEnded={() => setPlaying(false)} />
      </div>
    );
  }
}
