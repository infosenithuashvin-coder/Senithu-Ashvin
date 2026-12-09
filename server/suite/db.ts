import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { DatabaseSync } from 'node:sqlite';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'itinerary-suite.db');
export const suiteDb = new DatabaseSync(dbPath);

// SQLite concurrency & integrity optimizations
suiteDb.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA synchronous = NORMAL;
  PRAGMA temp_store = MEMORY;
  PRAGMA busy_timeout = 5000;
`);

// Schema + Indexes + FTS5 full-text search virtual table
suiteDb.exec(`
  CREATE TABLE IF NOT EXISTS suite_users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    password_hash TEXT,
    display_name TEXT NOT NULL,
    is_guest INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS suite_itineraries (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    reference_code TEXT NOT NULL,
    client_name TEXT NOT NULL,
    client_email TEXT DEFAULT '',
    pax INTEGER NOT NULL DEFAULT 2,
    start_date TEXT DEFAULT '',
    end_date TEXT DEFAULT '',
    currency TEXT NOT NULL DEFAULT 'USD',
    tax_rate REAL NOT NULL DEFAULT 15,
    status TEXT NOT NULL DEFAULT 'draft',
    data_json TEXT NOT NULL,
    pinned_offline INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES suite_users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_suite_itineraries_user_updated
    ON suite_itineraries(user_id, updated_at DESC);

  CREATE TABLE IF NOT EXISTS suite_gallery_photos (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    destination TEXT NOT NULL,
    title TEXT NOT NULL,
    caption TEXT DEFAULT '',
    image_url TEXT NOT NULL,
    tags TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES suite_users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_suite_gallery_user_dest
    ON suite_gallery_photos(user_id, destination);

  CREATE TABLE IF NOT EXISTS suite_hotel_inquiries (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    itinerary_id TEXT DEFAULT '',
    hotel_name TEXT NOT NULL,
    hotel_email TEXT NOT NULL,
    destination TEXT DEFAULT '',
    check_in TEXT DEFAULT '',
    check_out TEXT DEFAULT '',
    room_type TEXT DEFAULT '',
    estimated_rate REAL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'USD',
    inquiry_type TEXT NOT NULL DEFAULT 'rate_inquiry',
    status TEXT NOT NULL DEFAULT 'dispatched',
    gmail_message_id TEXT DEFAULT '',
    gmail_thread_id TEXT DEFAULT '',
    subject TEXT DEFAULT '',
    body_preview TEXT DEFAULT '',
    reply_snippet TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES suite_users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_suite_inquiries_user_created
    ON suite_hotel_inquiries(user_id, created_at DESC);

  CREATE TABLE IF NOT EXISTS suite_vault_docs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    itinerary_id TEXT DEFAULT '',
    doc_type TEXT NOT NULL,
    title TEXT NOT NULL,
    reference_no TEXT DEFAULT '',
    holder_name TEXT DEFAULT '',
    issue_date TEXT DEFAULT '',
    expiry_date TEXT DEFAULT '',
    tags TEXT DEFAULT '',
    content_text TEXT NOT NULL,
    attachment_data TEXT DEFAULT '',
    attachment_mime TEXT DEFAULT '',
    pinned_offline INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES suite_users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_suite_vault_user_updated
    ON suite_vault_docs(user_id, updated_at DESC);

  CREATE INDEX IF NOT EXISTS idx_suite_vault_user_pinned
    ON suite_vault_docs(user_id, pinned_offline);

  CREATE VIRTUAL TABLE IF NOT EXISTS suite_vault_fts USING fts5(
    doc_id UNINDEXED,
    user_id UNINDEXED,
    title,
    doc_type,
    reference_no,
    holder_name,
    tags,
    content_text,
    tokenize='porter unicode61'
  );

  CREATE TABLE IF NOT EXISTS suite_hotel_rates (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    hotel_name TEXT NOT NULL,
    destination TEXT NOT NULL,
    room_category TEXT DEFAULT 'Deluxe Room',
    board_basis TEXT DEFAULT 'HB',
    contract_rate REAL NOT NULL DEFAULT 0,
    rack_rate REAL NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'USD',
    reservations_email TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    website_url TEXT DEFAULT '',
    booking_com_url TEXT DEFAULT '',
    valid_until TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    updated_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES suite_users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_suite_hotel_rates_user_dest
    ON suite_hotel_rates(user_id, destination, updated_at DESC);
`);

export function withTransaction<T>(fn: () => T): T {
  suiteDb.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    suiteDb.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      suiteDb.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors if connection already rolled back
    }
    throw err;
  }
}

export function sanitizeFtsQuery(raw: string): string {
  const tokens = raw
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ''))
    .filter((t) => t.length > 0)
    .slice(0, 10);

  if (tokens.length === 0) return '';
  return tokens.map((t) => `"${t.replace(/"/g, '')}"*`).join(' AND ');
}

export function seedStarterWorkspaceForUser(userId: string, displayName: string): void {
  const now = new Date().toISOString();
  const itinId = `itin_${crypto.randomUUID().slice(0, 8)}`;
  const startDate = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0];
  const endDate = new Date(Date.now() + 19 * 86400000).toISOString().split('T')[0];

  const starterItinerary = {
    id: itinId,
    title: 'Ceylon Heritage & Southern Coast Signature Circuit',
    referenceCode: `HT-CIR-${Math.floor(1000 + Math.random() * 9000)}`,
    clientName: displayName === 'Guest Explorer' ? 'Elena & Marcus Vance' : `${displayName} Client Circuit`,
    clientEmail: 'reservations@example.com',
    pax: 2,
    startDate,
    endDate,
    currency: 'USD',
    taxRate: 15,
    status: 'confirmed',
    overview:
      'A 6-day private chauffeur-driven Sri Lanka grand circuit linking the Cultural Triangle, sacred hill capital Kandy, misty tea ridges of Ella, Yala leopard plains, and UNESCO-listed Galle Fort.',
    vehicleType: 'Mercedes-Benz Vito Tourer (Private Chauffeur-Guide)',
    guideName: 'Ruwan Bandara (SLTDA Licensed National Guide)',
    inclusions: [
      'Private air-conditioned touring vehicle with licensed chauffeur-guide',
      '5 nights 5-star boutique & heritage accommodations on Half Board basis',
      'Private 4x4 Yala National Park morning & dusk safari jeep with tracker',
      'First-class scenic observation rail tickets (Kandy to Ella)',
      '24/7 Hansana Tours concierge dispatch & airport VIP meet-and-greet',
    ],
    exclusions: [
      'International airfare & Sri Lanka ETA visa fee',
      'Lunches, beverages, and personal gratuities',
      'Optional hot-air ballooning in Dambulla',
    ],
    routeStops: [
      { code: 'CMB', name: 'Colombo / Katunayake', lat: 7.1808, lng: 79.8841, day: 1 },
      { code: 'SIG', name: 'Sigiriya Rock', lat: 7.957, lng: 80.7603, day: 1 },
      { code: 'KDY', name: 'Kandy Sacred City', lat: 7.2906, lng: 80.6337, day: 2 },
      { code: 'ELL', name: 'Ella Tea Highlands', lat: 6.8667, lng: 81.0466, day: 3 },
      { code: 'YAL', name: 'Yala Reserve', lat: 6.3728, lng: 81.5169, day: 4 },
      { code: 'GLL', name: 'Galle Fort & Coast', lat: 6.0329, lng: 80.2168, day: 5 },
    ],
    days: [
      {
        dayNumber: 1,
        date: startDate,
        destination: 'Sigiriya',
        title: 'Arrival & Sigiriya Lion Rock Fortress Sunset',
        morning: 'VIP arrival at Bandaranaike International Airport; private transfer north through lush coconut estates to Cultural Triangle.',
        afternoon: 'Check-in at Water Garden Sigiriya, followed by guided ascent of the 5th-century Sigiriya Rock Citadel & water gardens.',
        evening: 'Private candlelit courtyard dinner overlooking the illuminated monolith.',
        accommodation: 'Water Garden Sigiriya (Deluxe Villa)',
        hotelEmail: 'reservations@watergardensigiriya.example.com',
        meals: 'Dinner (HB)',
        transport: 'Private Luxury Van · 155 km (3h 30m)',
        estimatedCost: 680,
        photoId: 'preset-sigiriya',
        photoTitle: 'Sigiriya Lion Rock Fortress',
      },
      {
        dayNumber: 2,
        date: new Date(Date.parse(startDate) + 86400000).toISOString().split('T')[0],
        destination: 'Kandy',
        title: 'Dambulla Caves & Temple of the Sacred Tooth Relic',
        morning: 'Explore the golden-painted Dambulla Cave Temple complex and Matale spice conservatory.',
        afternoon: 'Arrive in Kandy hill capital; private walk around Kandy Lake and Royal Botanical Gardens.',
        evening: 'Evening ceremony at Sri Dalada Maligawa (Temple of the Sacred Tooth Relic).',
        accommodation: 'Kings Pavilion Kandy (Junior Suite)',
        hotelEmail: 'reservations@kingspavilion.example.com',
        meals: 'Breakfast & Dinner (HB)',
        transport: 'Private Luxury Van · 92 km (2h 40m)',
        estimatedCost: 590,
        photoId: 'preset-kandy',
        photoTitle: 'Kandy Lake & Sacred Temple',
      },
      {
        dayNumber: 3,
        date: new Date(Date.parse(startDate) + 2 * 86400000).toISOString().split('T')[0],
        destination: 'Ella',
        title: 'Highland Tea Rail Journey & Nine Arches Bridge',
        morning: 'Board reserved first-class carriages winding through emerald tea terraces to Ella.',
        afternoon: 'Guided walk across the colonial stone Nine Arches Bridge & Little Adam’s Peak ridge.',
        evening: 'Artisanal Ceylon high-tea tasting and fireside dinner in misty cloud forest.',
        accommodation: '98 Acres Resort & Spa (Executive Chalet)',
        hotelEmail: 'reservations@98acres.example.com',
        meals: 'Breakfast & Dinner (HB)',
        transport: 'Scenic Hill Train + Chauffeur Transfer',
        estimatedCost: 640,
        photoId: 'preset-ella',
        photoTitle: 'Ella Nine Arches & Tea Valleys',
      },
      {
        dayNumber: 4,
        date: new Date(Date.parse(startDate) + 3 * 86400000).toISOString().split('T')[0],
        destination: 'Yala',
        title: 'Yala National Park Private Leopard Expedition',
        morning: 'Descend via Ravana Falls toward the southern dry-zone plains bordering Yala Block 1.',
        afternoon: 'Private 4x4 safari expedition tracking Sri Lankan leopards, sloth bears, and elephant herds.',
        evening: 'Beachfront campfire dining under dry-zone stars.',
        accommodation: 'Wild Coast Tented Lodge (Cocoon Suite)',
        hotelEmail: 'reservations@wildcoastlodge.example.com',
        meals: 'All-Inclusive Safari Board',
        transport: 'Private Van + Customized 4x4 Safari Jeep',
        estimatedCost: 920,
        photoId: 'preset-yala',
        photoTitle: 'Yala National Park Safari',
      },
      {
        dayNumber: 5,
        date: new Date(Date.parse(startDate) + 4 * 86400000).toISOString().split('T')[0],
        destination: 'Galle Fort',
        title: 'Southern Coastline & UNESCO Galle Dutch Fort',
        morning: 'Scenic coastal drive pausing along Mirissa coconut headlands and Weligama stilt fishermen.',
        afternoon: 'Curated architectural walking tour of 17th-century Galle Fort ramparts & lighthouse.',
        evening: 'Sunset cocktails on the Dutch bastion and seafood tasting menu.',
        accommodation: 'Amangalla Galle Fort (Heritage Chamber)',
        hotelEmail: 'reservations@amangalla.example.com',
        meals: 'Breakfast & Dinner (HB)',
        transport: 'Private Coastal Transfer · 148 km (2h 30m)',
        estimatedCost: 760,
        photoId: 'preset-galle',
        photoTitle: 'Galle Fort Ramparts & Lighthouse',
      },
      {
        dayNumber: 6,
        date: endDate,
        destination: 'Mirissa',
        title: 'Southern Bay Sunrise & Airport Departure',
        morning: 'Leisurely sunrise breakfast along the Indian Ocean bay and final coastal relaxation.',
        afternoon: 'Expressway transfer directly to Bandaranaike International Airport for onward flight.',
        evening: 'VIP departure assistance.',
        accommodation: 'Day-use Suite / Airport Transfer',
        hotelEmail: '',
        meals: 'Breakfast',
        transport: 'Southern Expressway Private Van · 155 km (2h 10m)',
        estimatedCost: 240,
        photoId: 'preset-mirissa',
        photoTitle: 'Mirissa Crescent Bay',
      },
    ],
    invoiceLineItems: [
      { description: '6-Day Luxury Boutique Accommodation Package (5 Nights Twin/Double)', quantity: 1, unitPrice: 2450 },
      { description: 'Private Chauffeur-Guided Mercedes Tourer & Fuel (6 Days)', quantity: 6, unitPrice: 135 },
      { description: 'Private 4x4 Yala National Park Safari & Tracker Permits', quantity: 2, unitPrice: 145 },
      { description: 'Sigiriya Fortress, Dambulla Caves & Kandy Temple Entry Passes', quantity: 2, unitPrice: 95 },
      { description: 'First-Class Scenic Highland Rail Reservations (Kandy to Ella)', quantity: 2, unitPrice: 45 },
    ],
    invoiceNotes:
      'Commercial Tax Invoice issued by Hansana Tours And Travels PVT LTD. Settled in full prior to circuit departure via Wire Transfer or Corporate Card.',
    pinnedOffline: true,
    updatedAt: now,
    createdAt: now,
  };

  withTransaction(() => {
    suiteDb
      .prepare(
        `INSERT INTO suite_itineraries
         (id, user_id, title, reference_code, client_name, client_email, pax, start_date, end_date, currency, tax_rate, status, data_json, pinned_offline, updated_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        itinId,
        userId,
        starterItinerary.title,
        starterItinerary.referenceCode,
        starterItinerary.clientName,
        starterItinerary.clientEmail,
        starterItinerary.pax,
        starterItinerary.startDate,
        starterItinerary.endDate,
        starterItinerary.currency,
        starterItinerary.taxRate,
        starterItinerary.status,
        JSON.stringify(starterItinerary),
        1,
        now,
        now
      );

    const starterDocs = [
      {
        id: `doc_${crypto.randomUUID().slice(0, 8)}`,
        docType: 'Flight Ticket',
        title: 'Emirates EK-650 Inbound & EK-651 Return E-Ticket',
        referenceNo: 'EK-176-88492014',
        holderName: starterItinerary.clientName,
        issueDate: now.split('T')[0],
        expiryDate: endDate,
        tags: 'flight, colombo, cmb, emirates, boarding, pinned',
        contentText:
          'Passenger: Elena Vance & Marcus Vance. Flight EK-650 DXB to CMB arriving 08:25 local time at Bandaranaike International Airport. Return EK-651 CMB to DXB departing 22:10. Terminal 3 Business Class Lounge & Fast-Track Immigration included.',
        pinned: 1,
      },
      {
        id: `doc_${crypto.randomUUID().slice(0, 8)}`,
        docType: 'Hotel Voucher',
        title: 'Water Garden Sigiriya & Wild Coast Tented Lodge Confirmed Vouchers',
        referenceNo: 'HT-VCH-44910',
        holderName: starterItinerary.clientName,
        issueDate: now.split('T')[0],
        expiryDate: endDate,
        tags: 'sigiriya, yala, voucher, half-board, hotel',
        contentText:
          'Confirmed Deluxe Villa at Water Garden Sigiriya (Check-in Day 1) and Cocoon Suite at Wild Coast Tented Lodge Yala (Check-in Day 4). Half Board & Private Safari Tracker included. Emergency Duty Manager: +94 11 255 8899.',
        pinned: 1,
      },
      {
        id: `doc_${crypto.randomUUID().slice(0, 8)}`,
        docType: 'Permit & Visa',
        title: 'Sri Lanka ETA Visa Approval & Yala Block 1 Jeep Permit',
        referenceNo: 'ETA-LK-993012',
        holderName: starterItinerary.clientName,
        issueDate: now.split('T')[0],
        expiryDate: endDate,
        tags: 'visa, eta, yala, safari, permit, passport',
        contentText:
          'Electronic Travel Authorization approved for 30 days double-entry tourism. Paired with Wildlife Conservation Department Vehicle Permit #YALA-B1-784 for dawn game drive access.',
        pinned: 1,
      },
    ];

    const insertDoc = suiteDb.prepare(
      `INSERT INTO suite_vault_docs
       (id, user_id, itinerary_id, doc_type, title, reference_no, holder_name, issue_date, expiry_date, tags, content_text, attachment_data, attachment_mime, pinned_offline, updated_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', ?, ?, ?)`
    );
    const insertFts = suiteDb.prepare(
      `INSERT INTO suite_vault_fts (doc_id, user_id, title, doc_type, reference_no, holder_name, tags, content_text)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const d of starterDocs) {
      insertDoc.run(
        d.id,
        userId,
        itinId,
        d.docType,
        d.title,
        d.referenceNo,
        d.holderName,
        d.issueDate,
        d.expiryDate,
        d.tags,
        d.contentText,
        d.pinned,
        now,
        now
      );
      insertFts.run(
        d.id,
        userId,
        d.title,
        d.docType,
        d.referenceNo,
        d.holderName,
        d.tags,
        d.contentText
      );
    }
  });
}
