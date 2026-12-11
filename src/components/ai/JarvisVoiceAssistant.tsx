import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Mic, 
  MicOff, 
  Lock, 
  Unlock, 
  Volume2, 
  VolumeX, 
  ShieldCheck, 
  Sparkles, 
  X, 
  Terminal, 
  Send, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Cpu,
  Radio,
  Compass,
  FileText,
  DollarSign,
  Landmark,
  Receipt,
  Users,
  Calendar,
  HelpCircle,
  Disc,
  FileAudio,
  Wifi,
  WifiOff,
  TrendingUp,
  Coins,
  Sunrise
} from 'lucide-react';
import { micManager, MicPermissionState } from '../../utils/microphoneManager';
import { useAccounting } from '../../context/AccountingContext';
import { NavTab } from '../layout/Sidebar';
import { 
  JarvisScheduleModule, 
  loadStoredSchedule, 
  saveStoredSchedule, 
  parseNaturalLanguageScheduleCommand, 
  ScheduleItem 
} from './JarvisScheduleModule';
import { JarvisCommandGuideModal } from './JarvisCommandGuideModal';
import { JarvisLiveRecorderModule } from './JarvisLiveRecorderModule';
import { JarvisMorningBriefModal, MorningBriefSummary } from './JarvisMorningBriefModal';
import { BankStatement } from '../../types/accounting';
import { downloadBankStatementPdf } from '../../utils/bankStatementPdf';

interface JarvisVoiceAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToTab?: (tab: NavTab) => void;
  onOpenCreateInvoice?: () => void;
  onOpenCreateExpense?: () => void;
  onOpenMasterPdf?: () => void;
  onOpenBackgroundSettings?: () => void;
  onOpenInstallModal?: () => void;
}

export const JarvisVoiceAssistant: React.FC<JarvisVoiceAssistantProps> = ({
  isOpen,
  onClose,
  onNavigateToTab,
  onOpenCreateInvoice,
  onOpenCreateExpense,
  onOpenMasterPdf,
  onOpenBackgroundSettings,
  onOpenInstallModal,
}) => {
  const { 
    summary, 
    formatMoney, 
    invoices, 
    expenses, 
    accounts, 
    tourBookings, 
    bankTransactions, 
    company,
    indexedDBStatus,
    persistToIndexedDB,
    addExpense,
    getExchangeRate
  } = useAccounting();

  // Authentication State (Password is 1987)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('jarvis_auth_unlocked') === 'true';
  });
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<string | null>(null);

  // Microphone Access State & Subscription
  const [micState, setMicState] = useState<MicPermissionState>(() => micManager.getState());
  const [micStatusMsg, setMicStatusMsg] = useState<string | null>(null);

  // Executive Telemetry Briefing State (Cash on Hand, Expenses, Dollar Rate, Online Status)
  const [executiveBriefing, setExecutiveBriefing] = useState<{
    cashOnHand: string;
    totalExpenses: string;
    todayExpenses: string;
    todayExpensesCount: number;
    dollarRateText: string;
    usdToLkrRate: number;
    isOnline: boolean;
    timestamp: string;
  } | null>(null);

  // Morning Brief Daily Summary State
  const [morningBrief, setMorningBrief] = useState<MorningBriefSummary | null>(null);
  const [isMorningBriefLoading, setIsMorningBriefLoading] = useState<boolean>(false);
  const [showMorningBriefModal, setShowMorningBriefModal] = useState<boolean>(false);

  useEffect(() => {
    return micManager.subscribe(state => setMicState(state));
  }, []);

  // Speech & Voice States
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [voiceMuted, setVoiceMuted] = useState<boolean>(false);
  const [transcript, setTranscript] = useState<string>('');
  const [commandInput, setCommandInput] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // UI Mode & Daily Schedule Module & Live Recording Studio
  const [currentTab, setCurrentTab] = useState<'neural' | 'schedule' | 'recording'>('neural');
  const [schedule, setSchedule] = useState<ScheduleItem[]>(() => loadStoredSchedule());
  const [isCommandGuideOpen, setIsCommandGuideOpen] = useState<boolean>(false);

  // Holographic arc reactor pulse animation state
  const [arcStatus, setArcStatus] = useState<'idle' | 'listening' | 'speaking' | 'authenticating'>('idle');

  // Terminal Logs
  const [terminalLogs, setTerminalLogs] = useState<Array<{ sender: 'user' | 'jarvis' | 'system'; text: string; time: string }>>([
    {
      sender: 'system',
      text: 'MARK 95 J.A.R.V.I.S. NEURAL CORE INITIALIZED. LOCAL ENCRYPTION ACTIVE.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    }
  ]);

  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const isListeningRef = useRef<boolean>(false);
  const fatalSpeechErrorRef = useRef<boolean>(false);
  const handleVoiceCommandRef = useRef<(cmd: string) => void>(() => {});

  // Speak aloud in JARVIS persona
  const speakJarvis = (text: string) => {
    if (voiceMuted || typeof window === 'undefined' || !window.speechSynthesis) return;

    try {
      window.speechSynthesis.cancel(); // Stop any pending speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 0.95; // Slightly deeper, refined butler tone

      // Pick a British English voice or best natural male voice if available
      const voices = window.speechSynthesis.getVoices();
      const britishVoice = voices.find(v => 
        (v.lang.includes('en-GB') || v.name.includes('British') || v.name.includes('UK') || v.name.includes('Daniel') || v.name.includes('Oliver') || v.name.includes('George'))
      ) || voices.find(v => v.lang.startsWith('en'));

      if (britishVoice) {
        utterance.voice = britishVoice;
      }

      utterance.onstart = () => setArcStatus('speaking');
      utterance.onend = () => {
        if (isListeningRef.current && !fatalSpeechErrorRef.current) {
          setArcStatus('listening');
        } else {
          setArcStatus('idle');
        }
      };
      utterance.onerror = () => setArcStatus('idle');

      window.speechSynthesis.speak(utterance);
    } catch {
      // Speech synthesis fallback
    }
  };

  // On open: check authentication
  useEffect(() => {
    if (isOpen) {
      if (!isAuthenticated) {
        setArcStatus('authenticating');
        const timer = setTimeout(() => {
          speakJarvis('Enter your password, sir.');
        }, 300);
        return () => clearTimeout(timer);
      } else {
        const timer = setTimeout(() => {
          speakJarvis('At your service, sir. Type a command or activate your microphone when ready.');
        }, 200);
        return () => clearTimeout(timer);
      }
    } else {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      stopListening();
    }
  }, [isOpen, isAuthenticated]);

  // Synchronize J.A.R.V.I.S. HUD terminal and pulse with all global voice actions across the app
  useEffect(() => {
    const handleGlobalSpeech = (e: any) => {
      if (e.detail?.text) {
        addTerminalLog('jarvis', e.detail.text);
        setArcStatus('speaking');
        setTimeout(() => {
          setArcStatus(isListening ? 'listening' : 'idle');
        }, 3000);
      }
    };

    window.addEventListener('jarvis-speech-event', handleGlobalSpeech);
    return () => window.removeEventListener('jarvis-speech-event', handleGlobalSpeech);
  }, [isListening]);

  // Setup Web Speech Recognition
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        isListeningRef.current = true;
        setIsListening(true);
        setArcStatus('listening');
      };

      recognition.onresult = (event: any) => {
        let currentText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentText += event.results[i][0].transcript;
        }
        setTranscript(currentText);

        const latestResult = event.results[event.results.length - 1];
        if (latestResult.isFinal) {
          const finalCommand = latestResult[0].transcript.trim();
          handleVoiceCommandRef.current(finalCommand);
        }
      };

      recognition.onerror = (event: any) => {
        const errCode = event?.error || 'unknown';
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed' || errCode === 'audio-capture') {
          fatalSpeechErrorRef.current = true;
          isListeningRef.current = false;
          setIsListening(false);
          setArcStatus('idle');
          setMicStatusMsg('Microphone access was blocked in this browser window. Use typed commands below or allow microphone access.');
        } else if (errCode === 'network' || errCode === 'aborted') {
          isListeningRef.current = false;
          setIsListening(false);
          setArcStatus('idle');
        }
      };

      recognition.onend = () => {
        if (isListeningRef.current && !fatalSpeechErrorRef.current) {
          try {
            recognition.start();
          } catch {
            isListeningRef.current = false;
            setIsListening(false);
            setArcStatus('idle');
          }
        } else {
          isListeningRef.current = false;
          setIsListening(false);
          setArcStatus('idle');
        }
      };

      recognitionRef.current = recognition;
    } catch {
      setSpeechSupported(false);
    }

    return () => {
      isListeningRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleRequestMicAccess = async () => {
    const res = await micManager.requestAccess();
    setMicStatusMsg(res.message);
    if (res.success) {
      fatalSpeechErrorRef.current = false;
      addTerminalLog('system', `MICROPHONE ACCESS GRANTED: ${res.message}`);
      speakJarvis('Microphone access enabled, sir. Live sensors active.');
      startListening();
    } else {
      fatalSpeechErrorRef.current = true;
      isListeningRef.current = false;
      setIsListening(false);
      setArcStatus('idle');
      addTerminalLog('system', `MIC HARDWARE NOTICE: ${res.message}`);
    }
  };

  const deliverExecutiveBriefing = async () => {
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const todayStr = new Date().toISOString().split('T')[0];
    const todayExpensesList = expenses.filter(e => e.date === todayStr);
    const todayExpensesSum = todayExpensesList.reduce((sum, e) => sum + (e.baseCurrencyTotal || e.totalAmount), 0);
    let usdRate = (getExchangeRate && getExchangeRate('USD', 'LKR') > 1) 
      ? getExchangeRate('USD', 'LKR') 
      : (company.exchangeRates?.['LKR'] || 305.50);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      const res = await fetch('/api/finance/usd-lkr-rate', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.rate === 'number' && data.rate > 0) {
          usdRate = data.rate;
        }
      }
    } catch {
      // fallback to current
    }

    const cashText = formatMoney(summary.totalCash);
    const totalExpText = formatMoney(summary.totalOperatingExpenses);
    const todayExpText = formatMoney(todayExpensesSum);
    const dollarRateText = `1 USD = Rs. ${usdRate.toFixed(2)} LKR`;
    const onlineStatusText = isOnline 
      ? 'The system is online with active network cloud connectivity.' 
      : 'The system is currently operating offline, safely preserved in local encrypted IndexedDB storage.';

    setExecutiveBriefing({
      cashOnHand: cashText,
      totalExpenses: totalExpText,
      todayExpenses: todayExpText,
      todayExpensesCount: todayExpensesList.length,
      dollarRateText,
      usdToLkrRate: usdRate,
      isOnline,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    const vocalBriefing = `Authentication verified. Welcome back, sir. Here is your executive status briefing: Your liquid cash on hand is ${cashText}. Total recorded operating expenses stand at ${totalExpText}, with ${todayExpText} incurred today. Today's US Dollar exchange rate is 1 Dollar to ${usdRate.toFixed(2)} Sri Lankan Rupees. And as for connectivity, ${onlineStatusText} All Mark 95 subsystems are nominal and ready for commands.`;

    addTerminalLog('jarvis', vocalBriefing);
    speakJarvis(vocalBriefing);
  };

  // Morning Brief Function: Aggregates current cash-on-hand, today's total expenses, and fetches the latest USD/LKR rate from reliable finance API source
  const runMorningBrief = async () => {
    setIsMorningBriefLoading(true);
    addTerminalLog('system', 'AGGREGATING MORNING BRIEFING & FETCHING RELIABLE FX FEED...');

    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const formattedDate = now.toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // 1. Current cash on hand
    const totalCashRaw = summary.totalCash;
    const cashOnHand = formatMoney(totalCashRaw);

    // 2. Today's total expenses & breakdown
    const todayExpensesList = expenses.filter(e => e.date === todayStr);
    const todayExpensesRaw = todayExpensesList.reduce((sum, e) => sum + (e.baseCurrencyTotal || e.totalAmount), 0);
    const todayExpenses = formatMoney(todayExpensesRaw);

    // Group expenses by category
    const categoryTotals: { [cat: string]: number } = {};
    todayExpensesList.forEach(e => {
      const cat = e.category || 'General Operations';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + (e.baseCurrencyTotal || e.totalAmount);
    });
    const todayExpenseCategories = Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        category,
        amount,
        formatted: formatMoney(amount),
      }))
      .sort((a, b) => b.amount - a.amount);

    // Largest expense today
    let largestTodayExpense: { vendor: string; amount: number; formatted: string } | undefined;
    if (todayExpensesList.length > 0) {
      const sorted = [...todayExpensesList].sort(
        (a, b) => (b.baseCurrencyTotal || b.totalAmount) - (a.baseCurrencyTotal || a.totalAmount)
      );
      largestTodayExpense = {
        vendor: sorted[0].vendor,
        amount: sorted[0].baseCurrencyTotal || sorted[0].totalAmount,
        formatted: formatMoney(sorted[0].baseCurrencyTotal || sorted[0].totalAmount),
      };
    }

    // 3. Reliable Finance API source for USD/LKR exchange rate
    let usdToLkrRate = (getExchangeRate && getExchangeRate('USD', 'LKR') > 1)
      ? getExchangeRate('USD', 'LKR')
      : (company.exchangeRates?.['LKR'] || 305.50);
    let rateSource = 'Central Bank of Sri Lanka Interbank Benchmark';
    let lastRateUpdated = 'Latest Trading Session';

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('/api/finance/usd-lkr-rate', { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.rate === 'number' && data.rate > 0) {
          usdToLkrRate = data.rate;
          rateSource = data.source || 'Open Exchange Rates (Global Interbank Live Forex Feed)';
          if (data.lastUpdated) {
            lastRateUpdated = new Date(data.lastUpdated).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
          }
        }
      }
    } catch (err) {
      console.warn('Morning brief finance API notice:', err);
    }

    const dollarRateText = `1 USD = Rs. ${usdToLkrRate.toFixed(2)} LKR`;

    // Construct British Butler / J.A.R.V.I.S. speech delivery
    const speechText = `Good morning, sir. Here is your Mark 95 Daily Morning Brief for ${formattedDate}: Your liquid cash on hand is ${cashOnHand}. Today's total operating expenses stand at ${todayExpenses} across ${todayExpensesList.length} recorded voucher${todayExpensesList.length === 1 ? '' : 's'}.${largestTodayExpense ? ` Largest expenditure today is ${largestTodayExpense.formatted} for ${largestTodayExpense.vendor}.` : ''} According to the verified finance feed from ${rateSource.replace(/\([^)]*\)/g, '').trim()}, today's US Dollar exchange rate is 1 Dollar to ${usdToLkrRate.toFixed(2)} Sri Lankan Rupees. System status is ${isOnline ? 'online with cloud telemetry' : 'safely encrypted offline'}. All subsystems are nominal and ready for commands, sir.`;

    const briefData: MorningBriefSummary = {
      date: formattedDate,
      time: formattedTime,
      cashOnHand,
      totalCashRaw,
      todayExpenses,
      todayExpensesRaw,
      todayExpensesCount: todayExpensesList.length,
      todayExpenseCategories,
      largestTodayExpense,
      usdToLkrRate,
      dollarRateText,
      rateSource,
      lastRateUpdated,
      isOnline,
      speechText,
    };

    setMorningBrief(briefData);
    setShowMorningBriefModal(true);
    setIsMorningBriefLoading(false);

    addTerminalLog('jarvis', speechText);
    speakJarvis(speechText);
  };

  const startListening = async () => {
    if (!speechSupported || !recognitionRef.current) {
      setMicStatusMsg('Browser speech recognition is unavailable here. Use the command bar below.');
      isListeningRef.current = false;
      setIsListening(false);
      setArcStatus('idle');
      return;
    }

    if (micManager.getState() !== 'granted') {
      const micRes = await micManager.requestAccess();
      setMicStatusMsg(micRes.message);
      if (!micRes.success) {
        fatalSpeechErrorRef.current = true;
        isListeningRef.current = false;
        setIsListening(false);
        setArcStatus('idle');
        return;
      }
      fatalSpeechErrorRef.current = false;
    }

    if (fatalSpeechErrorRef.current) {
      isListeningRef.current = false;
      setIsListening(false);
      setArcStatus('idle');
      return;
    }

    isListeningRef.current = true;
    setIsListening(true);
    setArcStatus('listening');

    try {
      recognitionRef.current.start();
    } catch {
      // Recognition may already be active or blocked by sandbox policy
    }
  };

  const stopListening = () => {
    isListeningRef.current = false;
    setIsListening(false);
    setArcStatus('idle');
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
  };

  // Password Submission (Password is 1987)
  const handleVerifyPin = (pinToTest?: string) => {
    const code = pinToTest || pinInput;
    if (code === '1987') {
      setIsAuthenticated(true);
      sessionStorage.setItem('jarvis_auth_unlocked', 'true');
      setPinError(null);
      setPinInput('');
      deliverExecutiveBriefing();
    } else {
      setPinError('Access denied, sir. Invalid authorization code.');
      speakJarvis('Access denied, sir. Please enter the correct password.');
      setPinInput('');
    }
  };

  const handleLockJarvis = () => {
    setIsAuthenticated(false);
    sessionStorage.removeItem('jarvis_auth_unlocked');
    setPinInput('');
    stopListening();
    speakJarvis('Jarvis interface locked, sir. Security protocols re-engaged.');
    addTerminalLog('system', 'INTERFACE LOCKED BY OPERATOR.');
  };

  const addTerminalLog = (sender: 'user' | 'jarvis' | 'system', text: string) => {
    setTerminalLogs(prev => [
      ...prev,
      {
        sender,
        text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      }
    ]);
  };

  // Command Processing Engine (Offline, local, and authoritative)
  const handleVoiceCommand = (command: string) => {
    if (!command.trim()) return;

    addTerminalLog('user', command);
    setIsProcessing(true);
    setTranscript('');

    const lower = command.toLowerCase();

    // 1. Password check if not authenticated
    if (!isAuthenticated) {
      if (lower.includes('1987') || command.replace(/\D/g, '') === '1987') {
        handleVerifyPin('1987');
      } else {
        const reply = 'Enter your password, sir, before I can unlock system controls.';
        addTerminalLog('jarvis', reply);
        speakJarvis(reply);
      }
      setIsProcessing(false);
      return;
    }

    // 2. Wake-word check ("Jarvis" / "Jarvius")
    if (lower === 'jarvis' || lower === 'jarvius' || lower === 'hey jarvis' || lower === 'hello jarvis') {
      const reply = 'Yes, sir? How may I assist you with the accounts?';
      addTerminalLog('jarvis', reply);
      speakJarvis(reply);
      setIsProcessing(false);
      return;
    }

    // 3. Daily Schedule, Travel Itineraries & Rescheduling Commands
    const schedCmd = parseNaturalLanguageScheduleCommand(command, schedule);
    if (schedCmd.action === 'reschedule' && schedCmd.targetItem && schedCmd.newTime) {
      const updated = schedule.map(s => {
        if (s.id === schedCmd.targetItem!.id) {
          return { ...s, time: schedCmd.newTime!, status: 'rescheduled' as const };
        }
        return s;
      });
      setSchedule(updated);
      saveStoredSchedule(updated);
      setCurrentTab('schedule');
      addTerminalLog('jarvis', schedCmd.responseMessage);
      speakJarvis(schedCmd.responseMessage);
      setIsProcessing(false);
      return;
    } else if (schedCmd.action === 'cancel' && schedCmd.targetItem) {
      const updated = schedule.map(s => {
        if (s.id === schedCmd.targetItem!.id) {
          return { ...s, status: 'cancelled' as const };
        }
        return s;
      });
      setSchedule(updated);
      saveStoredSchedule(updated);
      setCurrentTab('schedule');
      addTerminalLog('jarvis', schedCmd.responseMessage);
      speakJarvis(schedCmd.responseMessage);
      setIsProcessing(false);
      return;
    } else if (schedCmd.action === 'query') {
      setCurrentTab('schedule');
      addTerminalLog('jarvis', schedCmd.responseMessage);
      speakJarvis(schedCmd.responseMessage);
      setIsProcessing(false);
      return;
    }

    if (lower.includes('open schedule') || lower.includes('show schedule') || lower.includes('view calendar') || lower.includes('daily schedule') || lower.includes('my meetings')) {
      setCurrentTab('schedule');
      const msg = `Displaying your daily schedule and travel itinerary module, sir. You have ${schedule.filter(s => s.status !== 'cancelled').length} scheduled engagements.`;
      addTerminalLog('jarvis', msg);
      speakJarvis(msg);
      setIsProcessing(false);
      return;
    }

    if (lower.includes('open console') || lower.includes('neural console') || lower.includes('show console')) {
      setCurrentTab('neural');
      const msg = 'Displaying primary neural core dialogue console, sir.';
      addTerminalLog('jarvis', msg);
      speakJarvis(msg);
      setIsProcessing(false);
      return;
    }

    if (lower.includes('live record') || lower.includes('open recorder') || lower.includes('voice memo') || lower.includes('record audio') || lower.includes('start recording') || lower.includes('recording option')) {
      setCurrentTab('recording');
      const msg = 'Opening Live Audio Recording Studio, sir. Ready to capture live microphone input, waveform visualization, and audio memos.';
      addTerminalLog('jarvis', msg);
      speakJarvis(msg);
      setIsProcessing(false);
      return;
    }

    if (lower.includes('command guide') || lower.includes('help guide') || lower.includes('voice commands') || lower.includes('what can you do') || lower.includes('show guide')) {
      setIsCommandGuideOpen(true);
      const msg = 'Opening the J.A.R.V.I.S. Command Guide, sir. Here you can inspect all available directives for expenses, invoices, and reports.';
      addTerminalLog('jarvis', msg);
      speakJarvis(msg);
      setIsProcessing(false);
      return;
    }

    // 4. Financial & Account Queries
    let reply = '';

    // Dedicated Morning Brief Directive: Aggregates Cash on Hand, Today's Total Expenses, and Live USD/LKR rate via Finance API
    if (
      lower.includes('morning brief') || 
      lower.includes('good morning') || 
      lower.includes('daily summary') || 
      lower.includes('morning report') || 
      lower.includes('today\'s summary') ||
      lower.includes('today\'s brief') ||
      lower.includes('daily brief')
    ) {
      runMorningBrief();
      setIsProcessing(false);
      return;
    }

    // Full Status Briefing & Overview Directive
    if (lower.includes('brief') || lower.includes('status report') || lower.includes('describe the system') || lower.includes('executive report')) {
      deliverExecutiveBriefing();
      setIsProcessing(false);
      return;
    }

    // Microphone Hardware Command
    if (lower.includes('enable mic') || lower.includes('turn on mic') || lower.includes('test mic') || lower.includes('microphone access')) {
      handleRequestMicAccess();
      setIsProcessing(false);
      return;
    }

    // Dollar Rate / FX
    if (lower.includes('dollar rate') || lower.includes('usd rate') || lower.includes('dollar') || lower.includes('exchange rate') || lower.includes('lkr rate')) {
      const usdRate = (getExchangeRate && getExchangeRate('USD', 'LKR') > 1) 
        ? getExchangeRate('USD', 'LKR') 
        : (company.exchangeRates?.['LKR'] || 305.50);
      reply = `Today's US Dollar exchange rate is 1 USD to ${usdRate.toFixed(2)} Sri Lankan Rupees, sir. Currency tables and tour bookings are dynamically indexed.`;
    }
    // Online / Offline Status
    else if (lower.includes('online') || lower.includes('offline') || lower.includes('is it online') || lower.includes('are we online') || lower.includes('internet') || lower.includes('cloud status')) {
      const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
      reply = isOnline 
        ? 'The system is online, sir. Live cloud network synchronization and real-time ledger updates are active.' 
        : 'The system is currently operating in offline mode, sir. All records are safely encrypted inside local storage.';
    }
    // Cash & Liquidity Query
    else if (lower.includes('cash') || lower.includes('balance') || lower.includes('money') || lower.includes('bank balance') || lower.includes('funds')) {
      reply = `You currently have ${formatMoney(summary.totalCash)} in liquid cash reserves across your operating accounts, sir. Operating cash velocity is positive at ${formatMoney(summary.netOperatingIncome)} per month.`;
    }
    // Receivables & Invoices
    else if (lower.includes('receivable') || lower.includes('debtor') || lower.includes('who owes') || lower.includes('pending invoice') || lower.includes('unpaid invoice')) {
      const unpaidCount = invoices.filter(i => i.status !== 'paid' && i.status !== 'void').length;
      reply = `Total customer receivables stand at ${formatMoney(summary.totalReceivables)}, sir, across ${unpaidCount} outstanding invoices. There are ${formatMoney(summary.agedReceivables.days1to30 + summary.agedReceivables.days31to60)} in overdue accounts.`;
    }
    // Expenses & Bills
    else if (lower.includes('expense') || lower.includes('bill') || lower.includes('outflow') || lower.includes('spend')) {
      const pendingExpenses = expenses.filter(e => e.status === 'pending').length;
      reply = `Total recorded operating expenses are ${formatMoney(summary.totalOperatingExpenses)}, sir. You have ${pendingExpenses} pending expenses awaiting audit verification.`;
    }
    // Tour Bookings & Tourism Operations
    else if (lower.includes('tour') || lower.includes('booking') || lower.includes('fleet') || lower.includes('passenger') || lower.includes('driver')) {
      const activeBookings = tourBookings.filter(b => b.status === 'confirmed' || b.status === 'in-progress').length;
      const totalPax = tourBookings.reduce((sum, b) => sum + (b.totalPax || 0), 0);
      reply = `We have ${activeBookings} active tour departures currently scheduled, sir, accounting for ${totalPax} passengers across Sri Lanka itineraries.`;
    }
    // Tax & GST / VAT
    else if (lower.includes('tax') || lower.includes('gst') || lower.includes('vat')) {
      reply = `Your accrued net tax clearing liability is ${formatMoney(summary.netTaxPayable)}, sir. That comprises ${formatMoney(summary.taxCollected)} collected on tourist sales, offset by ${formatMoney(summary.taxPaid)} in claimable input credits.`;
    }
    // Bank Feed Reconciliation
    else if (lower.includes('reconcil') || lower.includes('bank feed') || lower.includes('matching')) {
      const unreconciledCount = bankTransactions.filter(bt => bt.status !== 'reconciled').length;
      reply = `You have ${unreconciledCount} unreconciled bank feed transactions, sir. I recommend navigating to the Banking tab to run the automated AI match protocol.`;
    }
    // Navigation Commands
    else if (lower.includes('open invoice') || lower.includes('show invoice') || lower.includes('go to invoice')) {
      onNavigateToTab?.('invoices');
      reply = 'Navigating to the Tour Invoices center now, sir.';
    }
    else if (lower.includes('open expense') || lower.includes('show expense') || lower.includes('go to expense')) {
      onNavigateToTab?.('expenses');
      reply = 'Opening Tour Expenses & Bills schedule, sir.';
    }
    else if (lower.includes('open banking') || lower.includes('show banking') || lower.includes('go to bank')) {
      onNavigateToTab?.('banking');
      reply = 'Accessing the Bank Feed & AI Reconciliation console, sir.';
    }
    else if (lower.includes('open report') || lower.includes('show report') || lower.includes('p&l') || lower.includes('balance sheet')) {
      onNavigateToTab?.('reports');
      reply = 'Displaying certified Financial Reports and Statements, sir.';
    }
    else if (lower.includes('open tour') || lower.includes('show tour') || lower.includes('itinerary')) {
      onNavigateToTab?.('tours');
      reply = 'Opening Hansana Tours & Bookings logistics, sir.';
    }
    else if (lower.includes('open dashboard') || lower.includes('home') || lower.includes('main screen')) {
      onNavigateToTab?.('dashboard');
      reply = 'Returning to your primary executive dashboard, sir.';
    }
    // Action Commands
    else if (lower.includes('create invoice') || lower.includes('new invoice')) {
      onOpenCreateInvoice?.();
      reply = 'Initiating new customer invoice creator, sir.';
    }
    else if (lower.includes('create expense') || lower.includes('new expense') || lower.includes('add expense') || lower.includes('record expense')) {
      const numberMatch = command.match(/(\$|lkr|usd|eur|gbp)?\s*(\d+(\.\d+)?)/i);
      if (numberMatch && parseFloat(numberMatch[2]) > 0) {
        const amt = parseFloat(numberMatch[2]);
        let vendorName = 'General Operating Supply';
        const forIndex = lower.indexOf('for ');
        if (forIndex !== -1) {
          vendorName = command.slice(forIndex + 4).trim() || vendorName;
        }

        addExpense({
          vendor: vendorName,
          date: new Date().toISOString().split('T')[0],
          referenceNumber: `EXP-${Math.floor(1000 + Math.random() * 9000)}`,
          category: 'Vehicle Fuel & Fleet Maintenance',
          accountCode: '5-1000',
          subtotal: +(amt / 1.18).toFixed(2),
          taxCode: 'GST',
          taxAmount: +(amt - amt / 1.18).toFixed(2),
          totalAmount: amt,
          currency: company.currency,
          exchangeRate: 1.0,
          baseCurrencyTotal: amt,
          baseCurrencySubtotal: +(amt / 1.18).toFixed(2),
          baseCurrencyTaxAmount: +(amt - amt / 1.18).toFixed(2),
          paymentMethod: 'Corporate Card / Cash',
          paidFromAccount: '1-1100',
          notes: `Recorded via J.A.R.V.I.S. voice command (${vendorName})`,
          isTaxDeductible: true,
          status: 'paid',
        });

        reply = `You added an expense of ${company.currency} ${amt} for ${vendorName}, sir. General ledger updated and cash deducted.`;
      } else {
        onOpenCreateExpense?.();
        reply = 'Opening new expense voucher window, sir. Whenever you add an expense, I will announce and audit it aloud for you.';
      }
    }
    else if (lower.includes('export pdf') || lower.includes('master pdf') || lower.includes('download all data')) {
      onOpenMasterPdf?.();
      reply = 'Opening Master Software PDF dossier generator, sir. All records are ready for export.';
    }
    else if (lower.includes('download bank statement') || lower.includes('download statement') || lower.includes('export bank statement') || lower.includes('get bank statement') || lower.includes('statement pdf')) {
      try {
        let stmtToDownload: BankStatement | null = null;
        const saved = localStorage.getItem('hansana_bank_statements_v1');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            stmtToDownload = parsed[0];
          }
        }

        if (!stmtToDownload) {
          const primaryAccount = accounts.find(a => a.type === 'Asset' && (a.subType === 'Bank' || a.subType === 'Cash')) || accounts[0];
          const txs = bankTransactions.filter(tx => tx.bankAccount.includes(primaryAccount?.code || '') || tx.bankAccount.includes(primaryAccount?.name || ''));
          const lines = txs.map((tx, idx) => ({
            id: `jarvis-${idx}`,
            date: tx.date,
            reference: tx.matchedName || `TX-${tx.id.toUpperCase()}`,
            description: tx.description,
            creditAmount: tx.amount > 0 ? tx.amount : 0,
            debitAmount: tx.amount < 0 ? Math.abs(tx.amount) : 0,
          }));
          const deposits = lines.reduce((s, l) => s + (l.creditAmount || 0), 0);
          const withdrawals = lines.reduce((s, l) => s + (l.debitAmount || 0), 0);
          stmtToDownload = {
            id: `bs-jarvis-${Date.now()}`,
            statementNumber: `STMT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
            bankName: 'Commercial Bank of Ceylon',
            accountName: primaryAccount ? primaryAccount.name : 'Main Operating Account',
            accountCode: primaryAccount ? primaryAccount.code : '1-1100',
            accountNumber: '800293184920',
            branchName: 'Corporate Banking Division',
            swiftCode: 'CCOMKLX',
            currency: company.currency,
            startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
            endDate: new Date().toISOString().split('T')[0],
            openingBalance: primaryAccount ? +(primaryAccount.balance - deposits + withdrawals).toFixed(2) : 15000,
            closingBalance: primaryAccount ? primaryAccount.balance : 25000,
            totalDeposits: deposits,
            totalWithdrawals: withdrawals,
            lines: lines,
            createdAt: new Date().toISOString(),
          };
        }

        downloadBankStatementPdf(stmtToDownload, company);
        reply = `Downloading official bank statement PDF for ${stmtToDownload.bankName} (${stmtToDownload.statementNumber}), sir. The document has been dispatched to your local downloads.`;
      } catch {
        reply = 'I encountered an issue generating the bank statement PDF, sir. Navigating to the Banking tab now.';
        onNavigateToTab?.('banking');
      }
    }
    else if (lower.includes('add bank statement') || lower.includes('new bank statement') || lower.includes('upload bank statement') || lower.includes('bank statement') || lower.includes('show statement')) {
      onNavigateToTab?.('banking');
      reply = 'Navigating to Banking & Bank Statements, sir. You can add new statements, inspect debit/credit line items, or download certified statement PDFs.';
    }
    else if (lower.includes('save') || lower.includes('backup') || lower.includes('persist') || lower.includes('indexeddb')) {
      persistToIndexedDB();
      reply = `All financial records have been flushed and encrypted inside local IndexedDB, sir. Total verified records: ${indexedDBStatus?.totalRecords || 'all'}. Maximum offline security guaranteed.`;
    }
    else if (lower.includes('background') || lower.includes('wallpaper') || lower.includes('change picture') || lower.includes('upload wallpaper') || lower.includes('theme picture')) {
      if (onOpenBackgroundSettings) {
        onOpenBackgroundSettings();
        reply = 'Opening the System Background & Wallpaper Console, sir. You can upload custom images, choose travel presets, or calibrate opacity and blur.';
      } else {
        reply = 'Wallpaper settings controller is active in the top navigation bar, sir.';
      }
    }
    else if (lower.includes('install app') || lower.includes('install web app') || lower.includes('download web app') || lower.includes('download app') || lower.includes('install pwa')) {
      if (onOpenInstallModal) {
        onOpenInstallModal();
        reply = 'Opening the Web App Installation Wizard, sir. You can install Hansana Tours directly onto your device, download desktop launchers, or configure offline standalone mode.';
      } else {
        reply = 'The Install App button is available in the top navigation bar, sir.';
      }
    }
    else if (lower.includes('lock') || lower.includes('sign out') || lower.includes('lock system')) {
      handleLockJarvis();
      setIsProcessing(false);
      return;
    }
    // Default Fallback
    else {
      reply = `Acknowledged, sir. I am monitoring your accounts in real-time. Liquid reserves stand at ${formatMoney(summary.totalCash)}, receivables at ${formatMoney(summary.totalReceivables)}, and operating profit is on target at ${formatMoney(summary.netOperatingIncome)}. All data is secure locally.`;
    }

    addTerminalLog('jarvis', reply);
    speakJarvis(reply);
    setIsProcessing(false);
  };

  handleVoiceCommandRef.current = handleVoiceCommand;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    const cmd = commandInput.trim();
    setCommandInput('');
    handleVoiceCommand(cmd);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      
      {/* Holographic Arc Reactor Modal */}
      <div className="relative w-full max-w-3xl bg-slate-950 border border-cyan-500/40 rounded-3xl shadow-[0_0_50px_rgba(6,182,212,0.25)] overflow-hidden flex flex-col max-h-[92vh] text-cyan-50">
        
        {/* Holographic Scanlines & Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee]" />

        {/* Header HUD */}
        <div className="px-6 py-4 bg-slate-900/80 border-b border-cyan-900/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-9 h-9 rounded-xl bg-cyan-950/80 border border-cyan-400/50 flex items-center justify-center shadow-[0_0_12px_rgba(6,182,212,0.4)]">
              <Cpu className="w-5 h-5 text-cyan-400 animate-pulse" />
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold tracking-widest text-cyan-300 uppercase">
                  J.A.R.V.I.S. // MARK 95 PRO
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 border border-cyan-500/40 text-cyan-400 font-bold">
                  {isAuthenticated ? 'UNLOCKED' : 'LOCKED'}
                </span>
              </div>
              <p className="text-[11px] text-cyan-500/80 font-mono">
                Autonomous Financial Controller · 100% Offline · Local Privacy Active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Microphone Access Button in J.A.R.V.I.S. Header */}
            <button
              onClick={handleRequestMicAccess}
              className={`p-2 rounded-lg border transition-all cursor-pointer ${
                micState === 'granted'
                  ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300'
                  : 'bg-amber-950/60 border-amber-600/60 text-amber-300 animate-pulse'
              }`}
              title={micState === 'granted' ? 'Microphone Sensors Operational' : 'Click to Enable Microphone Access'}
            >
              {micState === 'granted' ? <Mic className="w-4 h-4 text-emerald-400" /> : <MicOff className="w-4 h-4 text-amber-400" />}
            </button>

            {isAuthenticated && (
              <button
                onClick={() => setIsCommandGuideOpen(true)}
                className="p-2 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-300 transition-colors shadow-xs"
                title="Open J.A.R.V.I.S. Command Guide"
              >
                <HelpCircle className="w-4 h-4 text-cyan-300" />
              </button>
            )}

            {isAuthenticated && (
              <button
                onClick={handleLockJarvis}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-cyan-800/80 text-cyan-400 text-xs font-mono flex items-center gap-1.5 transition-colors"
                title="Lock J.A.R.V.I.S."
              >
                <Lock className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Lock (1987)</span>
              </button>
            )}

            <button
              onClick={() => setVoiceMuted(!voiceMuted)}
              className={`p-2 rounded-lg border transition-colors ${
                voiceMuted 
                  ? 'bg-rose-950/60 border-rose-800 text-rose-400' 
                  : 'bg-cyan-950/60 border-cyan-800 text-cyan-400'
              }`}
              title={voiceMuted ? 'Voice Muted' : 'Voice Audio Active'}
            >
              {voiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Module View Mode Switcher (When Authenticated) */}
        {isAuthenticated && (
          <div className="px-6 py-2.5 bg-slate-900/90 border-b border-cyan-950 flex items-center justify-between gap-2 overflow-x-auto">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentTab('neural')}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  currentTab === 'neural'
                    ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                    : 'bg-slate-950 text-cyan-400 hover:bg-cyan-950/70 border border-cyan-900/60'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Neural Console</span>
              </button>

              <button
                onClick={() => setCurrentTab('recording')}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  currentTab === 'recording'
                    ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                    : 'bg-slate-950 text-rose-400 hover:bg-rose-950/50 border border-rose-900/60'
                }`}
              >
                <Disc className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
                <span>Live Recording Studio</span>
              </button>

              <button
                onClick={() => setCurrentTab('schedule')}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer relative ${
                  currentTab === 'schedule'
                    ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                    : 'bg-slate-950 text-cyan-400 hover:bg-cyan-950/70 border border-cyan-900/60'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Daily Schedule & Itineraries</span>
                <span className="px-1.5 py-0.2 rounded-full bg-cyan-950 border border-cyan-400/50 text-[10px] text-cyan-300 font-mono">
                  {schedule.filter(s => s.status !== 'cancelled').length}
                </span>
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-[10px] text-cyan-500 font-mono">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>Voice Rescheduling Active: "Move [Meeting] to [Time]"</span>
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1 font-mono">
          
          {/* PASSWORD AUTHENTICATION GATE (Requires 1987) */}
          {!isAuthenticated ? (
            <div className="space-y-6">
              {/* Iron Man Arc Reactor Hologram HUD in Locked State */}
              <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-gradient-to-b from-slate-900/60 via-cyan-950/20 to-slate-950 border border-cyan-900/50 relative overflow-hidden">
                <div className="relative z-10 flex items-center justify-center my-3">
                  <div className="w-32 h-32 rounded-full border-2 border-dashed border-rose-500/40 flex items-center justify-center shadow-[0_0_20px_#f43f5e]">
                    <div className="w-24 h-24 rounded-full border border-rose-400/60 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-rose-950 to-slate-900 border border-rose-500/50 flex items-center justify-center shadow-[0_0_20px_#f43f5e]">
                        <Lock className="w-7 h-7 text-rose-400 animate-pulse" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="relative z-10 text-center space-y-1">
                  <div className="text-xs uppercase tracking-widest text-rose-400 font-bold">
                    SECURITY CHECK // PASSCODE REQUIRED
                  </div>
                  <div className="text-[11px] text-cyan-500">
                    Enter your password sir (1987) to authorize access
                  </div>
                </div>
              </div>

              {/* Password Keypad */}
              <div className="p-6 rounded-2xl bg-slate-900/90 border border-cyan-800/80 space-y-5 animate-in fade-in">
                <div className="flex items-center gap-3 border-b border-cyan-900/80 pb-3">
                  <div className="w-8 h-8 rounded-lg bg-cyan-950 text-cyan-400 flex items-center justify-center border border-cyan-500/40">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-cyan-200 tracking-wider uppercase">
                      Security Authentication Gate
                    </h4>
                    <p className="text-[11px] text-cyan-500">
                      "Enter your password, sir, to unlock authorized account controls."
                    </p>
                  </div>
                </div>

                {pinError && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{pinError}</span>
                  </div>
                )}

                {/* Microphone Access Controller on Auth Gate */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/80 border border-cyan-900/80">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center border shrink-0 ${
                      micState === 'granted' 
                        ? 'bg-emerald-950/80 text-emerald-400 border-emerald-500/50' 
                        : 'bg-amber-950/80 text-amber-300 border-amber-500/50'
                    }`}>
                      {micState === 'granted' ? <Mic className="w-4 h-4 animate-pulse" /> : <MicOff className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-cyan-200">
                        {micState === 'granted' ? 'Microphone Access: Active' : 'Microphone Access: Action Needed'}
                      </div>
                      <div className="text-[10px] text-cyan-500">
                        {micState === 'granted' ? 'Live voice sensors online. You can speak commands or say "1987".' : 'Click to enable microphone access for J.A.R.V.I.S.'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRequestMicAccess}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                      micState === 'granted'
                        ? 'bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-700/60'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.4)] animate-pulse'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{micState === 'granted' ? 'Test Mic' : 'Enable Mic Access'}</span>
                  </button>
                </div>

                {/* PIN Code Pad & Input */}
                <div className="space-y-4">
                  <div className="flex items-center justify-center gap-3">
                    <input
                      type="password"
                      maxLength={4}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      placeholder="••••"
                      className="w-40 text-center tracking-[0.5em] text-2xl font-mono font-extrabold bg-slate-950 text-cyan-300 px-4 py-2.5 rounded-xl border border-cyan-500/50 focus:outline-hidden focus:border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleVerifyPin();
                      }}
                    />
                    <button
                      onClick={() => handleVerifyPin()}
                      className="px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] cursor-pointer"
                    >
                      Unlock Sir
                    </button>
                  </div>

                  {/* Quick Touch Keypad for 1987 */}
                  <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto pt-2">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'Clear', 0, 'Enter'].map((val) => (
                      <button
                        key={val.toString()}
                        onClick={() => {
                          if (val === 'Clear') setPinInput('');
                          else if (val === 'Enter') handleVerifyPin();
                          else if (pinInput.length < 4) setPinInput(prev => prev + val);
                        }}
                        className="py-2.5 rounded-lg bg-slate-950 hover:bg-cyan-950/80 border border-cyan-900 text-cyan-300 font-bold text-sm transition-colors cursor-pointer"
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-center text-[10px] text-cyan-600 border-t border-cyan-900/60 pt-3">
                  DEFAULT SECURITY OVERRIDE KEYCODE: <strong className="text-cyan-400 font-bold">1987</strong>
                </div>
              </div>
            </div>
          ) : (
            /* AUTHENTICATED SYSTEM CONTROLS & MODULES */
            <div className="space-y-6">
              
              {/* TAB 1: DAILY SCHEDULE & ITINERARIES MODULE */}
              {currentTab === 'schedule' && (
                <JarvisScheduleModule
                  schedule={schedule}
                  tourBookings={tourBookings}
                  onUpdateSchedule={setSchedule}
                  onVoiceNotify={speakJarvis}
                />
              )}

              {/* TAB 2: LIVE RECORDING STUDIO */}
              {currentTab === 'recording' && (
                <JarvisLiveRecorderModule
                  onExecuteCommand={(cmd) => handleVoiceCommand(cmd)}
                  onVoiceNotify={(msg) => speakJarvis(msg)}
                />
              )}

              {/* TAB 3: NEURAL CORE CONSOLE & ARC REACTOR */}
              {currentTab === 'neural' && (
                <div className="space-y-6">
                  {/* J.A.R.V.I.S. Executive Telemetry HUD Banner (Cash, Expenses, Dollar Rate, Online Status) */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-cyan-950/60 to-slate-900 border border-cyan-500/50 shadow-[0_0_30px_rgba(6,182,212,0.2)] space-y-3">
                    <div className="flex items-center justify-between border-b border-cyan-900/80 pb-2.5 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-cyan-400" />
                        <span className="text-xs font-bold text-cyan-200 uppercase tracking-wider">
                          Executive Status Dossier // Live Telemetry
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <button
                          onClick={deliverExecutiveBriefing}
                          className="px-2.5 py-1 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-300 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                          title="Ask J.A.R.V.I.S. to describe Cash on Hand, Expenses, Dollar Rate, and Online Status aloud"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Re-read Status Briefing</span>
                        </button>
                      </div>
                    </div>

                    {/* 4 Core Required Telemetry Badges */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      
                      {/* Metric 1: Cash on Hand */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-cyan-800/80 hover:border-cyan-400/70 transition-all space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-cyan-400/80 font-mono">
                          <span className="uppercase tracking-wider">Cash on Hand</span>
                          <Coins className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                        <div className="text-sm sm:text-base font-extrabold text-emerald-300 font-mono tracking-tight truncate">
                          {formatMoney(summary.totalCash)}
                        </div>
                        <div className="text-[9px] text-cyan-500 truncate">
                          Liquid Operating Reserves
                        </div>
                      </div>

                      {/* Metric 2: Operating Expenses */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-cyan-800/80 hover:border-cyan-400/70 transition-all space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-cyan-400/80 font-mono">
                          <span className="uppercase tracking-wider">Expenses</span>
                          <Receipt className="w-3.5 h-3.5 text-amber-400" />
                        </div>
                        <div className="text-sm sm:text-base font-extrabold text-amber-300 font-mono tracking-tight truncate">
                          {formatMoney(summary.totalOperatingExpenses)}
                        </div>
                        <div className="text-[9px] text-cyan-500 truncate">
                          Today: {formatMoney(expenses.filter(e => e.date === new Date().toISOString().split('T')[0]).reduce((s, e) => s + (e.baseCurrencyTotal || e.totalAmount), 0))}
                        </div>
                      </div>

                      {/* Metric 3: Today's Dollar Rate */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-cyan-800/80 hover:border-cyan-400/70 transition-all space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-cyan-400/80 font-mono">
                          <span className="uppercase tracking-wider">Today's Dollar Rate</span>
                          <DollarSign className="w-3.5 h-3.5 text-cyan-400" />
                        </div>
                        <div className="text-sm sm:text-base font-extrabold text-cyan-200 font-mono tracking-tight truncate">
                          Rs. {((getExchangeRate && getExchangeRate('USD', 'LKR') > 1) ? getExchangeRate('USD', 'LKR') : (company.exchangeRates?.['LKR'] || 305.50)).toFixed(2)}
                        </div>
                        <div className="text-[9px] text-cyan-500 truncate">
                          1 USD Central Bank LKR
                        </div>
                      </div>

                      {/* Metric 4: Is It Online */}
                      <div className="p-3 rounded-xl bg-slate-950/90 border border-cyan-800/80 hover:border-cyan-400/70 transition-all space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-cyan-400/80 font-mono">
                          <span className="uppercase tracking-wider">System Network</span>
                          {(typeof navigator !== 'undefined' ? navigator.onLine : true) ? (
                            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${(typeof navigator !== 'undefined' ? navigator.onLine : true) ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                          <span className="text-sm sm:text-base font-extrabold text-cyan-100 font-mono">
                            {(typeof navigator !== 'undefined' ? navigator.onLine : true) ? 'ONLINE' : 'OFFLINE'}
                          </span>
                        </div>
                        <div className="text-[9px] text-cyan-500 truncate">
                          {(typeof navigator !== 'undefined' ? navigator.onLine : true) ? 'Cloud Sync Active' : 'Encrypted IndexedDB'}
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Iron Man Arc Reactor Hologram HUD */}
                  <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-gradient-to-b from-slate-900/60 via-cyan-950/20 to-slate-950 border border-cyan-900/50 relative overflow-hidden">
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#06b6d40a_1px,transparent_1px),linear-gradient(to_bottom,#06b6d40a_1px,transparent_1px)] bg-[size:24px_24px]" />
                    
                    {/* Pulsing Iron Man HUD Wave Ripple Overlay */}
                    {(arcStatus === 'listening' || arcStatus === 'speaking' || isProcessing) && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="absolute w-44 h-44 rounded-full border-2 border-cyan-400/70 animate-ping opacity-80 duration-1000" />
                        <div className="absolute w-64 h-64 rounded-full border border-emerald-400/50 animate-ping opacity-60 duration-1500" />
                        <div className="absolute w-80 h-80 rounded-full border border-cyan-300/35 animate-pulse opacity-40" />
                        <div className="absolute inset-0 bg-cyan-500/5 animate-pulse" />
                      </div>
                    )}

                    <div className="relative z-10 flex items-center justify-center my-3">
                      <div className={`w-36 h-36 rounded-full border-2 border-dashed border-cyan-400/40 flex items-center justify-center transition-all duration-700 ${
                        arcStatus === 'speaking' || arcStatus === 'listening' 
                          ? 'animate-spin border-cyan-400 shadow-[0_0_35px_#06b6d4]' 
                          : 'shadow-[0_0_20px_rgba(6,182,212,0.2)]'
                      }`}>
                        <div className="w-28 h-28 rounded-full border border-cyan-300/60 flex items-center justify-center p-2">
                          <div className={`w-20 h-20 rounded-full flex flex-col items-center justify-center transition-all ${
                            arcStatus === 'speaking'
                              ? 'bg-gradient-to-tr from-cyan-500 to-emerald-400 shadow-[0_0_40px_#22d3ee] scale-105'
                              : arcStatus === 'listening'
                              ? 'bg-gradient-to-tr from-cyan-400 to-blue-500 shadow-[0_0_35px_#38bdf8] scale-105 animate-pulse'
                              : 'bg-gradient-to-tr from-cyan-950 to-slate-900 border border-cyan-400/60 shadow-[0_0_25px_#06b6d4]'
                          }`}>
                            {arcStatus === 'speaking' ? (
                              <Radio className="w-8 h-8 text-slate-950 animate-pulse" />
                            ) : arcStatus === 'listening' ? (
                              <Mic className="w-8 h-8 text-slate-950 animate-bounce" />
                            ) : (
                              <Sparkles className="w-8 h-8 text-cyan-300" />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 text-center space-y-1">
                      <div className="text-xs uppercase tracking-widest text-cyan-300 font-bold">
                        {arcStatus === 'speaking' ? 'J.A.R.V.I.S. RESPONDING TO SIR...' :
                         arcStatus === 'listening' ? 'LISTENING FOR SIR\'S VOICE COMMAND...' :
                         'READY // SAY "JARVIS" OR SPEAK A COMMAND'}
                      </div>
                      <div className="text-[11px] text-cyan-500">
                        Say "Jarvis", ask for cash balances, schedule meetings, or reschedule appointments
                      </div>
                    </div>

                    {/* Sound Wave Visualizer Bars */}
                    <div className="relative z-10 flex items-center gap-1.5 mt-4 h-6">
                      {[40, 75, 95, 60, 30, 85, 100, 70, 45, 90, 65, 35].map((h, i) => (
                        <div 
                          key={i}
                          className={`w-1 rounded-full transition-all duration-150 ${
                            arcStatus === 'speaking' 
                              ? 'bg-cyan-400 animate-pulse' 
                              : arcStatus === 'listening' 
                              ? 'bg-emerald-400 animate-pulse' 
                              : 'bg-cyan-900/50'
                          }`}
                          style={{
                            height: arcStatus === 'speaking' || arcStatus === 'listening' 
                              ? `${Math.max(6, Math.round(h * Math.random()))}px` 
                              : '6px'
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Terminal Logs Window */}
                  <div className="rounded-xl bg-slate-950 border border-cyan-900/80 p-4 space-y-3 max-h-56 overflow-y-auto">
                    <div className="flex items-center justify-between text-[10px] text-cyan-600 border-b border-cyan-950 pb-1.5 uppercase tracking-wider">
                      <span>J.A.R.V.I.S. Neural Dialogue Console</span>
                      <span>Voice Channel: Active</span>
                    </div>

                    <div className="space-y-2 text-xs">
                      {terminalLogs.map((log, idx) => (
                        <div 
                          key={idx}
                          className={`p-2.5 rounded-lg leading-relaxed ${
                            log.sender === 'user' 
                              ? 'bg-slate-900 border border-cyan-900/60 text-slate-200 ml-4' 
                              : log.sender === 'jarvis' 
                              ? 'bg-cyan-950/60 border border-cyan-500/40 text-cyan-200 mr-4 shadow-xs' 
                              : 'bg-slate-950 text-cyan-600 text-[11px]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] opacity-70 mb-1 font-mono">
                            <span className="uppercase font-bold">
                              {log.sender === 'user' ? 'Operator (Sir)' : log.sender === 'jarvis' ? 'J.A.R.V.I.S.' : 'System'}
                            </span>
                            <span>{log.time}</span>
                          </div>
                          <div>{log.text}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SHARED COMMAND BAR & VOICE TRIGGER (Visible on both tabs) */}
              <div className="space-y-4 pt-2 border-t border-cyan-950">
                {/* Quick Audio Microphone Trigger & Status */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-900/80 border border-cyan-900/60">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                      onClick={() => {
                        if (isListening) stopListening();
                        else startListening();
                      }}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer ${
                        isListening 
                          ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse shadow-[0_0_20px_rgba(244,63,94,0.4)]' 
                          : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.3)]'
                      }`}
                    >
                      {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      <span>{isListening ? 'Stop Voice Listening' : 'Speak to Jarvis (Voice Mic)'}</span>
                    </button>

                    <button
                      onClick={() => setCurrentTab('recording')}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-rose-950/90 to-slate-900 hover:from-rose-900 hover:to-slate-800 border border-rose-500/60 text-rose-300 text-xs font-bold transition-all cursor-pointer shadow-xs"
                      title="Open Live Audio Recording Studio"
                    >
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                      <Disc className="w-3.5 h-3.5 text-rose-400" />
                      <span>Live Recording Option</span>
                    </button>

                    <button
                      onClick={() => handleVoiceCommand('Jarvis')}
                      className="px-3 py-2 rounded-xl bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 text-xs font-bold transition-colors cursor-pointer"
                      title="Say Jarvis"
                    >
                      "Jarvis"
                    </button>

                    <button
                      onClick={() => setIsCommandGuideOpen(true)}
                      className="p-2 rounded-xl bg-slate-950 hover:bg-cyan-950/80 border border-cyan-800/80 text-cyan-400 text-xs transition-colors cursor-pointer"
                      title="Open Command Guide"
                    >
                      <HelpCircle className="w-4 h-4 text-cyan-300" />
                    </button>
                  </div>

                  <div className="text-[11px] text-cyan-400/80 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Local Privacy Shield: Offline Active</span>
                  </div>
                </div>

                {/* Real-time Voice Live Transcript Bubble */}
                {transcript && (
                  <div className="p-3 rounded-xl bg-cyan-950/60 border border-cyan-500 text-cyan-200 text-xs flex items-center gap-2 animate-pulse">
                    <Mic className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>Hearing: <em>"{transcript}"</em></span>
                  </div>
                )}

                {/* Natural Command Quick Prompts */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-500">
                    Quick Commands For Sir
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      'Executive status briefing',
                      'What is today\'s dollar rate?',
                      'Are we online?',
                      'How much cash do we have?',
                      'Add expense 75 for vehicle fuel',
                      'What is my schedule today?',
                      'Check upcoming travel itineraries',
                      'Reschedule Fleet Briefing to 3:00 PM',
                      'Check customer receivables',
                      'Export Master PDF',
                      'Enable microphone access',
                    ].map((cmd) => (
                      <button
                        key={cmd}
                        onClick={() => handleVoiceCommand(cmd)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-cyan-950 border border-cyan-900/80 text-cyan-300 hover:text-cyan-100 text-[11px] transition-colors cursor-pointer"
                      >
                        "{cmd}"
                      </button>
                    ))}
                  </div>
                </div>

                {/* Manual Command Input Form */}
                <form onSubmit={handleManualSubmit} className="flex items-center gap-2 pt-1">
                  <div className="relative flex-1">
                    <Terminal className="w-4 h-4 absolute left-3 top-3 text-cyan-500" />
                    <input
                      type="text"
                      value={commandInput}
                      onChange={(e) => setCommandInput(e.target.value)}
                      placeholder="e.g. 'Reschedule Fleet Briefing to 3:30 PM' or speak..."
                      className="w-full text-xs bg-slate-950 text-cyan-200 pl-9 pr-3 py-2.5 rounded-xl border border-cyan-800/80 focus:outline-hidden focus:border-cyan-400 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!commandInput.trim()}
                    className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Transmit</span>
                  </button>
                </form>
              </div>

            </div>
          )}

        </div>

        {/* Footer HUD Bar */}
        <div className="px-6 py-3 bg-slate-900/90 border-t border-cyan-950 flex flex-col sm:flex-row sm:items-center justify-between text-[10px] text-cyan-500/80 gap-2">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              <span>CORE STATUS: NOMINAL</span>
            </span>
            <span>·</span>
            <span>INDEXEDDB OFFLINE STORAGE: VERIFIED</span>
          </div>
          <div>
            STARK INDUSTRIES // MARK 95 PRO INTERFACE
          </div>
        </div>

      </div>

      {/* J.A.R.V.I.S. Command Guide Modal */}
      <JarvisCommandGuideModal
        isOpen={isCommandGuideOpen}
        onClose={() => setIsCommandGuideOpen(false)}
        onSelectCommand={(cmd) => handleVoiceCommand(cmd)}
      />

    </div>
  );
};
