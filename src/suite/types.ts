export type SuiteFormatMode = 'dossier' | 'summary' | 'invoice';
export type SuiteWorkspaceTab =
  | 'itineraries'
  | 'gallery'
  | 'hotels_gmail'
  | 'video_studio'
  | 'vault'
  | 'admin_studio';

export interface SuiteUser {
  id: string;
  email: string | null;
  displayName: string;
  isGuest: boolean;
  createdAt: string;
}

export interface RouteStop {
  code: string;
  name: string;
  lat: number;
  lng: number;
  day: number;
}

export interface ItineraryDay {
  dayNumber: number;
  date: string;
  destination: string;
  title: string;
  morning: string;
  afternoon: string;
  evening: string;
  accommodation: string;
  hotelEmail?: string;
  meals: string;
  transport: string;
  estimatedCost: number;
  photoId?: string;
  photoTitle?: string;
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface SuiteItinerary {
  id: string;
  title: string;
  referenceCode: string;
  clientName: string;
  clientEmail?: string;
  pax: number;
  startDate: string;
  endDate: string;
  currency: string;
  taxRate: number;
  status: string;
  overview: string;
  vehicleType?: string;
  guideName?: string;
  inclusions: string[];
  exclusions: string[];
  routeStops: RouteStop[];
  days: ItineraryDay[];
  invoiceLineItems: InvoiceLineItem[];
  invoiceNotes?: string;
  pinnedOffline?: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface GalleryPhoto {
  id: string;
  destination: string;
  title: string;
  caption: string;
  imageUrl: string;
  tags: string;
  isPreset?: boolean;
  createdAt?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface HotelContactCandidate {
  hotelName: string;
  location: string;
  reservationsEmail: string;
  phone: string;
  websiteUrl: string;
  notes: string;
  emailFound: boolean;
  inquirySubject: string;
  inquiryBody: string;
}

export interface BookingComHotelResult {
  hotelName: string;
  location: string;
  bookingComUrl: string;
  reviewScore: string;
  roomType: string;
  nightlyRate: number | null;
  currency: string;
  rateNote: string;
  reservationsEmail: string;
  emailFound: boolean;
  phone: string;
  websiteUrl: string;
  sourceMode: 'booking_demand_api' | 'booking_web_grounded' | 'directory_fallback';
  inquirySubject: string;
  inquiryBody: string;
}

export interface HotelRateCandidate {
  hotelName: string;
  starRating: number;
  roomCategory: string;
  boardBasis: string;
  contractRatePerNight: number;
  rackRatePerNight: number;
  reservationsEmail: string;
  highlights?: string;
  inquirySubject: string;
  inquiryBody: string;
}

export interface HotelInquiryRecord {
  id: string;
  itineraryId: string;
  hotelName: string;
  hotelEmail: string;
  destination: string;
  checkIn: string;
  checkOut: string;
  roomType: string;
  estimatedRate: number;
  currency: string;
  inquiryType: 'rate_inquiry' | 'booking_confirmation';
  status: string;
  gmailMessageId: string;
  gmailThreadId: string;
  subject: string;
  bodyPreview: string;
  replySnippet: string;
  createdAt: string;
}

export interface GmailInboxMessage {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  replyTo?: string;
  date: string;
  snippet: string;
  bodyText?: string;
  isUnread?: boolean;
}

export interface VaultDocument {
  id: string;
  itineraryId: string;
  docType: string;
  title: string;
  referenceNo: string;
  holderName: string;
  issueDate: string;
  expiryDate: string;
  tags: string;
  contentText: string;
  attachmentData?: string;
  attachmentMime?: string;
  pinnedOffline: boolean;
  matchSnippet?: string;
  updatedAt: string;
  createdAt: string;
}

export interface AdminHotelRate {
  id: string;
  hotelName: string;
  destination: string;
  roomCategory: string;
  boardBasis: string;
  contractRate: number;
  rackRate: number;
  currency: string;
  reservationsEmail: string;
  phone: string;
  websiteUrl: string;
  bookingComUrl: string;
  validUntil: string;
  notes: string;
  updatedAt: string;
  createdAt: string;
}

export interface VideoStoryboardScene {
  dayNumber: number;
  headline: string;
  durationSec: number;
  narration: string;
  onScreenCaption: string;
  googleFlowPrompt: string;
  googleVidsCue: string;
}

export interface VideoStoryboardResult {
  videoTitle: string;
  tagline: string;
  musicMood: string;
  narrationScript: string;
  googleVidsOutline: string;
  scenes: VideoStoryboardScene[];
}
