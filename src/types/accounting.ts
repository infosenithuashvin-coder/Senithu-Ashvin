export type TaxCode = 'GST' | 'FRE' | 'INP' | 'CAP' | 'VAT' | 'SALES_TAX' | 'NONE';

export interface TaxRateInfo {
  code: TaxCode;
  name: string;
  rate: number; // e.g. 0.10 for 10%
  description: string;
}

export interface CurrencyDefinition {
  code: string;
  name: string;
  symbol: string;
  flag: string;
}

export type InvoiceStatus = 'draft' | 'sent' | 'viewed' | 'partial' | 'paid' | 'overdue' | 'void';

export interface InvoiceLineItem {
  id: string;
  description: string;
  accountCode: string; // e.g. '4-1000'
  quantity: number;
  unitPrice: number;
  discountPercent?: number;
  taxCode: TaxCode;
  amount: number; // calculated: (quantity * unitPrice) * (1 - discount/100)
}

export interface PaymentRecord {
  id: string;
  date: string;
  amount: number;
  currency?: string;
  exchangeRate?: number;
  baseCurrencyAmount?: number;
  paymentMethod: string;
  reference?: string;
  bankAccountCode: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string; // e.g. 'INV-1004'
  clientId: string;
  clientName: string;
  clientEmail: string;
  clientAddress?: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  notes?: string;
  paymentTerms?: string;
  currency: string; // Transaction currency code (e.g. 'EUR', 'GBP', 'USD')
  exchangeRate: number; // Rate to convert 1 unit of transaction currency to company base currency
  baseCurrencyTotal: number; // Total amount in base reporting currency (total * exchangeRate)
  baseCurrencySubtotal?: number;
  baseCurrencyTaxAmount?: number;
  createdAt: string;
  payments: PaymentRecord[];
  tourBookingId?: string;
  bookingReference?: string;
  tourPackageName?: string;
  passengerCount?: number;
  travelDates?: string;
}

export type ExpenseCategory = 
  | 'Hotel & Accommodation'
  | 'Driver & Guide Fees'
  | 'Vehicle Fuel & Fleet Maintenance'
  | 'Attractions & Entrance Tickets'
  | 'Flight & Train Tickets'
  | 'Tour Meals & Catering'
  | 'Tourism Marketing & Travel Expos'
  | 'Office Supplies'
  | 'Software & Subscriptions'
  | 'Travel & Meals'
  | 'Advertising & Marketing'
  | 'Utilities & Phone'
  | 'Professional Services'
  | 'Hardware & Equipment'
  | 'Rent & Lease'
  | 'Contractors'
  | 'Bank Fees'
  | 'Motor Vehicle'
  | 'Insurance'
  | 'Other Expenses';

export interface Expense {
  id: string;
  vendor: string;
  date: string;
  referenceNumber?: string;
  category: ExpenseCategory;
  accountCode: string; // e.g. '6-1200'
  subtotal: number;
  taxCode: TaxCode;
  taxAmount: number;
  totalAmount: number;
  currency: string; // Transaction currency (e.g. 'EUR', 'USD')
  exchangeRate: number; // Multiplier to convert to base reporting currency
  baseCurrencyTotal: number; // Total amount in company base reporting currency
  baseCurrencySubtotal?: number;
  baseCurrencyTaxAmount?: number;
  paymentMethod: string;
  paidFromAccount: string; // e.g. '1-1100'
  notes?: string;
  isTaxDeductible: boolean;
  receiptUrl?: string;
  receiptFileName?: string;
  aiExtracted?: boolean;
  aiConfidence?: number;
  status: 'paid' | 'pending';
  createdAt: string;
}

export interface BankTransaction {
  id: string;
  date: string;
  description: string;
  amount: number; // in bank account base currency
  currency?: string;
  exchangeRate?: number;
  foreignAmount?: number;
  bankAccount: string; // e.g. 'Main Business Cheque (1-1100)'
  status: 'unreconciled' | 'reconciled' | 'suggested';
  matchedType?: 'invoice' | 'expense' | 'transfer' | 'rule';
  matchedId?: string;
  matchedName?: string;
  suggestedAccount?: string;
  reconciliationNotes?: string;
  confidence?: number;
}

export type AccountType = 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Cost of Sales' | 'Expense';

export interface Account {
  code: string; // e.g. '1-1100'
  name: string;
  type: AccountType;
  subType?: string;
  balance: number;
  taxDefault: TaxCode;
  description?: string;
  isHeader?: boolean;
}

export interface JournalEntryLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
  description?: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  entryNumber: string;
  memo: string;
  lines: JournalEntryLine[];
  totalDebit: number;
  totalCredit: number;
  createdAt: string;
}

export interface Contact {
  id: string;
  name: string;
  type: 'Customer' | 'Supplier' | 'Both';
  email: string;
  phone?: string;
  company?: string;
  address?: string;
  taxNumber?: string; // ABN / Tax ID
  preferredCurrency?: string;
  outstandingBalance: number;
  paymentTermsDays: number;
  passportNumber?: string;
  nationality?: string;
  contactCategory?: 'Tourist / Guest' | 'Travel Agent / Operator' | 'Hotel / Resort Partner' | 'Fleet / Transport Provider' | 'Guide / Excursion Supplier' | 'General Supplier';
  createdAt: string;
}

export type BackgroundOverlayMode = 'auto' | 'dark' | 'light' | 'cyan' | 'none';
export type BackgroundFitMode = 'cover' | 'contain' | 'tile';

export interface SystemBackgroundConfig {
  imageUrl: string | null;
  opacity: number; // 0.05 to 1.0
  blur: number; // 0 to 30px
  fit: BackgroundFitMode;
  overlay: BackgroundOverlayMode;
  includeLoginPortal: boolean;
}

export interface CompanySettings {
  name: string;
  taxNumber: string; // e.g. ABN 84 123 456 789
  email: string;
  phone: string;
  address: string;
  currency: string; // Base reporting currency: USD, AUD, EUR, GBP, CAD, JPY, SGD, NZD
  currencySymbol: string;
  taxName: string; // GST, VAT, Sales Tax
  standardTaxRate: number; // 0.10
  fiscalYearEnd: string; // 'June 30' or 'December 31'
  exchangeRates: Record<string, number>; // Foreign currency code -> rate to convert 1 unit of foreign currency to base currency
  logoUrl?: string;
  systemBackground?: SystemBackgroundConfig;
}

export interface FinancialHealthInsights {
  healthRating: 'Critical' | 'Moderate' | 'Good' | 'Strong' | 'Exceptional';
  healthScore: number;
  summary: string;
  highlights: Array<{
    type: 'positive' | 'warning' | 'info';
    title: string;
    message: string;
  }>;
  actionableSteps: string[];
  projectedCashTrend: string;
  generatedAt?: string;
}

export interface PaymentGatewayConfig {
  gatewayId: 'stripe' | 'paypal' | 'square' | 'bank_transfer';
  name: string;
  isEnabled: boolean;
  apiKey: string;
  webhookSecret: string;
  feePercentage: number; // e.g. 2.9%
  fixedFee: number; // e.g. $0.30
  accountCode: string; // e.g. '1-1100' Main bank account
}

export interface GatewayTransactionEvent {
  id: string;
  gatewayId: 'stripe' | 'paypal' | 'square' | 'bank_transfer';
  eventType: 'payment_intent.succeeded' | 'charge.refunded' | 'payout.paid' | 'dispute.created';
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  grossAmount: number;
  feeAmount: number;
  netAmount: number;
  currency: string;
  status: 'succeeded' | 'pending' | 'failed' | 'refunded';
  timestamp: string;
  referenceCode: string;
}

export interface BudgetAlertSettings {
  enabled: boolean;
  emailAddress: string;
  alertAt80: boolean;
  alertAt95: boolean;
  notifyInApp: boolean;
}

export interface BudgetAlertLog {
  id: string;
  timestamp: string;
  category: ExpenseCategory;
  threshold: 80 | 95;
  spent: number;
  budget: number;
  percentage: number;
  sentEmail: boolean;
  status: 'active' | 'acknowledged';
}

export type BookingStatus = 'inquiry' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled';

export interface TourBooking {
  id: string;
  bookingNumber: string; // e.g. HTT-BKG-2026-001
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  nationality: string;
  passportNumber?: string;
  tourPackageName: string;
  startDate: string;
  endDate: string;
  numberOfAdults: number;
  numberOfChildren: number;
  totalPax: number;
  assignedDriver?: string;
  assignedVehicle?: string;
  assignedGuide?: string;
  hotelItinerary?: string;
  specialRequests?: string;
  totalAmount: number;
  depositPaid: number;
  currency: string;
  status: BookingStatus;
  invoiceId?: string;
  createdAt: string;
}

export interface TourPackage {
  id: string;
  code: string;
  title: string;
  duration: string; // e.g. '7 Days / 6 Nights'
  description: string;
  highlights: string[];
  recommendedVehicle: string;
  basePriceUSD: number;
  basePriceLKR: number;
  itinerarySummary: string;
  includedServices: string[];
}

export interface TourVehicle {
  id: string;
  model: string;
  plateNumber: string;
  category: 'Luxury Van' | '4x4 SUV' | 'Mini Coach / Bus' | 'Luxury Sedan';
  capacityPax: number;
  assignedDriverName: string;
  status: 'Available' | 'On Tour' | 'Maintenance';
}

export interface TourGuide {
  id: string;
  name: string;
  contact: string;
  languages: string[];
  licenseNumber: string;
  status: 'Available' | 'On Tour' | 'Resting';
}

// ----------------------------------------------------
// INVENTORY & ASSET MANAGEMENT FOR TOUR OPERATIONS
// ----------------------------------------------------

export type InventoryCategory = 
  | 'Tour Kits & Merchandise'
  | 'Fleet Spares & Tires'
  | 'Emergency & Medical Supplies'
  | 'Camping & Safari Gear'
  | 'Promotional Items'
  | 'Beverages & In-transit Snacks'
  | 'Telecom & SIM Cards'
  | 'Fixed Assets & Electronics';

export type MovementType = 'inflow' | 'outflow' | 'adjustment' | 'cogs_tour_expense';

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: InventoryCategory;
  description?: string;
  unit: string; // 'pcs', 'sets', 'kits', 'boxes', 'bottles', 'liters'
  currentStock: number;
  minThreshold: number; // Low stock alert threshold
  unitCost: number; // Cost to acquire / purchase (for COGS)
  unitPrice: number; // Sale price or billable cost to tour package
  location: string; // e.g., 'Central Depot Colombo', 'Kandy Fleet Base', 'Yala Safari Hub'
  assignedTourPackageId?: string; // Optional linkage to TourPackage
  cogsAccountCode?: string; // e.g. '5-1100' Tour Cost of Goods Sold
  assetAccountCode?: string; // e.g. '1-1250' Inventory Asset
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  itemId: string;
  itemSku: string;
  itemName: string;
  type: MovementType;
  quantity: number; // positive number
  unitCost: number;
  totalCost: number; // quantity * unitCost (COGS impact)
  previousStock: number;
  newStock: number;
  referenceNumber: string; // e.g. 'PO-904', 'HTT-BKG-2026-001', 'ADJ-102'
  notes?: string;
  relatedTourBookingId?: string; // If consumed during a tour package
  relatedInvoiceId?: string;
  recordedBy: string; // e.g. 'Fleet Supervisor', 'Tour Dispatcher', 'Audit Bot'
  timestamp: string; // ISO String
}

// ----------------------------------------------------
// EXTERNAL APP MIGRATION & DATA IMPORT
// ----------------------------------------------------

export type ExternalAppProvider = 
  | 'quickbooks'
  | 'xero'
  | 'zoho'
  | 'wave'
  | 'myob'
  | 'generic_csv'
  | 'generic_json';

export interface ExternalImportReport {
  provider: ExternalAppProvider;
  timestamp: string;
  invoicesImported: number;
  expensesImported: number;
  accountsImported: number;
  contactsImported: number;
  inventoryImported: number;
  errors: string[];
}

// ----------------------------------------------------
// J.A.R.V.I.S. VOICE ASSISTANT & SMART AUTOMATION
// ----------------------------------------------------

export interface JarvisScheduleItem {
  id: string;
  time: string; // e.g. '08:30 AM'
  title: string;
  category: 'executive' | 'tour' | 'meeting' | 'reminder';
  completed: boolean;
  location?: string;
  notes?: string;
}

export interface JarvisSmartDevice {
  id: string;
  name: string;
  category: 'lighting' | 'climate' | 'security' | 'garage' | 'power' | 'media';
  state: boolean;
  value?: number | string; // e.g. 22 (°C) or 80 (%)
  room: string;
  iconName?: string;
}

export interface JarvisVoiceMessage {
  id: string;
  sender: 'user' | 'jarvis';
  text: string;
  timestamp: string;
  commandType?: string;
}

// ----------------------------------------------------
// BANK STATEMENTS & FINANCIAL DOSSIERS
// ----------------------------------------------------

export interface BankStatementLine {
  id: string;
  date: string;
  description: string;
  reference?: string;
  debitAmount?: number; // withdrawal / money out
  creditAmount?: number; // deposit / money in
  runningBalance?: number;
}

export interface BankStatement {
  id: string;
  statementNumber: string; // e.g. "STMT-2026-10"
  bankName: string; // e.g. "Commercial Bank of Ceylon"
  accountName: string; // e.g. "Main Business Operating Account"
  accountCode: string; // e.g. "1-1100"
  accountNumber: string; // e.g. "80029318492"
  branchName?: string;
  swiftCode?: string;
  currency: string;
  startDate: string;
  endDate: string;
  openingBalance: number;
  closingBalance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  lines: BankStatementLine[];
  createdAt: string;
  notes?: string;
}





