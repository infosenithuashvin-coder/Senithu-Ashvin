import React, { useState, useEffect } from 'react';
import {
  Search,
  Mail,
  Send,
  RefreshCw,
  Loader2,
  CheckCircle2,
  Building2,
  Inbox,
  LogOut,
  X,
  ExternalLink,
  Copy,
  Check,
  ShieldAlert,
  Globe,
  Phone,
  PenSquare,
  Reply,
  MailOpen,
  Star,
} from 'lucide-react';
import {
  AdminHotelRate,
  BookingComHotelResult,
  GmailInboxMessage,
  GroundingSource,
  HotelInquiryRecord,
  HotelRateCandidate,
  SuiteItinerary,
} from '../types';
import { useSuiteAuth } from '../context/SuiteAuthContext';
import { getItinerarySuiteUrl } from '../../utils/appUrls';
import {
  APPROVED_DEVELOPER_GMAIL,
  DEFAULT_GMAIL_ACCOUNT,
  GCP_OAUTH_AUDIENCE_URL,
  GCP_PROJECT_ID,
  connectGmailWithPopup,
  connectGmailDirectOAuth,
  disconnectGmailSession,
  formatGoogleAuthError,
  getInMemoryGmailSession,
  initGmailAuthListener,
  preloadGoogleIdentityServices,
} from '../utils/gmailAuth';

interface HotelRatesAndGmailPanelProps {
  activeItinerary: SuiteItinerary | null;
  initialDestination?: string;
  initialHotel?: string;
  initialCheckIn?: string;
}

interface PendingDispatchDraft {
  hotelName: string;
  to: string;
  subject: string;
  body: string;
  destination: string;
  checkIn: string;
  checkOut: string;
  roomType: string;
  estimatedRate: number;
  currency: string;
  inquiryType: 'rate_inquiry' | 'booking_confirmation';
  threadId?: string;
}

export const HotelRatesAndGmailPanel: React.FC<HotelRatesAndGmailPanelProps> = ({
  activeItinerary,
  initialDestination = 'Sigiriya',
  initialHotel = '',
  initialCheckIn = '',
}) => {
  const { suiteFetch, isOnline } = useSuiteAuth();

  const [destination, setDestination] = useState(initialDestination);
  const [preferredHotel, setPreferredHotel] = useState(initialHotel);
  const addDaysIso = (isoDate: string, days: number) => {
    const ms = Date.parse(isoDate);
    if (!Number.isFinite(ms)) return new Date(Date.now() + days * 86400000).toISOString().split('T')[0];
    return new Date(ms + days * 86400000).toISOString().split('T')[0];
  };

  const initialInVal =
    initialCheckIn || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];
  const [checkIn, setCheckIn] = useState(initialInVal);
  const [checkOut, setCheckOut] = useState(() => addDaysIso(initialInVal, 2));
  const [guests, setGuests] = useState(activeItinerary?.pax || 2);
  const [tier, setTier] = useState('5-Star Luxury Boutique');
  const [currency, setCurrency] = useState(activeItinerary?.currency || 'USD');

  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [seasonAdvisory, setSeasonAdvisory] = useState<string>('');
  const [candidates, setCandidates] = useState<HotelRateCandidate[]>([]);

  // Booking.com Live Rates & Official Hotel Email Connector state
  const [bookingQuery, setBookingQuery] = useState(
    initialHotel || initialDestination || 'Sigiriya luxury hotels'
  );
  const [searchingBooking, setSearchingBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingHotels, setBookingHotels] = useState<BookingComHotelResult[]>([]);
  const [bookingSearchUrl, setBookingSearchUrl] = useState('');
  const [bookingSources, setBookingSources] = useState<GroundingSource[]>([]);
  const [bookingSourceMode, setBookingSourceMode] = useState('');
  const [demandApiConfigured, setDemandApiConfigured] = useState(false);
  const [bookingRawSummary, setBookingRawSummary] = useState('');
  const [adminRates, setAdminRates] = useState<AdminHotelRate[]>([]);

  // Gmail in-memory OAuth state
  const [targetGmailAccount, setTargetGmailAccount] = useState<string>(DEFAULT_GMAIL_ACCOUNT);
  const [gmailToken, setGmailToken] = useState<string | null>(() => getInMemoryGmailSession().accessToken);
  const [gmailEmail, setGmailEmail] = useState<string | null>(() => getInMemoryGmailSession().email);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [showDirectOAuthRecovery, setShowDirectOAuthRecovery] = useState(false);
  const [showTesterGuide, setShowTesterGuide] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  // Inquiries + Inbox Confirmations / Received Emails
  const [inquiries, setInquiries] = useState<HotelInquiryRecord[]>([]);
  const [inboxMessages, setInboxMessages] = useState<GmailInboxMessage[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [inboxScope, setInboxScope] = useState<'all' | 'hotel'>('all');
  const [inboxSearch, setInboxSearch] = useState('');
  const [selectedInboxMessage, setSelectedInboxMessage] = useState<GmailInboxMessage | null>(null);
  const [lastInboxSyncAt, setLastInboxSyncAt] = useState<string | null>(null);
  const inboxSearchRef = React.useRef('');
  inboxSearchRef.current = inboxSearch;

  // Explicit Confirmation Modal state before Gmail send
  const [pendingDraft, setPendingDraft] = useState<PendingDispatchDraft | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendSuccessMsg, setSendSuccessMsg] = useState<string | null>(null);

  const handleCheckInChange = (nextIn: string) => {
    setCheckIn(nextIn);
    if (nextIn && (!checkOut || checkOut <= nextIn)) {
      setCheckOut(addDaysIso(nextIn, 2));
    }
  };

  useEffect(() => {
    if (initialDestination) setDestination(initialDestination);
    if (initialHotel) setPreferredHotel(initialHotel);
    if (initialCheckIn) {
      setCheckIn(initialCheckIn);
      setCheckOut((prev) => (!prev || prev <= initialCheckIn ? addDaysIso(initialCheckIn, 2) : prev));
    }
    if (initialHotel || initialDestination) {
      setBookingQuery(
        initialHotel ? `${initialHotel} ${initialDestination || ''}`.trim() : initialDestination
      );
    }
  }, [initialDestination, initialHotel, initialCheckIn]);

  useEffect(() => {
    preloadGoogleIdentityServices();
    const unsub = initGmailAuthListener((session) => {
      setGmailToken(session.accessToken);
      setGmailEmail(session.email);
    });
    suiteFetch('/api/suite/gmail/inquiries')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.inquiries) setInquiries(data.inquiries);
      })
      .catch(() => {});
    suiteFetch('/api/suite/booking-com/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setDemandApiConfigured(Boolean(data.demandApiConfigured));
      })
      .catch(() => {});
    suiteFetch('/api/suite/admin/hotel-rates')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.rates) setAdminRates(data.rates);
      })
      .catch(() => {});
    return unsub;
  }, [suiteFetch]);

  const handleLookupRates = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookingUp(true);
    setLookupError(null);
    try {
      const res = await suiteFetch('/api/suite/ai/hotel-rates', {
        method: 'POST',
        body: JSON.stringify({
          destination,
          preferredHotel,
          checkIn,
          checkOut,
          guests,
          tier,
          currency,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Rate lookup failed.');
      setSeasonAdvisory(data.seasonAdvisory || '');
      setCandidates(data.hotels || []);
    } catch (err: any) {
      setLookupError(err?.message || 'Unable to look up hotel rates.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleConnectGmail = async (emailOverride?: string) => {
    setConnectingGmail(true);
    setGmailError(null);
    setShowDirectOAuthRecovery(false);
    const hint = (emailOverride ?? targetGmailAccount).trim() || DEFAULT_GMAIL_ACCOUNT;
    if (emailOverride) {
      setTargetGmailAccount(emailOverride);
    }
    try {
      // IMPORTANT: No await before calling connectGmailWithPopup so browser preserves click gesture
      const session = await connectGmailWithPopup(hint);
      setGmailToken(session.accessToken);
      setGmailEmail(session.email);
      setInboxMessages([]);
      setShowTesterGuide(false);
    } catch (err: any) {
      const parsed = formatGoogleAuthError(err);
      setGmailError(parsed.message);
      setShowDirectOAuthRecovery(parsed.canTryDirectOAuth);
      if (parsed.showTesterVerificationGuide) {
        setShowTesterGuide(true);
      }
    } finally {
      setConnectingGmail(false);
    }
  };

  const handleConnectDirectOAuth = async (emailOverride?: string) => {
    setConnectingGmail(true);
    setGmailError(null);
    const hint = (emailOverride ?? targetGmailAccount).trim() || DEFAULT_GMAIL_ACCOUNT;
    try {
      const session = await connectGmailDirectOAuth(hint);
      setGmailToken(session.accessToken);
      setGmailEmail(session.email);
      setInboxMessages([]);
      setShowDirectOAuthRecovery(false);
      setShowTesterGuide(false);
    } catch (err: any) {
      const parsed = formatGoogleAuthError(err);
      setGmailError(parsed.message);
      if (parsed.showTesterVerificationGuide) {
        setShowTesterGuide(true);
      }
    } finally {
      setConnectingGmail(false);
    }
  };

  const handleCopyAccountEmail = async () => {
    const emailToCopy = targetGmailAccount.trim() || DEFAULT_GMAIL_ACCOUNT;
    try {
      await navigator.clipboard.writeText(emailToCopy);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      // Ignore clipboard permission fallback
    }
  };

  const handleDisconnectGmail = async () => {
    await disconnectGmailSession();
    setGmailToken(null);
    setGmailEmail(null);
    setInboxMessages([]);
    setSelectedInboxMessage(null);
    setLastInboxSyncAt(null);
    setShowDirectOAuthRecovery(false);
  };

  const buildDirectBookingComUrl = (queryText: string) => {
    const url = new URL('https://www.booking.com/searchresults.html');
    url.searchParams.set('ss', (queryText || destination || 'Sri Lanka').trim());
    if (checkIn) url.searchParams.set('checkin', checkIn);
    if (checkOut) url.searchParams.set('checkout', checkOut);
    url.searchParams.set('group_adults', String(Math.max(1, Number(guests) || 2)));
    url.searchParams.set('no_rooms', '1');
    if (currency) url.searchParams.set('selected_currency', currency.toUpperCase());
    return url.toString();
  };

  const handleSearchBookingCom = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? bookingQuery).trim() || destination.trim();
    if (!q) return;
    if (overrideQuery) setBookingQuery(overrideQuery);
    setSearchingBooking(true);
    setBookingError(null);
    try {
      const res = await suiteFetch('/api/suite/booking-com/search', {
        method: 'POST',
        body: JSON.stringify({
          query: q,
          destination,
          checkIn,
          checkOut,
          guests,
          currency,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Booking.com search failed.');
      setBookingHotels(data.hotels || []);
      setBookingSearchUrl(data.bookingSearchUrl || buildDirectBookingComUrl(q));
      setBookingSources(data.sources || []);
      setBookingSourceMode(data.sourceMode || '');
      setDemandApiConfigured(Boolean(data.demandApiConfigured));
      setBookingRawSummary(data.rawSummary || '');
    } catch (err: any) {
      setBookingError(err?.message || 'Unable to query Booking.com rates and hotel contacts.');
    } finally {
      setSearchingBooking(false);
    }
  };

  const openBookingDraftModal = (
    hotel: BookingComHotelResult,
    inquiryType: 'rate_inquiry' | 'booking_confirmation'
  ) => {
    const isBooking = inquiryType === 'booking_confirmation';
    const subject = isBooking
      ? `Booking Confirmation Request — ${hotel.hotelName} (${activeItinerary?.referenceCode || 'Hansana Tours'})`
      : hotel.inquirySubject;

    const rateLine = hotel.nightlyRate
      ? `- Booking.com Public Benchmark: ${hotel.currency} ${hotel.nightlyRate} / night\n`
      : '';

    const body = isBooking
      ? `Dear Reservations Team at ${hotel.hotelName},\n\nPlease confirm our booking allocation under Hansana Tours And Travels PVT LTD:\n\n- Reference: ${activeItinerary?.referenceCode || 'HT-CIR'}\n- Guest Name: ${activeItinerary?.clientName || 'VIP Client'} (${guests} Pax)\n- Check-in: ${checkIn} | Check-out: ${checkOut}\n- Room Type: ${hotel.roomType}\n${rateLine}- Preferred Currency: ${currency}\n\nKindly reply with your official confirmation number and invoice.\n\nWarm regards,\nHansana Tours And Travels PVT LTD`
      : hotel.inquiryBody;

    setPendingDraft({
      hotelName: hotel.hotelName,
      to: hotel.reservationsEmail,
      subject,
      body,
      destination: hotel.location || destination,
      checkIn,
      checkOut,
      roomType: hotel.roomType || tier,
      estimatedRate: hotel.nightlyRate || 0,
      currency: hotel.currency || currency,
      inquiryType,
    });
  };

  const openCustomComposerModal = () => {
    const hotelLabel = preferredHotel.trim() || `${destination} Partner Hotel`;
    setPendingDraft({
      hotelName: hotelLabel,
      to: '',
      subject: `Tour Operator Rate Inquiry — ${hotelLabel} (${checkIn} to ${checkOut})`,
      body:
        `Dear Reservations Team,\n\n` +
        `Greetings from Hansana Tours And Travels PVT LTD.\n\n` +
        `Please send us your best tour-operator contract rates and room availability for:\n` +
        `- Property / Location: ${hotelLabel} (${destination})\n` +
        `- Check-in: ${checkIn} | Check-out: ${checkOut}\n` +
        `- Guests: ${guests} Pax\n` +
        `- Tier / Currency: ${tier} (${currency})\n\n` +
        `Kindly include meal plan options (BB/HB/FB) and booking release terms.\n\n` +
        `Warm regards,\nContracting Desk · Hansana Tours And Travels PVT LTD`,
      destination,
      checkIn,
      checkOut,
      roomType: tier,
      estimatedRate: 0,
      currency,
      inquiryType: 'rate_inquiry',
    });
  };

  const openConfirmationModal = (
    hotel: HotelRateCandidate,
    inquiryType: 'rate_inquiry' | 'booking_confirmation'
  ) => {
    const isBooking = inquiryType === 'booking_confirmation';
    const subject = isBooking
      ? `Booking Confirmation Request — ${hotel.hotelName} (${activeItinerary?.referenceCode || 'Hansana Tours'})`
      : hotel.inquirySubject;

    const body = isBooking
      ? `Dear Reservations Team at ${hotel.hotelName},\n\nPlease confirm our firm allocation under Hansana Tours And Travels PVT LTD:\n\n- Reference: ${activeItinerary?.referenceCode || 'HT-CIR'}\n- Guest Name: ${activeItinerary?.clientName || 'VIP Client'} (${guests} Pax)\n- Check-in: ${checkIn} | Check-out: ${checkOut}\n- Room Category: ${hotel.roomCategory} (${hotel.boardBasis})\n- Agreed Operator Rate: ${currency} ${hotel.contractRatePerNight} / night\n\nKindly reply with the official Booking Confirmation Number for our client dossier.\n\nWarm regards,\nHansana Tours And Travels PVT LTD`
      : hotel.inquiryBody;

    setPendingDraft({
      hotelName: hotel.hotelName,
      to: hotel.reservationsEmail,
      subject,
      body,
      destination,
      checkIn,
      checkOut,
      roomType: `${hotel.roomCategory} (${hotel.boardBasis})`,
      estimatedRate: hotel.contractRatePerNight,
      currency,
      inquiryType,
    });
  };

  const handleConfirmedSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingDraft) return;
    if (!gmailToken) {
      setGmailError('Connect your Gmail account first before dispatching emails directly from the software.');
      return;
    }

    setSendingEmail(true);
    setGmailError(null);
    try {
      const res = await suiteFetch('/api/suite/gmail/send', {
        method: 'POST',
        headers: {
          'X-Gmail-Token': gmailToken,
        },
        body: JSON.stringify({
          ...pendingDraft,
          itineraryId: activeItinerary?.id || '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        await disconnectGmailSession();
        setGmailToken(null);
        setGmailEmail(null);
        throw new Error('Gmail authorization expired. Please click Connect Gmail to sign in again.');
      }
      if (!res.ok) throw new Error(data?.error || 'Gmail dispatch failed.');
      if (data.inquiry) {
        setInquiries((prev) => [data.inquiry, ...prev]);
      }
      setSendSuccessMsg(
        `Real email sent via ${gmailEmail || 'Gmail'} to ${pendingDraft.to}.`
      );
      setPendingDraft(null);
      setTimeout(() => setSendSuccessMsg(null), 6000);
    } catch (err: any) {
      setGmailError(err?.message || 'Failed to send Gmail message.');
    } finally {
      setSendingEmail(false);
    }
  };

  const extractEmailAddress = (headerVal: string): string => {
    const match = headerVal.match(/<([^>]+)>/);
    if (match?.[1]) return match[1].trim();
    const plainMatch = headerVal.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    return plainMatch ? plainMatch[0].trim() : headerVal.trim();
  };

  const extractDisplayName = (headerVal: string): string => {
    const cleaned = headerVal.replace(/<[^>]+>/g, '').replace(/"/g, '').trim();
    return cleaned || extractEmailAddress(headerVal) || 'Partner Contact';
  };

  const openReplyModal = (msg: GmailInboxMessage) => {
    const replyRecipient = extractEmailAddress(msg.replyTo || msg.from);
    const senderName = extractDisplayName(msg.from);
    const subject = /^re:/i.test(msg.subject) ? msg.subject : `Re: ${msg.subject}`;
    const originalPreview = (msg.bodyText || msg.snippet || '').trim();
    const quotedLines = originalPreview
      ? originalPreview
          .split('\n')
          .slice(0, 25)
          .map((line) => `> ${line}`)
          .join('\n')
      : '';

    setSelectedInboxMessage(null);
    setPendingDraft({
      hotelName: senderName,
      to: replyRecipient,
      subject,
      body: `\n\nWarm regards,\nHansana Tours And Travels PVT LTD${quotedLines ? `\n\nOn ${msg.date || 'earlier'}, ${msg.from} wrote:\n${quotedLines}` : ''}`,
      destination,
      checkIn,
      checkOut,
      roomType: tier,
      estimatedRate: 0,
      currency,
      inquiryType: 'rate_inquiry',
      threadId: msg.threadId,
    });
  };

  const syncInboxInternal = React.useCallback(
    async (scopeOverride: 'all' | 'hotel', searchOverride: string, silent = false) => {
      if (!gmailToken) {
        if (!silent) {
          setGmailError('Connect Gmail first to receive and read incoming emails.');
        }
        return;
      }
      if (!silent) {
        setLoadingInbox(true);
      }
      setGmailError(null);
      try {
        const params = new URLSearchParams({ scope: scopeOverride });
        if (searchOverride.trim()) {
          params.set('q', searchOverride.trim());
        }
        const res = await suiteFetch(`/api/suite/gmail/inbox-confirmations?${params.toString()}`, {
          headers: { 'X-Gmail-Token': gmailToken },
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401) {
          await disconnectGmailSession();
          setGmailToken(null);
          setGmailEmail(null);
          setSelectedInboxMessage(null);
          throw new Error('Gmail authorization expired. Please reconnect your Gmail account.');
        }
        if (!res.ok) throw new Error(data?.error || 'Inbox sync failed.');
        setInboxMessages(data.messages || []);
        setLastInboxSyncAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        );

        // Reload inquiries to reflect updated reply snippets
        const inqRes = await suiteFetch('/api/suite/gmail/inquiries');
        if (inqRes.ok) {
          const inqData = await inqRes.json();
          setInquiries(inqData.inquiries || []);
        }
      } catch (err: any) {
        if (!silent) {
          setGmailError(err?.message || 'Unable to read Gmail inbox.');
        }
      } finally {
        if (!silent) {
          setLoadingInbox(false);
        }
      }
    },
    [gmailToken, suiteFetch]
  );

  const handleSyncInbox = async (scopeOverride?: 'all' | 'hotel', searchOverride?: string) => {
    const targetScope = scopeOverride ?? inboxScope;
    const targetSearch = searchOverride ?? inboxSearch;
    await syncInboxInternal(targetScope, targetSearch, false);
  };

  useEffect(() => {
    if (!gmailToken || !isOnline) return;
    syncInboxInternal(inboxScope, inboxSearchRef.current, false);
    const intervalId = window.setInterval(() => {
      syncInboxInternal(inboxScope, inboxSearchRef.current, true);
    }, 45_000);
    return () => window.clearInterval(intervalId);
  }, [gmailToken, isOnline, inboxScope, syncInboxInternal]);

  return (
    <div className="space-y-6">
      {/* Gmail Connection Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {gmailToken ? `Gmail Connected: ${gmailEmail}` : `Gmail Dispatch Account: ${targetGmailAccount}`}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {gmailToken
                ? 'Ready to send hotel inquiries, receive incoming Gmail replies, and reply in-thread.'
                : `Connect ${targetGmailAccount} in-memory to send inquiries and receive incoming emails here.`}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {gmailToken ? (
            <>
              <button
                type="button"
                onClick={() => handleSyncInbox()}
                disabled={loadingInbox || !isOnline}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingInbox ? 'animate-spin' : ''}`} />
                <span>Refresh Inbox</span>
              </button>
              <button
                type="button"
                onClick={() => handleConnectGmail(DEFAULT_GMAIL_ACCOUNT)}
                disabled={connectingGmail || !isOnline}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Switch Account</span>
              </button>
              <button
                type="button"
                onClick={handleDisconnectGmail}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleConnectGmail(APPROVED_DEVELOPER_GMAIL)}
                disabled={connectingGmail || !isOnline}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                {connectingGmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                <span>Connect Gmail Now ({APPROVED_DEVELOPER_GMAIL})</span>
              </button>
              <input
                type="email"
                aria-label="Custom Gmail account email"
                value={targetGmailAccount}
                onChange={(e) => setTargetGmailAccount(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs w-52"
              />
              <button
                type="button"
                onClick={() => handleConnectGmail()}
                disabled={connectingGmail || !isOnline}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-950 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
              >
                <span>Sign in Custom</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTesterGuide((v) => !v)}
                className="px-2.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-[11px] font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
              >
                {showTesterGuide ? 'Hide 403 Fix' : 'Fix Error 403?'}
              </button>
            </>
          )}
        </div>
      </div>

      {!gmailToken && !showTesterGuide && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/60 text-[11px] text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            Seeing <span className="font-semibold">Error 403: access_denied (&ldquo;has not completed the Google verification process&rdquo;)</span> for{' '}
            <span className="font-mono font-semibold">{targetGmailAccount || DEFAULT_GMAIL_ACCOUNT}</span>? Add that email to{' '}
            <span className="font-semibold">Test users</span> in Google Cloud Console (takes 30 seconds).
          </span>
          <div className="flex items-center gap-2">
            <a
              href={GCP_OAUTH_AUDIENCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Add Test User</span>
            </a>
            <button
              type="button"
              onClick={() => setShowTesterGuide(true)}
              className="underline font-semibold cursor-pointer"
            >
              Step-by-step guide
            </button>
          </div>
        </div>
      )}

      {gmailError && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 space-y-2.5">
          <div className="font-medium">{gmailError}</div>
          <div className="flex flex-wrap items-center gap-2">
            {showDirectOAuthRecovery && (
              <button
                type="button"
                onClick={() => handleConnectDirectOAuth()}
                disabled={connectingGmail || !isOnline}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Try Direct Google OAuth</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleConnectGmail(APPROVED_DEVELOPER_GMAIL)}
              disabled={connectingGmail || !isOnline}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Use Approved Account ({APPROVED_DEVELOPER_GMAIL})</span>
            </button>
            {isInIframe && (
              <a
                href={getItinerarySuiteUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Itinerary Suite in New Tab</span>
              </a>
            )}
          </div>
        </div>
      )}

      {!gmailToken && showTesterGuide && (
        <div className="p-5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs text-slate-800 dark:text-slate-200 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-sm text-slate-900 dark:text-white">
                  How to fix &ldquo;Error 403: access_denied&rdquo; (Google verification block)
                </div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  Google Cloud project <span className="font-mono font-semibold">{GCP_PROJECT_ID}</span> has its OAuth Consent Screen in{' '}
                  <span className="font-semibold">Testing</span> mode, so Google blocks{' '}
                  <span className="font-mono font-semibold">{targetGmailAccount || DEFAULT_GMAIL_ACCOUNT}</span> until you allow it as a Test User (no app code can bypass Google&apos;s security screen).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowTesterGuide(false)}
              aria-label="Close guide"
              className="p-1 rounded-lg text-slate-500 hover:bg-amber-200/50 dark:hover:bg-amber-900/50 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <ol className="list-decimal list-inside space-y-1.5 text-slate-700 dark:text-slate-300 pl-1">
            <li>
              Click <span className="font-semibold">Open Google Cloud Test Users</span> below (log into Google Cloud with the project owner account{' '}
              <span className="font-mono">{APPROVED_DEVELOPER_GMAIL}</span>).
            </li>
            <li>
              Scroll to <span className="font-semibold">Test users</span>, click <span className="font-semibold">+ Add users</span>, paste{' '}
              <span className="font-mono font-semibold">{targetGmailAccount || DEFAULT_GMAIL_ACCOUNT}</span>, and click <span className="font-semibold">Save</span>.
            </li>
            <li>
              (Optional) To allow any Gmail without adding test users, click <span className="font-semibold">Publish App</span> on that same Audience page (users can then click{' '}
              <span className="font-semibold">Advanced &rarr; Go to app</span>).
            </li>
            <li>
              Come back here and click <span className="font-semibold">Sign in Custom</span> — <span className="font-mono">{targetGmailAccount || DEFAULT_GMAIL_ACCOUNT}</span> will connect right away.
            </li>
          </ol>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={GCP_OAUTH_AUDIENCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Google Cloud Test Users</span>
            </a>
            <button
              type="button"
              onClick={handleCopyAccountEmail}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 font-semibold cursor-pointer"
            >
              {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedEmail ? 'Copied Email!' : `Copy ${targetGmailAccount || DEFAULT_GMAIL_ACCOUNT}`}</span>
            </button>
            <button
              type="button"
              onClick={() => handleConnectGmail(APPROVED_DEVELOPER_GMAIL)}
              disabled={connectingGmail || !isOnline}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Connect {APPROVED_DEVELOPER_GMAIL} Now</span>
            </button>
          </div>
        </div>
      )}

      {sendSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{sendSuccessMsg}</span>
        </div>
      )}

      {/* Booking.com Connector: Live Rates & Official Hotel Emails */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#003580] dark:text-sky-400" />
                <span>Booking.com Live Rates & Hotel Email Finder</span>
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold uppercase tracking-wide">
                {demandApiConfigured ? 'Demand API v3 Active' : 'Booking.com Live Connected'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Find live Booking.com hotel properties, guest ratings, observed nightly rates, and direct official reservations emails so you can request B2B contract rates via Gmail
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={bookingSearchUrl || buildDirectBookingComUrl(bookingQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#003580] hover:bg-[#002860] text-white text-xs font-semibold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open on Booking.com</span>
            </a>
            <button
              type="button"
              onClick={openCustomComposerModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
            >
              <PenSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Compose Rate Email</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearchBookingCom();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold mb-1">Hotel or Destination on Booking.com</label>
            <input
              type="text"
              required
              value={bookingQuery}
              onChange={(e) => setBookingQuery(e.target.value)}
              placeholder="e.g. Heritance Kandalama, Water Garden Sigiriya, Ella"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Check-in</label>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => handleCheckInChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Check-out</label>
            <input
              type="date"
              min={checkIn}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">Guests & Currency</label>
            <div className="flex gap-1.5">
              <input
                type="number"
                min={1}
                max={30}
                value={guests}
                onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 2))}
                className="w-16 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs tabular-nums"
              />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="flex-1 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="LKR">LKR</option>
              </select>
            </div>
          </div>
          <div>
            <button
              type="submit"
              disabled={searchingBooking || !isOnline}
              className="w-full px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {searchingBooking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>{searchingBooking ? 'Searching Booking.com...' : 'Search Rates & Emails'}</span>
            </button>
          </div>
        </form>

        {bookingError && <p className="text-xs text-rose-600 dark:text-rose-400">{bookingError}</p>}
        {bookingSourceMode === 'directory_fallback' && bookingHotels.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200">
            Live Booking.com web search hit temporary Free Tier quota; showing matched Booking.com properties with direct{' '}
            <a
              href={bookingSearchUrl || buildDirectBookingComUrl(bookingQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold underline"
            >
              Booking.com live availability links
            </a>{' '}
            for exact nightly rates.
          </div>
        )}
        {bookingRawSummary && bookingHotels.length === 0 && (
          <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl">
            {bookingRawSummary}
          </p>
        )}

        {bookingHotels.length > 0 && (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {bookingHotels.map((hotel, idx) => (
                <div
                  key={`${hotel.hotelName}-${idx}`}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{hotel.hotelName}</h3>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {hotel.location} · {hotel.roomType}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {hotel.reviewScore && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#003580] text-white text-[10px] font-bold">
                            <Star className="w-2.5 h-2.5 fill-current" />
                            <span>{hotel.reviewScore}</span>
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                            hotel.emailFound
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {hotel.emailFound ? 'Email Found' : 'Manual Email'}
                        </span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          Booking.com Observed Rate
                        </div>
                        {hotel.nightlyRate ? (
                          <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {hotel.currency} {hotel.nightlyRate.toLocaleString()}
                            <span className="text-[11px] font-normal text-slate-500"> / night</span>
                          </div>
                        ) : (
                          <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Check exact dates on Booking.com
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {hotel.rateNote}
                        </div>
                      </div>
                      <a
                        href={hotel.bookingComUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#003580] hover:bg-[#002860] text-white text-[11px] font-semibold shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Booking.com</span>
                      </a>
                    </div>

                    <div className="text-xs space-y-1">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                        <Mail className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>
                          {hotel.reservationsEmail ||
                            'Booking.com hides direct email — click Ask Rates to enter hotel email or check website'}
                        </span>
                      </div>
                      {hotel.phone && (
                        <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                          <span>{hotel.phone}</span>
                        </div>
                      )}
                      {hotel.websiteUrl && (
                        <a
                          href={hotel.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span className="truncate max-w-[280px]">{hotel.websiteUrl}</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => openBookingDraftModal(hotel, 'rate_inquiry')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Ask Contract Rates (Gmail)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openBookingDraftModal(hotel, 'booking_confirmation')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900 text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                      <span>Booking Confirmation</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {bookingSources.length > 0 && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                <span className="font-semibold">Live Sources:</span>
                {bookingSources.map((src, i) => (
                  <a
                    key={`${src.uri}-${i}`}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span className="truncate max-w-[200px]">{src.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Curated Admin Studio Hotel Contract Rates */}
      {adminRates.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">Your Admin Studio Contract Rates ({adminRates.length})</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Curated B2B hotel rates uploaded in Suite Admin — click to send inquiries or confirmations via Gmail
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {adminRates.map((rate) => (
              <div
                key={rate.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                      {rate.destination} · {rate.boardBasis}
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{rate.hotelName}</div>
                    <div className="text-xs text-slate-500">{rate.roomCategory}</div>
                    {rate.reservationsEmail && (
                      <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 mt-1">
                        {rate.reservationsEmail}
                      </div>
                    )}
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    {rate.rackRate > 0 && (
                      <div className="text-[11px] text-slate-400 line-through">
                        {rate.currency} {rate.rackRate.toLocaleString()}
                      </div>
                    )}
                    <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                      {rate.currency} {rate.contractRate.toLocaleString()}
                      <span className="text-[10px] font-normal text-slate-500"> /night</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDraft({
                        hotelName: rate.hotelName,
                        to: rate.reservationsEmail,
                        subject: `Tour Operator Contract Rate Inquiry — ${rate.hotelName} (${checkIn} to ${checkOut})`,
                        body: `Dear Reservations Team at ${rate.hotelName},\n\nGreetings from Hansana Tours And Travels PVT LTD.\n\nPlease confirm availability and current net B2B rates for:\n- Dates: ${checkIn} to ${checkOut}\n- Guests: ${guests} Pax\n- Room Category: ${rate.roomCategory} (${rate.boardBasis})\n- Contract Reference Rate: ${rate.currency} ${rate.contractRate} / night\n\nWarm regards,\nContracting Desk · Hansana Tours And Travels PVT LTD`,
                        destination: rate.destination,
                        checkIn,
                        checkOut,
                        roomType: `${rate.roomCategory} (${rate.boardBasis})`,
                        estimatedRate: rate.contractRate,
                        currency: rate.currency,
                        inquiryType: 'rate_inquiry',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900 text-xs font-semibold cursor-pointer"
                  >
                    <Send className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Rate Inquiry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPendingDraft({
                        hotelName: rate.hotelName,
                        to: rate.reservationsEmail,
                        subject: `Booking Confirmation Request — ${rate.hotelName} (${activeItinerary?.referenceCode || 'Hansana Tours'})`,
                        body: `Dear Reservations Team at ${rate.hotelName},\n\nPlease confirm our booking allocation under Hansana Tours And Travels PVT LTD:\n\n- Reference: ${activeItinerary?.referenceCode || 'HT-CIR'}\n- Guest Name: ${activeItinerary?.clientName || 'VIP Client'} (${guests} Pax)\n- Check-in: ${checkIn} | Check-out: ${checkOut}\n- Room Category: ${rate.roomCategory} (${rate.boardBasis})\n- Contract Rate: ${rate.currency} ${rate.contractRate} / night\n\nKindly reply with the official Booking Confirmation Number.\n\nWarm regards,\nHansana Tours And Travels PVT LTD`,
                        destination: rate.destination,
                        checkIn,
                        checkOut,
                        roomType: `${rate.roomCategory} (${rate.boardBasis})`,
                        estimatedRate: rate.contractRate,
                        currency: rate.currency,
                        inquiryType: 'booking_confirmation',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Send Booking Confirmation</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live AI Hotel Rate Lookup Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <h2 className="text-base font-bold mb-1">Live AI Hotel Rate Lookup</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Query indicative tour-operator contract rates vs rack rates and generate instant inquiry/confirmation drafts
        </p>

        <form onSubmit={handleLookupRates} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold mb-1">Destination</label>
            <input
              type="text"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Preferred Property (Optional)</label>
            <input
              type="text"
              value={preferredHotel}
              onChange={(e) => setPreferredHotel(e.target.value)}
              placeholder="e.g. Water Garden"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Check-in</label>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => handleCheckInChange(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Check-out</label>
            <input
              type="date"
              min={checkIn}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Tier & Currency</label>
            <div className="flex gap-1.5">
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="flex-1 px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="5-Star Luxury Boutique">5-Star</option>
                <option value="4-Star Resort">4-Star</option>
                <option value="Heritage Villa">Heritage</option>
              </select>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-16 px-1.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="LKR">LKR</option>
              </select>
            </div>
          </div>
          <div>
            <button
              type="submit"
              disabled={lookingUp || !isOnline}
              className="w-full py-2 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {lookingUp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>{lookingUp ? 'Looking up...' : 'Lookup Rates'}</span>
            </button>
          </div>
        </form>

        {lookupError && <p className="mt-3 text-xs text-rose-600 dark:text-rose-400">{lookupError}</p>}
        {seasonAdvisory && (
          <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-200 dark:border-slate-800 pt-3">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Seasonal Rate Advisory: </span>
            {seasonAdvisory}
          </p>
        )}
      </div>

      {/* Hotel Rate Results */}
      {candidates.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {candidates.map((hotel, idx) => (
            <div
              key={`${hotel.hotelName}-${idx}`}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      {hotel.starRating}-Star · {hotel.boardBasis}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-slate-400" />
                      <span>{hotel.hotelName}</span>
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {hotel.roomCategory}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-xs text-slate-400 line-through">
                      Rack {currency} {Number(hotel.rackRatePerNight).toLocaleString()}
                    </div>
                    <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                      {currency} {Number(hotel.contractRatePerNight).toLocaleString()}
                      <span className="text-[11px] font-normal text-slate-500"> /night</span>
                    </div>
                  </div>
                </div>
                {hotel.highlights && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
                    {hotel.highlights}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] text-slate-500 truncate max-w-[165px]">
                    {hotel.reservationsEmail}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSearchBookingCom(`${hotel.hotelName} ${destination}`)}
                    disabled={searchingBooking || !isOnline}
                    className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer shrink-0"
                  >
                    Check Booking.com & Email
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openConfirmationModal(hotel, 'rate_inquiry')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    <Send className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Rate Inquiry</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openConfirmationModal(hotel, 'booking_confirmation')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Send Booking Confirmation</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dispatched Inquiries & Gmail Inbox Replies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <h3 className="text-sm font-bold mb-3">Dispatched Hotel Inquiries & Confirmations</h3>
          {inquiries.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No hotel rate inquiries or booking confirmations dispatched yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {inquiries.map((inq) => (
                <div key={inq.id} className="py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">{inq.hotelName}</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 uppercase text-[10px]">
                      {inq.status}
                    </span>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    To: {inq.hotelEmail} · {inq.roomType}
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 truncate">{inq.subject}</div>
                  {inq.replySnippet && (
                    <div className="mt-1 p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200">
                      Inbox Reply: {inq.replySnippet}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Inbox className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Received Gmail Inbox</span>
              {inboxMessages.some((m) => m.isUnread) && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  {inboxMessages.filter((m) => m.isUnread).length} unread
                </span>
              )}
            </h3>
            <div className="flex items-center gap-1.5">
              {lastInboxSyncAt && gmailToken && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500">
                  Synced {lastInboxSyncAt}
                </span>
              )}
              {gmailToken && (
                <button
                  type="button"
                  onClick={() => handleSyncInbox()}
                  disabled={loadingInbox || !isOnline}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-semibold cursor-pointer"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingInbox ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-950 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setInboxScope('all')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  inboxScope === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All Inbox
              </button>
              <button
                type="button"
                onClick={() => setInboxScope('hotel')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  inboxScope === 'hotel'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Hotel & Rate Replies
              </button>
            </div>

            {gmailToken && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSyncInbox(inboxScope, inboxSearch);
                }}
                className="flex items-center gap-1.5 flex-1 min-w-[180px] max-w-xs"
              >
                <input
                  type="text"
                  value={inboxSearch}
                  onChange={(e) => setInboxSearch(e.target.value)}
                  placeholder="Search sender, hotel, subject..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px]"
                />
                {inboxSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setInboxSearch('');
                      handleSyncInbox(inboxScope, '');
                    }}
                    aria-label="Clear inbox search"
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loadingInbox || !isOnline}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Search
                </button>
              </form>
            )}
          </div>

          {!gmailToken ? (
            <div className="py-6 text-center space-y-2.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connect Gmail to receive incoming hotel rate replies and emails directly in this inbox.
              </p>
              <button
                type="button"
                onClick={() => handleConnectGmail(APPROVED_DEVELOPER_GMAIL)}
                disabled={connectingGmail || !isOnline}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                {connectingGmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                <span>Connect Gmail ({APPROVED_DEVELOPER_GMAIL})</span>
              </button>
            </div>
          ) : loadingInbox && inboxMessages.length === 0 ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
              <span>Loading received emails from Gmail...</span>
            </div>
          ) : inboxMessages.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No received emails matched this filter. Switch to All Inbox or clear your search.
            </p>
          ) : (
            <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 pr-1">
              {inboxMessages.map((msg) => (
                <div
                  key={msg.id}
                  onClick={() => setSelectedInboxMessage(msg)}
                  className="py-3 text-xs space-y-1.5 cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-2 -mx-2 rounded-lg transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {msg.isUnread && (
                        <span
                          className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                          title="Unread email"
                        />
                      )}
                      <span
                        className={`truncate ${
                          msg.isUnread
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-semibold text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {msg.subject}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedInboxMessage(msg);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-semibold cursor-pointer"
                      >
                        <MailOpen className="w-3 h-3 text-slate-500" />
                        <span>Read</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openReplyModal(msg);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold cursor-pointer"
                      >
                        <Reply className="w-3 h-3" />
                        <span>Reply</span>
                      </button>
                    </div>
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 truncate text-[11px]">
                    {msg.from} · {msg.date}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 line-clamp-2">{msg.snippet}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Read Received Email Modal */}
      {selectedInboxMessage && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-1 min-w-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-white break-words">
                  {selectedInboxMessage.subject}
                </h3>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  From: <span className="font-medium text-slate-700 dark:text-slate-200">{selectedInboxMessage.from}</span>
                </div>
                {selectedInboxMessage.replyTo &&
                  selectedInboxMessage.replyTo !== selectedInboxMessage.from && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Reply-To: <span className="font-mono">{selectedInboxMessage.replyTo}</span>
                    </div>
                  )}
                <div className="text-[11px] text-slate-400 dark:text-slate-500">
                  Received: {selectedInboxMessage.date}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInboxMessage(null)}
                aria-label="Close email reader"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[52vh] overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {selectedInboxMessage.bodyText || selectedInboxMessage.snippet || '(No message content)'}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedInboxMessage(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => openReplyModal(selectedInboxMessage)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
              >
                <Reply className="w-3.5 h-3.5" />
                <span>Reply via Gmail</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Dialog Before Gmail Dispatch */}
      {pendingDraft && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <h3 className="text-base font-bold">
                {pendingDraft.threadId
                  ? 'Confirm Gmail Thread Reply'
                  : `Confirm Gmail ${pendingDraft.inquiryType === 'booking_confirmation' ? 'Booking Confirmation' : 'Rate Inquiry'}`}
              </h3>
              <button
                type="button"
                onClick={() => setPendingDraft(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmedSend} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold mb-1">Recipient Hotel Email</label>
                <input
                  type="email"
                  required
                  value={pendingDraft.to}
                  onChange={(e) => setPendingDraft({ ...pendingDraft, to: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={pendingDraft.subject}
                  onChange={(e) => setPendingDraft({ ...pendingDraft, subject: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Message Body</label>
                <textarea
                  rows={8}
                  required
                  value={pendingDraft.body}
                  onChange={(e) => setPendingDraft({ ...pendingDraft, body: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
                />
              </div>

              {!gmailToken && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Connect Gmail to send directly from this software, or open pre-filled in Gmail Web / Mail App.
                  </span>
                  <button
                    type="button"
                    onClick={() => handleConnectGmail(APPROVED_DEVELOPER_GMAIL)}
                    disabled={connectingGmail || !isOnline}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
                  >
                    {connectingGmail ? <Loader2 className="w-3 h-3 animate-spin" /> : <Mail className="w-3 h-3" />}
                    <span>Connect {APPROVED_DEVELOPER_GMAIL}</span>
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(pendingDraft.to)}&su=${encodeURIComponent(pendingDraft.subject)}&body=${encodeURIComponent(pendingDraft.body)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Gmail Web</span>
                  </a>
                  <a
                    href={`mailto:${encodeURIComponent(pendingDraft.to)}?subject=${encodeURIComponent(pendingDraft.subject)}&body=${encodeURIComponent(pendingDraft.body)}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold"
                  >
                    <Mail className="w-3.5 h-3.5 text-slate-500" />
                    <span>Mail App</span>
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingDraft(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={sendingEmail || !gmailToken}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                  >
                    {sendingEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>{sendingEmail ? 'Sending via Gmail...' : 'Send Email via Gmail'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
