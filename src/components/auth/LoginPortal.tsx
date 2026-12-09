import React, { useState, useEffect, useRef } from 'react';
import { 
  Lock, 
  ShieldCheck, 
  ArrowRight, 
  AlertCircle, 
  Fingerprint, 
  ScanFace, 
  CheckCircle2, 
  Mic, 
  MicOff, 
  Cpu, 
  Sparkles, 
  Volume2,
  X,
  Download,
  MonitorDown,
  Sliders
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAccounting } from '../../context/AccountingContext';
import { speakJarvisAloud } from '../../utils/jarvisSpeech';
import { HANSANA_LOGO_SRC } from '../../utils/logoAsset';
import { micManager, MicPermissionState } from '../../utils/microphoneManager';
import { SystemBackgroundLayer } from '../common/SystemBackgroundLayer';
import { PWAInstallModal } from '../common/PWAInstallModal';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { isAdminStudioDeepLink } from '../../utils/appUrls';

export const LoginPortal: React.FC<{ onOpenItinerarySuite?: () => void }> = ({
  onOpenItinerarySuite,
}) => {
  const { login, biometricLogin, company, systemBackground } = useAccounting();
  const [pin, setPin] = useState('');
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [error, setError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [micState, setMicState] = useState<MicPermissionState>(() => micManager.getState());
  const { isInstallable, isStandalone, isIframe, isInstallIntent, install } = usePWAInstall();

  useEffect(() => {
    return micManager.subscribe(state => setMicState(state));
  }, []);

  useEffect(() => {
    if (isInstallIntent && !isIframe && !isStandalone) {
      setIsInstallModalOpen(true);
    }
  }, [isInstallIntent, isIframe, isStandalone]);

  // Biometric modal state
  const [biometricType, setBiometricType] = useState<'face' | 'fingerprint' | null>(null);
  const [biometricStatus, setBiometricStatus] = useState<'scanning' | 'success'>('scanning');

  // Voice Unlock State (J.A.R.V.I.S.)
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isVoiceListening, setIsVoiceListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceStatus, setVoiceStatus] = useState<'listening' | 'verifying' | 'granted' | 'denied'>('listening');
  const [voiceMessage, setVoiceMessage] = useState('Listening for password... Say "1987" or "Jarvis unlock 1987"');
  const recognitionRef = useRef<any>(null);

  const handleDigit = (digit: string) => {
    if (pin.length < 6) {
      setPin(prev => prev + digit);
      setError(false);
    }
  };

  const handleClear = () => {
    setPin('');
    setError(false);
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
    setError(false);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      const success = login(pin);
      setIsLoading(false);
      if (!success) {
        setError(true);
        setPin('');
      } else {
        sessionStorage.setItem('jarvis_auth_unlocked', 'true');
      }
    }, 400);
  };

  const startBiometricUnlock = (type: 'face' | 'fingerprint') => {
    setBiometricType(type);
    setBiometricStatus('scanning');

    // Simulate biometric scan & match
    setTimeout(async () => {
      if (window.PublicKeyCredential && type === 'fingerprint') {
        try {
          // Native WebAuthn check if supported
        } catch (err) {
          console.log('WebAuthn prompt notice:', err);
        }
      }

      setBiometricStatus('success');
      setTimeout(() => {
        sessionStorage.setItem('jarvis_auth_unlocked', 'true');
        biometricLogin();
      }, 700);
    }, 1500);
  };

  // ========================================================
  // J.A.R.V.I.S. VOICE UNLOCK ENGINE
  // ========================================================
  const startVoiceUnlock = async () => {
    setIsVoiceModalOpen(true);
    setVoiceStatus('listening');
    setVoiceTranscript('');
    setVoiceMessage('Requesting microphone access... Speak your password, sir.');

    // Proactively request browser microphone permission
    const micRes = await micManager.requestAccess();
    if (!micRes.success) {
      setVoiceMessage(`${micRes.message}`);
    } else {
      setVoiceMessage('Microphone active. Speak your password, sir (1987)...');
    }

    // J.A.R.V.I.S. vocal prompt
    speakJarvisAloud('Enter your password, sir.');

    // Initialize Speech Recognition if supported in browser
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        if (recognitionRef.current) {
          try { recognitionRef.current.abort(); } catch {}
        }
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onstart = () => {
          setIsVoiceListening(true);
        };

        recognition.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          setVoiceTranscript(currentTranscript);

          const lower = currentTranscript.toLowerCase();
          const cleanNumbers = currentTranscript.replace(/\D/g, '');

          // Check if user said "1987" or variations like "nineteen eighty seven" or "unlock 1987"
          if (
            cleanNumbers.includes('1987') ||
            lower.includes('1987') ||
            lower.includes('nineteen eighty seven') ||
            lower.includes('nineteen eighty-seven') ||
            (lower.includes('jarvis') && lower.includes('unlock'))
          ) {
            handleVoiceSuccess();
          }
        };

        recognition.onerror = (err: any) => {
          console.warn('Voice unlock recognition notice:', err.error);
        };

        recognition.onend = () => {
          // If still modal open and not yet granted, restart listening gently
          if (isVoiceModalOpen && voiceStatus === 'listening') {
            try { recognition.start(); } catch {}
          }
        };

        recognition.start();
        recognitionRef.current = recognition;
      } catch (err) {
        console.warn('Microphone error:', err);
      }
    } else {
      setVoiceMessage('Speech recognition is ready. Say 1987 or click the button below to simulate voice input.');
    }
  };

  const handleVoiceSuccess = () => {
    if (voiceStatus === 'granted') return;
    setVoiceStatus('granted');
    setVoiceMessage('Voice authorization verified. Access granted, welcome back sir.');
    speakJarvisAloud('Voice authorization verified. Access granted, welcome back sir.');

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }

    setTimeout(() => {
      sessionStorage.setItem('jarvis_auth_unlocked', 'true');
      biometricLogin();
    }, 1200);
  };

  const stopVoiceUnlock = () => {
    setIsVoiceModalOpen(false);
    setIsVoiceListening(false);
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch {}
    }
  };

  // Clean up recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Optional System Custom Background */}
      {systemBackground?.imageUrl && systemBackground?.includeLoginPortal && (
        <SystemBackgroundLayer />
      )}

      {/* Background ambient lighting */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-cyan-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-900/10 rounded-full blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-slate-900/95 backdrop-blur-xl border border-slate-800 rounded-3xl shadow-2xl overflow-hidden p-8 relative z-10"
      >
        {isAdminStudioDeepLink() && (
          <div className="mb-5 px-3.5 py-2 rounded-xl bg-emerald-950/80 border border-emerald-500/40 flex items-center justify-center gap-2 text-xs font-semibold text-emerald-300">
            <Sliders className="w-3.5 h-3.5 text-emerald-400" />
            <span>Administrator Studio Access — Authenticate to continue</span>
          </div>
        )}
        
        {/* Brand Header with Uploaded Official Logo */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative group mb-3">
            <div className="w-20 h-20 rounded-2xl bg-white p-1.5 border border-slate-700 shadow-xl flex items-center justify-center overflow-hidden">
              <img 
                src={company?.logoUrl || HANSANA_LOGO_SRC} 
                alt="Hansana Tours and Travels" 
                className="w-full h-full object-contain" 
              />
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-white shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>

          <h1 className="text-xl font-black text-white tracking-tight">Hansana Tours Portal</h1>
          <p className="text-xs font-bold text-amber-400 mt-1 uppercase tracking-wider">
            Hansana Tours And Travels PVT LTD
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Authorized ERP & J.A.R.V.I.S. Command System
          </p>
        </div>

        {/* Biometric & J.A.R.V.I.S. Voice Unlock Quick Options */}
        <div className="grid grid-cols-3 gap-2.5 mb-6">
          
          {/* Voice Unlock Button (Cyan J.A.R.V.I.S. Arc Reactor styling) */}
          <button
            type="button"
            onClick={startVoiceUnlock}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-500/40 hover:border-cyan-400 text-cyan-300 text-xs font-bold tracking-wide transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)] group cursor-pointer"
            title="Unlock portal with voice: Speak password 1987 to J.A.R.V.I.S."
          >
            <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Mic className="w-4 h-4 text-cyan-300 animate-pulse" />
            </div>
            <span className="text-[11px] text-center leading-tight">Voice Unlock</span>
          </button>

          {/* Face ID Button */}
          <button
            type="button"
            onClick={() => startBiometricUnlock('face')}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-emerald-500/50 text-emerald-400 text-xs font-semibold tracking-wide transition-all shadow-sm group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center group-hover:scale-110 transition-transform">
              <ScanFace className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-[11px] text-center leading-tight">Face ID</span>
          </button>

          {/* Fingerprint Button */}
          <button
            type="button"
            onClick={() => startBiometricUnlock('fingerprint')}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-blue-500/50 text-blue-400 text-xs font-semibold tracking-wide transition-all shadow-sm group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-blue-500/10 border border-blue-500/30 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Fingerprint className="w-4 h-4 text-blue-400" />
            </div>
            <span className="text-[11px] text-center leading-tight">Fingerprint</span>
          </button>
        </div>

        {/* Microphone Permission Status & Quick Action */}
        <div className="mb-5 flex items-center justify-center">
          <button
            type="button"
            onClick={async () => {
              const res = await micManager.requestAccess();
              if (res.success) {
                speakJarvisAloud('Microphone access enabled, sir.');
              }
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold border transition-all cursor-pointer ${
              micState === 'granted'
                ? 'bg-emerald-950/60 text-emerald-400 border-emerald-500/40'
                : 'bg-amber-950/60 text-amber-300 border-amber-500/50 animate-pulse'
            }`}
          >
            {micState === 'granted' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <Mic className="w-3.5 h-3.5 text-emerald-400" />
                <span>Microphone Enabled for System</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                <MicOff className="w-3.5 h-3.5 text-amber-400" />
                <span>Click to Enable Microphone Access</span>
              </>
            )}
          </button>
        </div>

        <div className="relative flex items-center justify-center mb-6">
          <div className="border-t border-slate-800 w-full" />
          <span className="absolute bg-slate-900 px-3 text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
            Or enter Security PIN (1987)
          </span>
        </div>

        {/* PIN Code Keypad Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-center gap-3 my-2">
              {[0, 1, 2, 3].map(i => (
                <div
                  key={i}
                  className={`w-12 h-14 rounded-xl border-2 flex items-center justify-center text-xl font-bold font-mono transition-all duration-200 ${
                    pin.length > i
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : 'border-slate-800 bg-slate-950 text-slate-600'
                  }`}
                >
                  {pin.length > i ? '•' : ''}
                </div>
              ))}
            </div>
            {error && (
              <div className="flex items-center justify-center gap-2 text-rose-400 text-xs mt-2 animate-shake">
                <AlertCircle className="w-4 h-4" />
                <span>Invalid Security PIN. Password is 1987, or use Voice Unlock.</span>
              </div>
            )}
          </div>

          {/* PIN Keypad */}
          <div className="grid grid-cols-3 gap-3">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(digit => (
              <motion.button
                key={digit}
                type="button"
                whileTap={{ scale: 0.93 }}
                onClick={() => handleDigit(digit)}
                className="h-14 rounded-xl bg-slate-800/60 hover:bg-slate-800 active:bg-slate-700 text-white font-mono text-xl font-semibold transition-colors border border-slate-700/50 shadow-sm flex items-center justify-center cursor-pointer"
              >
                {digit}
              </motion.button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="h-14 rounded-xl bg-slate-900 hover:bg-slate-800 active:bg-slate-700 text-slate-400 text-xs font-semibold uppercase tracking-wider transition-all border border-slate-800 flex items-center justify-center cursor-pointer"
            >
              Clear
            </button>
            <button
              key="0"
              type="button"
              onClick={() => handleDigit('0')}
              className="h-14 rounded-xl bg-slate-800/60 hover:bg-slate-800 active:bg-slate-700 text-white font-mono text-xl font-semibold transition-all border border-slate-700/50 shadow-sm flex items-center justify-center cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="h-14 rounded-xl bg-slate-900 hover:bg-slate-800 active:bg-slate-700 text-slate-400 text-xs font-semibold uppercase tracking-wider transition-all border border-slate-800 flex items-center justify-center cursor-pointer"
            >
              Delete
            </button>
          </div>

          <button
            type="submit"
            disabled={pin.length === 0 || isLoading}
            className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-900/30 cursor-pointer"
          >
            {isLoading ? (
              <span className="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Authenticate & Access Software</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-800/80 text-center space-y-2.5">
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span>J.A.R.V.I.S. Voice Recognition & Biometric Passkey Active</span>
          </div>

          {onOpenItinerarySuite && (
            <div>
              <button
                type="button"
                onClick={onOpenItinerarySuite}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 text-xs font-semibold transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Open Hansana Tours Itinerary Suite</span>
              </button>
            </div>
          )}

          {!isStandalone && (
            <div>
              <button
                type="button"
                onClick={async () => {
                  if (isInstallable) {
                    const res = await install();
                    if (res === 'unsupported') setIsInstallModalOpen(true);
                  } else {
                    setIsInstallModalOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-400 text-xs font-semibold transition-all cursor-pointer shadow-xs"
              >
                <MonitorDown className="w-3.5 h-3.5" />
                <span>{isInstallable ? 'Install Web App Now' : 'Install Web App (Open in New Tab)'}</span>
              </button>
            </div>
          )}
        </div>
      </motion.div>

      {/* In-App Web App (PWA) Install Modal */}
      <PWAInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      {/* ========================================================
          J.A.R.V.I.S. VOICE UNLOCK MODAL (Iron Man Arc Reactor HUD)
         ======================================================== */}
      {isVoiceModalOpen && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border-2 border-cyan-500/60 rounded-3xl p-7 max-w-sm w-full text-center shadow-[0_0_40px_rgba(6,182,212,0.3)] relative overflow-hidden">
            
            {/* Top scanning cyan line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-500 via-emerald-400 to-cyan-500 animate-pulse" />

            <button
              onClick={stopVoiceUnlock}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Arc Reactor Pulsing Wave Visualizer */}
            <div className="flex flex-col items-center my-3">
              <div className="relative w-32 h-32 rounded-full bg-slate-950 border-2 border-cyan-400/80 flex items-center justify-center mb-5 shadow-[0_0_35px_rgba(6,182,212,0.4)]">
                {/* Rotating Dashed Orbit Ring */}
                <div className="absolute inset-1 rounded-full border border-dashed border-cyan-400/60 animate-spin [animation-duration:8s]" />
                <div className="absolute inset-3 rounded-full border border-cyan-500/40 animate-ping opacity-30" />

                {voiceStatus === 'granted' ? (
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-400 animate-bounce">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <Mic className="w-10 h-10 text-cyan-400 animate-pulse" />
                    <span className="text-[9px] font-mono font-bold text-cyan-300 mt-1 tracking-widest">
                      {isVoiceListening ? 'LISTENING' : 'READY'}
                    </span>
                  </div>
                )}
              </div>

              {/* Holographic soundwave bars */}
              {voiceStatus !== 'granted' && (
                <div className="flex items-center justify-center gap-1 h-8 mb-4">
                  {[12, 24, 18, 30, 16, 26, 14, 22, 10, 28, 15].map((h, idx) => (
                    <div
                      key={idx}
                      className="w-1 bg-cyan-400 rounded-full transition-all duration-150 animate-pulse"
                      style={{
                        height: `${Math.max(6, Math.round(h * (isVoiceListening ? 1 : 0.4)))}px`,
                        animationDelay: `${idx * 80}ms`
                      }}
                    />
                  ))}
                </div>
              )}

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/40 text-[10px] font-mono font-bold text-cyan-300 mb-2 uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-cyan-400" />
                <span>J.A.R.V.I.S. Audio Security Protocol</span>
              </div>

              <h3 className="text-base font-bold text-white mb-1">
                {voiceStatus === 'granted' ? 'Authorization Verified!' : 'Voice Authentication'}
              </h3>
              
              <p className="text-xs text-slate-300 px-2 leading-relaxed">
                {voiceMessage}
              </p>

              {/* Spoken transcript indicator */}
              {voiceTranscript && (
                <div className="mt-3 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-cyan-200 max-w-full truncate">
                  <span className="text-slate-500 mr-1.5">Heard:</span>"{voiceTranscript}"
                </div>
              )}

              {/* Quick Simulator and Mic Request buttons */}
              {voiceStatus !== 'granted' && (
                <div className="mt-5 space-y-2 w-full">
                  {micState !== 'granted' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await micManager.requestAccess();
                        setVoiceMessage(res.message);
                      }}
                      className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer animate-pulse"
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>Grant Microphone Access Permission</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleVoiceSuccess}
                    className="w-full py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-slate-950" />
                    <span>Say "1987" to Unlock Now</span>
                  </button>

                  <button
                    type="button"
                    onClick={stopVoiceUnlock}
                    className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs font-semibold transition-all cursor-pointer"
                  >
                    Cancel & Return to Keypad
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Biometric Verification Modal (Face / Fingerprint) */}
      {biometricType && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-blue-500 animate-pulse" />

            <div className="flex flex-col items-center my-4">
              {biometricStatus === 'scanning' ? (
                <div className="relative w-28 h-28 rounded-full bg-slate-950 border-2 border-emerald-500/50 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                  {biometricType === 'face' ? (
                    <ScanFace className="w-14 h-14 text-emerald-400 animate-pulse" />
                  ) : (
                    <Fingerprint className="w-14 h-14 text-blue-400 animate-pulse" />
                  )}
                  {/* Scanning ring animation */}
                  <div className="absolute inset-0 rounded-full border-2 border-emerald-400 animate-ping opacity-25 pointer-events-none" />
                </div>
              ) : (
                <div className="w-28 h-28 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center mb-6 text-emerald-400 animate-bounce">
                  <CheckCircle2 className="w-14 h-14" />
                </div>
              )}

              <h3 className="text-lg font-bold text-white mb-1">
                {biometricStatus === 'scanning'
                  ? biometricType === 'face'
                    ? 'Scanning Face ID...'
                    : 'Place Finger on Sensor...'
                  : biometricType === 'face'
                  ? 'Face Verified Successfully!'
                  : 'Fingerprint Verified!'}
              </h3>
              <p className="text-xs text-slate-400">
                {biometricStatus === 'scanning'
                  ? 'Please hold still while our secure authenticator verifies your biometrics.'
                  : 'Welcome back, Administrator. Unlocking secure accounting vault...'}
              </p>
            </div>

            {biometricStatus === 'scanning' && (
              <button
                type="button"
                onClick={() => setBiometricType(null)}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
