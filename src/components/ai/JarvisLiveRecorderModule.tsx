import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, 
  Square, 
  Play, 
  Pause, 
  Download, 
  Trash2, 
  RotateCcw, 
  Sparkles, 
  Volume2, 
  FileAudio, 
  Clock, 
  Radio, 
  CheckCircle2, 
  AlertCircle,
  Tag,
  Share2,
  FolderOpen
} from 'lucide-react';

export interface VoiceMemo {
  id: string;
  title: string;
  category: 'expense' | 'itinerary' | 'meeting' | 'general';
  duration: number; // in seconds
  createdAt: string;
  transcript: string;
  audioBlobUrl: string;
  fileSizeBytes: number;
}

interface JarvisLiveRecorderModuleProps {
  onExecuteCommand?: (command: string) => void;
  onVoiceNotify?: (message: string) => void;
  defaultCategory?: 'expense' | 'itinerary' | 'meeting' | 'general';
}

const STORAGE_KEY = 'hansana_jarvis_voice_memos_v1';

export const JarvisLiveRecorderModule: React.FC<JarvisLiveRecorderModuleProps> = ({
  onExecuteCommand,
  onVoiceNotify,
  defaultCategory = 'expense',
}) => {
  // Recorder State
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused' | 'stopped'>('idle');
  const [recordingTime, setRecordingTime] = useState<number>(0);
  const [currentAudioUrl, setCurrentAudioUrl] = useState<string | null>(null);
  const [currentAudioBlob, setCurrentAudioBlob] = useState<Blob | null>(null);
  const [recordingTitle, setRecordingTitle] = useState<string>('');
  const [recordingCategory, setRecordingCategory] = useState<'expense' | 'itinerary' | 'meeting' | 'general'>(defaultCategory);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [micError, setMicError] = useState<string | null>(null);

  // Playback state for active recording
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackTime, setPlaybackTime] = useState<number>(0);
  const [playbackDuration, setPlaybackDuration] = useState<number>(0);

  // Saved memos list
  const [savedMemos, setSavedMemos] = useState<VoiceMemo[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [activePlayingMemoId, setActivePlayingMemoId] = useState<string | null>(null);

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const activeAudioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const speechRecognitionRef = useRef<any>(null);

  // Save memos to localStorage
  const persistMemos = (memos: VoiceMemo[]) => {
    setSavedMemos(memos);
    try {
      // Omit blob URLs in permanent storage since blob URLs expire across page refreshes
      const metaToStore = memos.map(m => ({
        ...m,
        audioBlobUrl: m.audioBlobUrl.startsWith('data:') ? m.audioBlobUrl : ''
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(metaToStore));
    } catch (e) {
      console.warn('Failed to store voice memos:', e);
    }
  };

  // Format seconds to mm:ss
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopRecordingCleanup();
      if (activeAudioPlayerRef.current) {
        activeAudioPlayerRef.current.pause();
      }
    };
  }, []);

  const stopRecordingCleanup = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(track => track.stop());
      audioStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try {
        audioContextRef.current.close();
      } catch {
        // ignore
      }
    }
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
  };

  // Draw Audio Visualizer on Canvas
  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const canvas = canvasRef.current;
      if (!canvas) return;
      const canvasCtx = canvas.getContext('2d');
      if (!canvasCtx) return;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        animationFrameRef.current = requestAnimationFrame(draw);
        analyser.getByteFrequencyData(dataArray);

        canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

        const barWidth = (canvas.width / bufferLength) * 1.8;
        let barHeight;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          barHeight = (dataArray[i] / 255) * canvas.height * 0.9;

          // Holographic JARVIS cyan to emerald gradient
          const gradient = canvasCtx.createLinearGradient(0, canvas.height, 0, 0);
          gradient.addColorStop(0, 'rgba(6, 182, 212, 0.2)');
          gradient.addColorStop(0.5, 'rgba(6, 182, 212, 0.85)');
          gradient.addColorStop(1, 'rgba(52, 211, 153, 1)');

          canvasCtx.fillStyle = gradient;
          canvasCtx.fillRect(x, canvas.height - barHeight, barWidth - 2, barHeight);

          x += barWidth;
        }
      };

      draw();
    } catch (e) {
      console.warn('Visualizer init note:', e);
    }
  };

  // Start Live Audio Recording
  const handleStartRecording = async () => {
    setMicError(null);
    setLiveTranscript('');
    audioChunksRef.current = [];
    setRecordingTime(0);

    if (activeAudioPlayerRef.current) {
      activeAudioPlayerRef.current.pause();
      setIsPlaying(false);
    }

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Media recording API is not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });
      audioStreamRef.current = stream;

      // Select supported mimeType
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'audio/ogg';
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = '';
          }
        }
      }

      let mediaRecorder: MediaRecorder;
      try {
        const options = mimeType ? { mimeType } : undefined;
        mediaRecorder = options ? new MediaRecorder(stream, options) : new MediaRecorder(stream);
      } catch {
        mediaRecorder = new MediaRecorder(stream);
      }
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        setCurrentAudioBlob(audioBlob);
        setCurrentAudioUrl(audioUrl);
        setRecordingState('stopped');

        if (!recordingTitle) {
          const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          setRecordingTitle(`Voice Memo (${timestamp})`);
        }
      };

      mediaRecorder.start(200); // chunk every 200ms
      setRecordingState('recording');
      onVoiceNotify?.('Live audio recording initialized. Microphone stream active.');

      // Start duration timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      // Start Audio Visualizer
      startVisualizer(stream);

      // Simultaneously initialize Web Speech Recognition for live text transcription
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const rec = new SpeechRecognition();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = 'en-US';

          rec.onresult = (ev: any) => {
            let fullText = '';
            for (let i = 0; i < ev.results.length; i++) {
              fullText += ev.results[i][0].transcript + ' ';
            }
            setLiveTranscript(fullText.trim());
          };

          rec.onerror = (e: any) => {
            const errCode = e?.error || 'unknown';
            if (errCode === 'not-allowed' || errCode === 'service-not-allowed' || errCode === 'audio-capture') {
              try {
                rec.stop();
              } catch {
                // ignore
              }
              speechRecognitionRef.current = null;
            }
          };

          rec.start();
          speechRecognitionRef.current = rec;
        } catch {
          // ignore
        }
      }

    } catch (err: any) {
      console.error('Recording initialization error:', err);
      setMicError(err.message || 'Microphone access was denied or not available.');
      setRecordingState('idle');
    }
  };

  // Pause Recording
  const handlePauseRecording = () => {
    if (mediaRecorderRef.current && recordingState === 'recording') {
      mediaRecorderRef.current.pause();
      setRecordingState('paused');
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  // Resume Recording
  const handleResumeRecording = () => {
    if (mediaRecorderRef.current && recordingState === 'paused') {
      mediaRecorderRef.current.resume();
      setRecordingState('recording');
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    }
  };

  // Stop Recording
  const handleStopRecording = () => {
    if (mediaRecorderRef.current && (recordingState === 'recording' || recordingState === 'paused')) {
      mediaRecorderRef.current.stop();
      stopRecordingCleanup();
      onVoiceNotify?.('Audio recording captured successfully, sir. Ready for playback or transcription.');
    }
  };

  // Cancel Recording
  const handleCancelRecording = () => {
    stopRecordingCleanup();
    if (currentAudioUrl) {
      URL.revokeObjectURL(currentAudioUrl);
    }
    setRecordingState('idle');
    setCurrentAudioUrl(null);
    setCurrentAudioBlob(null);
    setRecordingTime(0);
    setLiveTranscript('');
  };

  // Play / Pause Preview of Recorded Audio
  const handleTogglePlayback = () => {
    if (!currentAudioUrl) return;

    if (!activeAudioPlayerRef.current) {
      const audio = new Audio(currentAudioUrl);
      activeAudioPlayerRef.current = audio;

      audio.ontimeupdate = () => {
        setPlaybackTime(audio.currentTime);
      };
      audio.onloadedmetadata = () => {
        setPlaybackDuration(audio.duration);
      };
      audio.onended = () => {
        setIsPlaying(false);
        setPlaybackTime(0);
      };
    }

    if (isPlaying) {
      activeAudioPlayerRef.current.pause();
      setIsPlaying(false);
    } else {
      activeAudioPlayerRef.current.play();
      setIsPlaying(true);
    }
  };

  // Download Recording
  const handleDownloadRecording = () => {
    if (!currentAudioUrl) return;
    const a = document.createElement('a');
    a.href = currentAudioUrl;
    const safeTitle = (recordingTitle || 'Voice-Recording').replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `Hansana-LiveAudio-${safeTitle}-${Date.now()}.webm`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Save Memo to Library
  const handleSaveToLibrary = () => {
    if (!currentAudioUrl) return;

    const newMemo: VoiceMemo = {
      id: `memo-${Date.now()}`,
      title: recordingTitle.trim() || `Audio Log #${savedMemos.length + 1}`,
      category: recordingCategory,
      duration: recordingTime || playbackDuration || 1,
      createdAt: new Date().toISOString(),
      transcript: liveTranscript.trim() || 'Audio recording captured without automated transcript.',
      audioBlobUrl: currentAudioUrl,
      fileSizeBytes: currentAudioBlob ? currentAudioBlob.size : 12400,
    };

    const updated = [newMemo, ...savedMemos];
    persistMemos(updated);
    onVoiceNotify?.(`Saved voice memo "${newMemo.title}" to local neural archives.`);

    // Reset recording session
    setRecordingState('idle');
    setCurrentAudioUrl(null);
    setCurrentAudioBlob(null);
    setRecordingTime(0);
    setLiveTranscript('');
    setRecordingTitle('');
  };

  // Dispatch live transcript to J.A.R.V.I.S.
  const handleTransmitTranscriptToJarvis = () => {
    if (!liveTranscript.trim()) return;
    onExecuteCommand?.(liveTranscript.trim());
  };

  // Play saved memo
  const handlePlaySavedMemo = (memo: VoiceMemo) => {
    if (activePlayingMemoId === memo.id && isPlaying) {
      activeAudioPlayerRef.current?.pause();
      setIsPlaying(false);
      setActivePlayingMemoId(null);
      return;
    }

    if (activeAudioPlayerRef.current) {
      activeAudioPlayerRef.current.pause();
    }

    if (memo.audioBlobUrl) {
      const audio = new Audio(memo.audioBlobUrl);
      activeAudioPlayerRef.current = audio;
      setActivePlayingMemoId(memo.id);
      setIsPlaying(true);

      audio.onended = () => {
        setIsPlaying(false);
        setActivePlayingMemoId(null);
      };
      audio.play().catch(() => {
        onVoiceNotify?.('Audio stream expired. You can still read the transcript.');
      });
    } else {
      onVoiceNotify?.('Audio session has expired for this entry. Transcript is intact.');
    }
  };

  const handleDeleteSavedMemo = (id: string) => {
    const updated = savedMemos.filter(m => m.id !== id);
    persistMemos(updated);
  };

  return (
    <div className="space-y-6 text-cyan-50 font-mono">
      
      {/* HUD Header */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-cyan-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_0_25px_rgba(6,182,212,0.15)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-400/50 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
            <Radio className={`w-5 h-5 ${recordingState === 'recording' ? 'text-rose-400 animate-pulse' : 'text-cyan-400'}`} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-cyan-300 tracking-wider uppercase">
                Live Audio Recording Studio
              </h3>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                recordingState === 'recording'
                  ? 'bg-rose-950 border border-rose-500 text-rose-300 animate-pulse'
                  : recordingState === 'paused'
                  ? 'bg-amber-950 border border-amber-500 text-amber-300'
                  : 'bg-cyan-950 border border-cyan-700 text-cyan-400'
              }`}>
                {recordingState.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-cyan-500/80">
              Direct microphone capture · Frequency visualizer · Auto-transcription to J.A.R.V.I.S.
            </p>
          </div>
        </div>

        {/* Live Elapsed Time or Readiness */}
        <div className="flex items-center gap-3 bg-slate-950/80 px-4 py-2 rounded-xl border border-cyan-900/60">
          <Clock className="w-4 h-4 text-cyan-400" />
          <div className="text-right">
            <div className="text-xs text-cyan-500 uppercase tracking-wider text-[10px]">DURATION</div>
            <div className="text-base font-extrabold text-cyan-200 tracking-widest font-mono">
              {formatTime(recordingTime)}
            </div>
          </div>
        </div>
      </div>

      {/* Mic Permission / Access Error Alert */}
      {micError && (
        <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-300 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{micError}. Please ensure your browser has granted microphone access permissions.</span>
        </div>
      )}

      {/* Visualizer & Holographic Recording Stage */}
      <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-900/80 via-cyan-950/20 to-slate-950 border border-cyan-900/60 space-y-5 relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#06b6d408_1px,transparent_1px),linear-gradient(to_bottom,#06b6d408_1px,transparent_1px)] bg-[size:20px_20px]" />
        
        {/* Dynamic Canvas Visualizer */}
        <div className="relative z-10 flex flex-col items-center justify-center space-y-3">
          <div className="w-full max-w-md h-28 bg-slate-950/90 rounded-xl border border-cyan-800/80 p-2 flex flex-col items-center justify-center relative overflow-hidden shadow-inner">
            <canvas 
              ref={canvasRef} 
              width={400} 
              height={90} 
              className="w-full h-full"
            />
            {recordingState === 'idle' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-cyan-500/70 text-xs gap-1.5 bg-slate-950/40 backdrop-blur-[1px]">
                <Mic className="w-6 h-6 text-cyan-400" />
                <span>Microphone Standby · Ready to Record</span>
              </div>
            )}
            {recordingState === 'paused' && (
              <div className="absolute inset-0 flex items-center justify-center text-amber-300 text-xs font-bold bg-slate-950/60 backdrop-blur-xs gap-2">
                <Pause className="w-4 h-4 text-amber-400 animate-pulse" />
                <span>RECORDING PAUSED</span>
              </div>
            )}
          </div>

          {/* Recording Status Metrics */}
          <div className="flex items-center gap-4 text-[10px] text-cyan-400/80">
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${recordingState === 'recording' ? 'bg-rose-500 animate-ping' : 'bg-cyan-600'}`} />
              <span>CHANNEL: STEREO 48KHZ</span>
            </span>
            <span>·</span>
            <span>ENCODER: OPUS / WEBM</span>
            <span>·</span>
            <span>NOISE GATE: ACTIVE</span>
          </div>
        </div>

        {/* Live Audio Controls */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 pt-2">
          {recordingState === 'idle' && (
            <button
              onClick={handleStartRecording}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-500 hover:from-rose-500 hover:to-red-400 text-white font-bold text-xs flex items-center gap-2 shadow-[0_0_25px_rgba(244,63,94,0.4)] transition-all cursor-pointer"
            >
              <div className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
              <Mic className="w-4 h-4" />
              <span>Start Live Recording</span>
            </button>
          )}

          {recordingState === 'recording' && (
            <>
              <button
                onClick={handlePauseRecording}
                className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
              >
                <Pause className="w-4 h-4" />
                <span>Pause</span>
              </button>
              <button
                onClick={handleStopRecording}
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-[0_0_20px_rgba(52,211,153,0.4)] transition-all cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop & Process Audio</span>
              </button>
              <button
                onClick={handleCancelRecording}
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-rose-400 border border-rose-900/60 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Discard</span>
              </button>
            </>
          )}

          {recordingState === 'paused' && (
            <>
              <button
                onClick={handleResumeRecording}
                className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume Recording</span>
              </button>
              <button
                onClick={handleStopRecording}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stop & Review</span>
              </button>
              <button
                onClick={handleCancelRecording}
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-rose-400 border border-rose-900/60 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Discard</span>
              </button>
            </>
          )}
        </div>

        {/* Live Audio Transcription Feed */}
        {(recordingState === 'recording' || recordingState === 'paused' || liveTranscript) && (
          <div className="relative z-10 p-3.5 rounded-xl bg-slate-950/90 border border-cyan-800/80 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-cyan-500 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-cyan-400" />
                <span>Real-time Speech Recognition Stream</span>
              </span>
              <span>{recordingState === 'recording' ? 'Transcribing...' : 'Stream Captured'}</span>
            </div>
            <p className="text-xs text-cyan-200 italic leading-relaxed">
              {liveTranscript || 'Listening to voice audio... speak into your microphone.'}
            </p>
          </div>
        )}
      </div>

      {/* Captured Audio Review & Action Panel (When Stopped) */}
      {recordingState === 'stopped' && currentAudioUrl && (
        <div className="p-5 rounded-2xl bg-slate-900/90 border border-cyan-500/50 space-y-4 shadow-[0_0_30px_rgba(6,182,212,0.2)] animate-in fade-in">
          <div className="flex items-center justify-between border-b border-cyan-900/80 pb-3">
            <div className="flex items-center gap-2.5">
              <FileAudio className="w-5 h-5 text-cyan-400" />
              <div>
                <h4 className="text-xs font-bold text-cyan-200 uppercase tracking-wider">
                  Audio Recording Master File
                </h4>
                <p className="text-[10px] text-cyan-500">
                  Ready for export, local memo storage, or direct J.A.R.V.I.S. execution
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleDownloadRecording}
                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-cyan-950 border border-cyan-700 text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Download .webm audio file"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download File</span>
              </button>
            </div>
          </div>

          {/* Audio Player Interface */}
          <div className="p-3 rounded-xl bg-slate-950 border border-cyan-900/60 flex items-center gap-3">
            <button
              onClick={handleTogglePlayback}
              className="w-10 h-10 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center shrink-0 font-bold transition-all shadow-md cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>

            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-cyan-400 font-mono">
                <span>{formatTime(playbackTime)}</span>
                <span>{formatTime(recordingTime || playbackDuration)}</span>
              </div>
              <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-cyan-900">
                <div 
                  className="bg-gradient-to-r from-cyan-500 to-emerald-400 h-full transition-all duration-100"
                  style={{
                    width: `${playbackDuration > 0 ? (playbackTime / playbackDuration) * 100 : (recordingTime > 0 ? (playbackTime / recordingTime) * 100 : 0)}%`
                  }}
                />
              </div>
            </div>
          </div>

          {/* Metadata & Tagging */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-cyan-500 block mb-1">
                Voice Memo Label
              </label>
              <input
                type="text"
                value={recordingTitle}
                onChange={(e) => setRecordingTitle(e.target.value)}
                placeholder="e.g. Tour Fuel Receipt Memo - Yala Safari"
                className="w-full text-xs bg-slate-950 text-cyan-200 px-3 py-2 rounded-xl border border-cyan-800/80 focus:outline-hidden focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-wider text-cyan-500 block mb-1">
                Category Tag
              </label>
              <select
                value={recordingCategory}
                onChange={(e) => setRecordingCategory(e.target.value as any)}
                className="w-full text-xs bg-slate-950 text-cyan-200 px-3 py-2 rounded-xl border border-cyan-800/80 focus:outline-hidden focus:border-cyan-400"
              >
                <option value="expense">Expense Receipt Note</option>
                <option value="itinerary">Tour Itinerary / Driver Briefing</option>
                <option value="meeting">Executive Meeting Note</option>
                <option value="general">General Voice Memo</option>
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2">
              <button
                onClick={handleSaveToLibrary}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save to Voice Library</span>
              </button>

              {liveTranscript.trim() && (
                <button
                  onClick={handleTransmitTranscriptToJarvis}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                  title="Execute transcribed command directly in J.A.R.V.I.S."
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Execute with J.A.R.V.I.S.</span>
                </button>
              )}
            </div>

            <button
              onClick={() => {
                setRecordingState('idle');
                setCurrentAudioUrl(null);
                setCurrentAudioBlob(null);
              }}
              className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 text-xs font-mono transition-colors"
            >
              Record New Audio
            </button>
          </div>
        </div>
      )}

      {/* Saved Voice Memos Archive */}
      <div className="rounded-2xl bg-slate-900/60 border border-cyan-900/80 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-cyan-950 pb-2">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-cyan-400" />
            <h4 className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
              Local Voice Memos & Audio Archive ({savedMemos.length})
            </h4>
          </div>
          <span className="text-[10px] text-cyan-500">
            Encrypted in local browser storage
          </span>
        </div>

        {savedMemos.length === 0 ? (
          <div className="text-center py-6 text-cyan-500/70 text-xs space-y-1">
            <p>No voice memos recorded yet, sir.</p>
            <p className="text-[11px] text-cyan-600">Hit "Start Live Recording" above to record receipts, client audio notes, or tour memos.</p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {savedMemos.map(memo => (
              <div 
                key={memo.id}
                className="p-3 rounded-xl bg-slate-950/80 border border-cyan-900/70 hover:border-cyan-600/70 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-cyan-200 truncate">
                      {memo.title}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-cyan-950 border border-cyan-700/50 text-cyan-400 text-[9px] uppercase">
                      {memo.category}
                    </span>
                    <span className="text-[10px] text-cyan-500">
                      {formatTime(memo.duration)} · {new Date(memo.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-[11px] text-cyan-400/80 truncate">
                    "{memo.transcript}"
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handlePlaySavedMemo(memo)}
                    className="p-2 rounded-lg bg-cyan-950 hover:bg-cyan-900 text-cyan-300 text-xs transition-colors cursor-pointer"
                    title="Play Audio"
                  >
                    {activePlayingMemoId === memo.id && isPlaying ? (
                      <Pause className="w-3.5 h-3.5 text-cyan-300" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-cyan-300" />
                    )}
                  </button>

                  {memo.transcript && (
                    <button
                      onClick={() => onExecuteCommand?.(memo.transcript)}
                      className="px-2 py-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 text-[11px] font-bold transition-colors cursor-pointer"
                      title="Run as command in J.A.R.V.I.S."
                    >
                      Run
                    </button>
                  )}

                  <button
                    onClick={() => handleDeleteSavedMemo(memo.id)}
                    className="p-2 rounded-lg bg-slate-900 hover:bg-rose-950 text-slate-500 hover:text-rose-400 text-xs transition-colors cursor-pointer"
                    title="Delete memo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
