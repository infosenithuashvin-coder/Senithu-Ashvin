import { 
  Account, 
  CompanySettings, 
  Contact, 
  Expense, 
  Invoice, 
  BankTransaction, 
  JournalEntry, 
  CurrencyDefinition, 
  PaymentGatewayConfig, 
  GatewayTransactionEvent, 
  ExpenseCategory, 
  BudgetAlertSettings, 
  BudgetAlertLog,
  TourBooking,
  TourPackage,
  TourVehicle,
  TourGuide,
  InventoryItem,
  InventoryMovement,
  JarvisScheduleItem,
  JarvisSmartDevice,
  SystemBackgroundConfig
} from '../types/accounting';

export const DEFAULT_BACKGROUND_CONFIG: SystemBackgroundConfig = {
  imageUrl: null,
  opacity: 0.35,
  blur: 0,
  fit: 'cover',
  overlay: 'auto',
  includeLoginPortal: true,
};

export const SUPPORTED_CURRENCIES: CurrencyDefinition[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'Rs', flag: '🇱🇰' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', flag: '🇦🇺' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', flag: '🇨🇦' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', flag: '🇯🇵' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', flag: '🇸🇬' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', flag: '🇳🇿' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF', flag: '🇨🇭' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', flag: '🇮🇳' },
];

export const DEFAULT_USD_RATES: Record<string, number> = {
  USD: 1.0,
  LKR: 305.50,
  EUR: 1.085,
  GBP: 1.295,
  AUD: 0.655,
  CAD: 0.735,
  JPY: 0.0066,
  SGD: 0.760,
  NZD: 0.605,
  CHF: 1.135,
  INR: 0.0119,
};

export const INITIAL_COMPANY_SETTINGS: CompanySettings = {
  name: 'Hansana Tours And Travels PVT LTD',
  taxNumber: 'PV-00293189',
  email: 'accounts@hansanatours.com',
  phone: '+94 11 234 5678',
  address: 'No. 45 Galle Road, Colombo 03, Sri Lanka',
  currency: 'USD',
  currencySymbol: '$',
  taxName: 'VAT / GST',
  standardTaxRate: 0.10,
  fiscalYearEnd: 'December 31',
  exchangeRates: DEFAULT_USD_RATES,
  logoUrl: '/assets/aistudio/images_bbd1a3a5.jpg',
  systemBackground: DEFAULT_BACKGROUND_CONFIG,
};

export const INITIAL_ACCOUNTS: Account[] = [
  // 1-xxxx ASSETS
  { code: '1-1100', name: 'Main Business Bank Account (USD/LKR)', type: 'Asset', subType: 'Bank', balance: 0.00, taxDefault: 'NONE', description: 'Primary tour operations operating account' },
  { code: '1-1110', name: 'Foreign Currency Holding Account (EUR/GBP/AUD)', type: 'Asset', subType: 'Bank', balance: 0.00, taxDefault: 'NONE', description: 'Tourist multi-currency payments settlement' },
  { code: '1-1120', name: 'Petty Cash & Tour Cash Floats', type: 'Asset', subType: 'Cash', balance: 0.00, taxDefault: 'NONE', description: 'Physical cash for driver/guide daily on-tour expenses' },
  { code: '1-1200', name: 'Accounts Receivable (Tourists & Travel Agents)', type: 'Asset', subType: 'Current Asset', balance: 0.00, taxDefault: 'NONE', description: 'Pending tour package balances and agent commission dues' },
  { code: '1-1300', name: 'Hotel & Resort Advance Deposits', type: 'Asset', subType: 'Current Asset', balance: 0.00, taxDefault: 'NONE', description: 'Advance payments made to luxury hotels and villas' },
  { code: '1-2100', name: 'Tour Fleet & Tourist Vehicles (Vans, SUVs, Coaches)', type: 'Asset', subType: 'Fixed Asset', balance: 0.00, taxDefault: 'CAP', description: 'Passenger transport vehicles owned by Hansana Tours' },
  { code: '1-2110', name: 'Less Accumulated Depreciation - Fleet Vehicles', type: 'Asset', subType: 'Fixed Asset', balance: 0.00, taxDefault: 'NONE', description: 'Fleet depreciation pool' },
  { code: '1-2200', name: 'Travel Desk & Office Equipment', type: 'Asset', subType: 'Fixed Asset', balance: 0.00, taxDefault: 'CAP', description: 'Computers, ticketing machines and office assets' },

  // 2-xxxx LIABILITIES
  { code: '2-1200', name: 'Accounts Payable (Hotels, Transport & Excursions)', type: 'Liability', subType: 'Current Liability', balance: 0.00, taxDefault: 'NONE', description: 'Unsettled bills to resorts, safari jeeps and suppliers' },
  { code: '2-1250', name: 'Tourist Advance Deposits (Unearned Tour Revenue)', type: 'Liability', subType: 'Current Liability', balance: 0.00, taxDefault: 'NONE', description: 'Advance deposits collected for future upcoming tours' },
  { code: '2-1300', name: 'Tourism Tax / VAT Collected', type: 'Liability', subType: 'Tax Clearing', balance: 0.00, taxDefault: 'NONE', description: 'Tax collected on invoices to travelers' },
  { code: '2-1310', name: 'Tourism Tax / VAT Paid (Input Tax Credit)', type: 'Liability', subType: 'Tax Clearing', balance: 0.00, taxDefault: 'NONE', description: 'Tax paid on fuel, hotels and commercial expenses' },
  { code: '2-1400', name: 'Payroll & Chauffeur Withholding Payable', type: 'Liability', subType: 'Payroll', balance: 0.00, taxDefault: 'NONE', description: 'Staff, driver and guide tax payable' },
  { code: '2-1500', name: 'Corporate Fuel & Fleet Credit Card', type: 'Liability', subType: 'Credit Card', balance: 0.00, taxDefault: 'NONE', description: 'Company card for emergency tour fuel and ticketing' },

  // 3-xxxx EQUITY
  { code: '3-1000', name: "Owner's Contributed Capital", type: 'Equity', subType: 'Capital', balance: 0.00, taxDefault: 'NONE', description: 'Initial founder equity capital' },
  { code: '3-2000', name: 'Retained Earnings', type: 'Equity', subType: 'Retained Earnings', balance: 0.00, taxDefault: 'NONE', description: 'Historical accumulated net earnings' },
  { code: '3-3000', name: "Owner's Drawings", type: 'Equity', subType: 'Drawings', balance: 0.00, taxDefault: 'NONE', description: 'Capital distributions to owners' },

  // 4-xxxx REVENUE / INCOME (TOURISM & TRAVEL)
  { code: '4-1000', name: 'Custom & Packaged Tour Sales Revenue', type: 'Income', subType: 'Operating Revenue', balance: 0.00, taxDefault: 'GST', description: 'Multi-day tour packages, cultural & scenic itineraries' },
  { code: '4-2000', name: 'Hotel, Resort & Villa Bookings Commission', type: 'Income', subType: 'Services Revenue', balance: 0.00, taxDefault: 'GST', description: 'Partner commission on hotel stays & resort reservations' },
  { code: '4-3000', name: 'Airport VIP Transfers & Chauffeur Fleet Hire', type: 'Income', subType: 'Services Revenue', balance: 0.00, taxDefault: 'GST', description: 'Airport pickups, drop-offs, and dedicated vehicle rentals' },
  { code: '4-4000', name: 'Airline Ticketing & Travel Visa Processing', type: 'Income', subType: 'Services Revenue', balance: 0.00, taxDefault: 'GST', description: 'Domestic/international flights & visa facilitation fees' },
  { code: '4-5000', name: 'Safari, National Parks & Excursion Tickets', type: 'Income', subType: 'Services Revenue', balance: 0.00, taxDefault: 'GST', description: 'Whale watching, Yala safari jeeps and UNESCO heritage passes' },
  { code: '4-8000', name: 'Bank Interest & Forex Exchange Gain', type: 'Income', subType: 'Other Income', balance: 0.00, taxDefault: 'FRE', description: 'Foreign currency exchange margins and bank interest' },

  // 5-xxxx COST OF SALES (DIRECT TOUR COSTS)
  { code: '5-1000', name: 'Direct Hotel & Resort Accommodations Cost', type: 'Cost of Sales', subType: 'Direct Costs', balance: 0.00, taxDefault: 'GST', description: 'Direct room and meal bills paid to partner hotels' },
  { code: '5-2000', name: 'Chauffeur Drivers & Tourist Guides Allowances', type: 'Cost of Sales', subType: 'Direct Labor', balance: 0.00, taxDefault: 'GST', description: 'Daily batta, guide fees and tourist chaperone wages' },
  { code: '5-3000', name: 'Tour Fleet Fuel, Highway Tolls & Parking', type: 'Cost of Sales', subType: 'Direct Costs', balance: 0.00, taxDefault: 'GST', description: 'Diesel/petrol and expressway tolls for tourist journeys' },
  { code: '5-4000', name: 'National Parks, Safari Jeeps & Heritage Entrance Fees', type: 'Cost of Sales', subType: 'Direct Costs', balance: 0.00, taxDefault: 'GST', description: 'Direct ticket purchases for tourist excursions' },
  { code: '5-5000', name: 'Airline & Train Scenic Ticket Procurement', type: 'Cost of Sales', subType: 'Direct Costs', balance: 0.00, taxDefault: 'GST', description: 'Ella Odyssey scenic train & regional flight ticket costs' },

  // 6-xxxx OPERATING EXPENSES
  { code: '6-1100', name: 'Tourism Marketing, Travel Expos & Online Portals', type: 'Expense', subType: 'Operating', balance: 0.00, taxDefault: 'GST', description: 'TripAdvisor, Booking.com ads, international travel fairs' },
  { code: '6-1200', name: 'Tourist Vehicle Maintenance & Fleet Servicing', type: 'Expense', subType: 'General', balance: 0.00, taxDefault: 'GST', description: 'Routine mechanical service, tyre replacement and inspections' },
  { code: '6-1300', name: 'Tour Guide Licenses, SLTDA Badges & Tourism Fees', type: 'Expense', subType: 'General', balance: 0.00, taxDefault: 'GST', description: 'Tourism development authority regulatory and license renewals' },
  { code: '6-1400', name: 'Travel Desk & Commercial Office Rent', type: 'Expense', subType: 'Occupancy', balance: 0.00, taxDefault: 'GST', description: 'Headquarters and tourist briefing office lease' },
  { code: '6-1500', name: 'Utilities & Tour Communications / Mobile', type: 'Expense', subType: 'Utilities', balance: 0.00, taxDefault: 'GST', description: 'Mobile roaming, driver communication and office utilities' },
  { code: '6-1600', name: 'Tourist Passenger Liability & Fleet Insurance', type: 'Expense', subType: 'Insurance', balance: 0.00, taxDefault: 'GST', description: 'Comprehensive passenger insurance and commercial vehicle cover' },
  { code: '6-1700', name: 'Bank SWIFT, Merchant & Credit Card Processing Fees', type: 'Expense', subType: 'Financial', balance: 0.00, taxDefault: 'FRE', description: 'International wire transfer charges and payment gateway fees' },
  { code: '6-1800', name: 'Traveler Welcome Packs, Bottled Water & First Aid', type: 'Expense', subType: 'General', balance: 0.00, taxDefault: 'GST', description: 'Tourist hospitality kits and vehicle amenities' },
];

export const INITIAL_TOUR_PACKAGES: TourPackage[] = [];

export const INITIAL_TOUR_VEHICLES: TourVehicle[] = [];

export const INITIAL_TOUR_GUIDES: TourGuide[] = [];

export const INITIAL_TOUR_BOOKINGS: TourBooking[] = [];

export const INITIAL_CONTACTS: Contact[] = [];

export const INITIAL_INVOICES: Invoice[] = [];

export const INITIAL_EXPENSES: Expense[] = [];

export const INITIAL_BANK_TRANSACTIONS: BankTransaction[] = [];

export const INITIAL_JOURNAL_ENTRIES: JournalEntry[] = [];

export const INITIAL_PAYMENT_GATEWAYS: PaymentGatewayConfig[] = [
  {
    gatewayId: 'stripe',
    name: 'Stripe Payments (Credit Card / Apple Pay)',
    isEnabled: false,
    apiKey: '',
    webhookSecret: '',
    feePercentage: 2.9,
    fixedFee: 0.30,
    accountCode: '1-1100',
  },
  {
    gatewayId: 'paypal',
    name: 'PayPal International Tourist Checkout',
    isEnabled: false,
    apiKey: '',
    webhookSecret: '',
    feePercentage: 3.4,
    fixedFee: 0.45,
    accountCode: '1-1100',
  },
  {
    gatewayId: 'square',
    name: 'Square POS & Airport Terminal',
    isEnabled: false,
    apiKey: '',
    webhookSecret: '',
    feePercentage: 2.6,
    fixedFee: 0.10,
    accountCode: '1-1100',
  },
  {
    gatewayId: 'bank_transfer',
    name: 'Direct International SWIFT / Local Bank Wire',
    isEnabled: true,
    apiKey: '',
    webhookSecret: 'manual_verification',
    feePercentage: 0.0,
    fixedFee: 0.0,
    accountCode: '1-1100',
  },
];

export const INITIAL_GATEWAY_TRANSACTIONS: GatewayTransactionEvent[] = [];

export const INITIAL_CATEGORY_BUDGETS: Record<ExpenseCategory, number> = {
  'Hotel & Accommodation': 0,
  'Driver & Guide Fees': 0,
  'Vehicle Fuel & Fleet Maintenance': 0,
  'Attractions & Entrance Tickets': 0,
  'Flight & Train Tickets': 0,
  'Tour Meals & Catering': 0,
  'Tourism Marketing & Travel Expos': 0,
  'Office Supplies': 0,
  'Software & Subscriptions': 0,
  'Travel & Meals': 0,
  'Advertising & Marketing': 0,
  'Utilities & Phone': 0,
  'Professional Services': 0,
  'Hardware & Equipment': 0,
  'Rent & Lease': 0,
  'Contractors': 0,
  'Bank Fees': 0,
  'Motor Vehicle': 0,
  'Insurance': 0,
  'Other Expenses': 0,
};

export const INITIAL_BUDGET_ALERT_SETTINGS: BudgetAlertSettings = {
  enabled: false,
  emailAddress: '',
  alertAt80: true,
  alertAt95: true,
  notifyInApp: true,
};

export const INITIAL_BUDGET_ALERT_LOGS: BudgetAlertLog[] = [];

export const INITIAL_INVENTORY_ITEMS: InventoryItem[] = [
  {
    id: 'inv-item-01',
    sku: 'HTT-SKU-SAF-01',
    name: 'VIP Tourist Welcome Kits & Steel Water Flasks',
    category: 'Tour Kits & Merchandise',
    description: 'Branded stainless steel insulated hydration flasks and organic travel amenity kits',
    unit: 'kits',
    currentStock: 12,
    minThreshold: 20, // Low stock alert triggered!
    unitCost: 16.50,
    unitPrice: 32.00,
    location: 'Central Logistics Hub (Colombo)',
    cogsAccountCode: '5-1100',
    assetAccountCode: '1-1250',
    createdAt: '2026-03-01T08:00:00Z',
    updatedAt: '2026-03-15T10:30:00Z',
  },
  {
    id: 'inv-item-02',
    sku: 'HTT-SKU-FLT-02',
    name: 'Michelin 215/65R16 Fleet Van Radial Tires',
    category: 'Fleet Spares & Tires',
    description: 'Heavy duty all-terrain radial tires for passenger luxury vans',
    unit: 'pcs',
    currentStock: 8,
    minThreshold: 6,
    unitCost: 115.00,
    unitPrice: 175.00,
    location: 'Kandy Fleet Garage',
    cogsAccountCode: '5-3000',
    assetAccountCode: '1-1250',
    createdAt: '2026-02-15T09:00:00Z',
    updatedAt: '2026-03-10T14:15:00Z',
  },
  {
    id: 'inv-item-03',
    sku: 'HTT-SKU-MED-03',
    name: 'Wilderness High-Altitude Emergency Trauma Pack',
    category: 'Emergency & Medical Supplies',
    description: 'Certified first-aid trauma packs with defibrillator accessories and sterile dressings',
    unit: 'packs',
    currentStock: 3,
    minThreshold: 5, // Low stock alert triggered!
    unitCost: 55.00,
    unitPrice: 90.00,
    location: 'Ella High-Altitude Depot',
    cogsAccountCode: '5-1100',
    assetAccountCode: '1-1250',
    createdAt: '2026-01-20T11:00:00Z',
    updatedAt: '2026-03-18T16:00:00Z',
  },
  {
    id: 'inv-item-04',
    sku: 'HTT-SKU-CMP-04',
    name: 'Yala National Park Safari 4-Person Expedition Tent',
    category: 'Camping & Safari Gear',
    description: 'Weatherproof canvas expedition tents with mosquito netting and ground sheets',
    unit: 'sets',
    currentStock: 16,
    minThreshold: 8,
    unitCost: 145.00,
    unitPrice: 240.00,
    location: 'Yala Safari Staging Depot',
    cogsAccountCode: '5-4000',
    assetAccountCode: '1-1250',
    createdAt: '2026-02-01T10:00:00Z',
    updatedAt: '2026-03-12T09:45:00Z',
  },
  {
    id: 'inv-item-05',
    sku: 'HTT-SKU-TEL-05',
    name: 'Tourist 5G Unlimited High-Speed eSIM Cards',
    category: 'Telecom & SIM Cards',
    description: '30-day unlimited data tourist telecommunication cards with airport activation',
    unit: 'pcs',
    currentStock: 42,
    minThreshold: 25,
    unitCost: 11.00,
    unitPrice: 25.00,
    location: 'Airport Reception Counter',
    cogsAccountCode: '5-1100',
    assetAccountCode: '1-1250',
    createdAt: '2026-03-05T07:30:00Z',
    updatedAt: '2026-03-20T12:00:00Z',
  },
  {
    id: 'inv-item-06',
    sku: 'HTT-SKU-BEV-06',
    name: 'Ceylon King Coconut & Sparkling Mineral Water Cases',
    category: 'Beverages & In-transit Snacks',
    description: 'Chilled natural King Coconut bottles and premium mineral water for passenger coaches',
    unit: 'boxes',
    currentStock: 18,
    minThreshold: 20, // Low stock alert triggered!
    unitCost: 8.50,
    unitPrice: 18.00,
    location: 'Central Logistics Hub (Colombo)',
    cogsAccountCode: '5-1100',
    assetAccountCode: '1-1250',
    createdAt: '2026-03-10T08:15:00Z',
    updatedAt: '2026-03-21T11:20:00Z',
  }
];

export const INITIAL_INVENTORY_MOVEMENTS: InventoryMovement[] = [
  {
    id: 'mov-1001',
    itemId: 'inv-item-01',
    itemSku: 'HTT-SKU-SAF-01',
    itemName: 'VIP Tourist Welcome Kits & Steel Water Flasks',
    type: 'inflow',
    quantity: 30,
    unitCost: 16.50,
    totalCost: 495.00,
    previousStock: 0,
    newStock: 30,
    referenceNumber: 'PO-2026-891',
    notes: 'Initial seasonal bulk replenishment from certified eco supplier',
    recordedBy: 'Logistics Supervisor',
    timestamp: '2026-03-01T08:30:00Z'
  },
  {
    id: 'mov-1002',
    itemId: 'inv-item-01',
    itemSku: 'HTT-SKU-SAF-01',
    itemName: 'VIP Tourist Welcome Kits & Steel Water Flasks',
    type: 'cogs_tour_expense',
    quantity: 18,
    unitCost: 16.50,
    totalCost: 297.00,
    previousStock: 30,
    newStock: 12,
    referenceNumber: 'HTT-BKG-2026-001',
    notes: 'Issued to Luxury Cultural & Wildlife Explorer 8-Day Tour (18 Pax)',
    relatedTourBookingId: 'tb-01',
    recordedBy: 'Tour Dispatcher',
    timestamp: '2026-03-15T10:30:00Z'
  },
  {
    id: 'mov-1003',
    itemId: 'inv-item-02',
    itemSku: 'HTT-SKU-FLT-02',
    itemName: 'Michelin 215/65R16 Fleet Van Radial Tires',
    type: 'inflow',
    quantity: 10,
    unitCost: 115.00,
    totalCost: 1150.00,
    previousStock: 0,
    newStock: 10,
    referenceNumber: 'PO-2026-894',
    notes: 'Quarterly tire shipment for passenger coach and van fleet',
    recordedBy: 'Fleet Engineer',
    timestamp: '2026-02-15T09:30:00Z'
  },
  {
    id: 'mov-1004',
    itemId: 'inv-item-02',
    itemSku: 'HTT-SKU-FLT-02',
    itemName: 'Michelin 215/65R16 Fleet Van Radial Tires',
    type: 'outflow',
    quantity: 2,
    unitCost: 115.00,
    totalCost: 230.00,
    previousStock: 10,
    newStock: 8,
    referenceNumber: 'WO-FLEET-302',
    notes: 'Mounted on Luxury Van HTT-VAN-001 prior to Nuwara Eliya mountain tour',
    recordedBy: 'Fleet Engineer',
    timestamp: '2026-03-10T14:15:00Z'
  },
  {
    id: 'mov-1005',
    itemId: 'inv-item-06',
    itemSku: 'HTT-SKU-BEV-06',
    itemName: 'Ceylon King Coconut & Sparkling Mineral Water Cases',
    type: 'inflow',
    quantity: 35,
    unitCost: 8.50,
    totalCost: 297.50,
    previousStock: 0,
    newStock: 35,
    referenceNumber: 'PO-2026-905',
    notes: 'Weekly refreshment stock for airport transfer fleet',
    recordedBy: 'Hospitality Officer',
    timestamp: '2026-03-10T08:30:00Z'
  },
  {
    id: 'mov-1006',
    itemId: 'inv-item-06',
    itemSku: 'HTT-SKU-BEV-06',
    itemName: 'Ceylon King Coconut & Sparkling Mineral Water Cases',
    type: 'cogs_tour_expense',
    quantity: 17,
    unitCost: 8.50,
    totalCost: 144.50,
    previousStock: 35,
    newStock: 18,
    referenceNumber: 'HTT-BKG-2026-002',
    notes: 'Provisioned for Sigiriya & Ella Scenic Odyssey Tour Coaches',
    recordedBy: 'Hospitality Officer',
    timestamp: '2026-03-21T11:20:00Z'
  }
];

export const INITIAL_JARVIS_SCHEDULE: JarvisScheduleItem[] = [
  {
    id: 'sch-1',
    time: '08:00 AM',
    title: 'Daily Fleet & Chauffeur Briefing',
    category: 'tour',
    completed: true,
    location: 'Central Depot & Operations Deck',
    notes: 'Ensure all 8 departure coaches have passed mechanical telemetry checks'
  },
  {
    id: 'sch-2',
    time: '10:30 AM',
    title: 'Executive Financial Review & Tax Clearing Audit',
    category: 'executive',
    completed: true,
    location: 'Executive Boardroom',
    notes: 'Analyze quarterly BAS GST/VAT estimates and offline ledger sync'
  },
  {
    id: 'sch-3',
    time: '02:00 PM',
    title: 'VIP Travel Partner Strategy Meeting',
    category: 'meeting',
    completed: false,
    location: 'Virtual Holographic Suite',
    notes: 'Review European luxury itinerary contract renewals for Q3/Q4'
  },
  {
    id: 'sch-4',
    time: '04:30 PM',
    title: 'Inventory Stock & COGS Replenishment Sign-off',
    category: 'reminder',
    completed: false,
    location: 'Procurement Division',
    notes: 'Authorize PO-2026 for safari trauma kits and welcome flasks'
  },
  {
    id: 'sch-5',
    time: '07:00 PM',
    title: 'Perimeter Security Lockdown & Smart Facility Eco-Mode',
    category: 'executive',
    completed: false,
    location: 'Facility Perimeter',
    notes: 'Arm security shields, lower HVAC temperature, activate night illumination'
  }
];

export const INITIAL_JARVIS_DEVICES: JarvisSmartDevice[] = [
  {
    id: 'dev-1',
    name: 'Executive Office Ambient Illumination',
    category: 'lighting',
    state: true,
    value: 75,
    room: 'Executive Suite',
    iconName: 'Sun'
  },
  {
    id: 'dev-2',
    name: 'Perimeter Laser Defense & CCTV Grid',
    category: 'security',
    state: true,
    value: 'Armed',
    room: 'Facility Boundary',
    iconName: 'ShieldCheck'
  },
  {
    id: 'dev-3',
    name: 'HVAC Climate Control System',
    category: 'climate',
    state: true,
    value: 21,
    room: 'Main Command Center',
    iconName: 'Thermometer'
  },
  {
    id: 'dev-4',
    name: 'Fleet Garage Main Hydraulic Bay Doors',
    category: 'garage',
    state: false,
    value: 'Secured',
    room: 'Transport Depot',
    iconName: 'Car'
  },
  {
    id: 'dev-5',
    name: 'Arc Reactor Clean Power Microgrid',
    category: 'power',
    state: true,
    value: '100% Efficiency',
    room: 'Power Core',
    iconName: 'Zap'
  },
  {
    id: 'dev-6',
    name: 'Acoustic Soundproofing & Ambient Audio',
    category: 'media',
    state: true,
    value: 45,
    room: 'Executive Lounge',
    iconName: 'Volume2'
  }
];
