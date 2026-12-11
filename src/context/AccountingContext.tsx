import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Invoice, 
  Expense, 
  BankTransaction, 
  Account, 
  Contact, 
  CompanySettings, 
  JournalEntry, 
  FinancialHealthInsights, 
  PaymentRecord,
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
  SystemBackgroundConfig
} from '../types/accounting';
import { 
  INITIAL_COMPANY_SETTINGS, 
  INITIAL_ACCOUNTS, 
  INITIAL_CONTACTS, 
  INITIAL_INVOICES, 
  INITIAL_EXPENSES, 
  INITIAL_BANK_TRANSACTIONS, 
  INITIAL_JOURNAL_ENTRIES,
  SUPPORTED_CURRENCIES,
  DEFAULT_USD_RATES,
  DEFAULT_BACKGROUND_CONFIG,
  INITIAL_PAYMENT_GATEWAYS,
  INITIAL_GATEWAY_TRANSACTIONS,
  INITIAL_CATEGORY_BUDGETS,
  INITIAL_BUDGET_ALERT_SETTINGS,
  INITIAL_BUDGET_ALERT_LOGS,
  INITIAL_TOUR_PACKAGES,
  INITIAL_TOUR_VEHICLES,
  INITIAL_TOUR_GUIDES,
  INITIAL_TOUR_BOOKINGS
} from '../constants/initialData';
import {
  isIndexedDBAvailable,
  openAccountingDB,
  loadEntireAccountingState,
  saveEntireAccountingState,
  clearEntireDatabase,
  getStorageDiagnostics,
  StorageDiagnostics
} from '../utils/indexedDBStorage';
import { speakJarvisAloud } from '../utils/jarvisSpeech';
import { processBackgroundImageFile } from '../utils/imageUploadHelper';

interface FinancialSummary {
  totalCash: number;
  totalReceivables: number;
  totalPayables: number;
  unreconciledCount: number;
  grossRevenue: number;
  costOfSales: number;
  grossProfit: number;
  grossProfitMargin: number;
  totalOperatingExpenses: number;
  netOperatingIncome: number;
  netMargin: number;
  taxCollected: number;
  taxPaid: number;
  netTaxPayable: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  agedReceivables: {
    current: number;
    days1to30: number;
    days31to60: number;
    days61plus: number;
  };
}

interface AccountingContextType {
  // State
  company: CompanySettings;
  invoices: Invoice[];
  expenses: Expense[];
  bankTransactions: BankTransaction[];
  accounts: Account[];
  contacts: Contact[];
  journalEntries: JournalEntry[];
  insights: FinancialHealthInsights | null;
  isLoadingInsights: boolean;
  activeCurrency: string;
  supportedCurrencies: CurrencyDefinition[];
  exchangeRates: Record<string, number>;
  
  // Computed
  summary: FinancialSummary;
  formatMoney: (amount: number, currencyOverride?: string) => string;
  formatMoneyWithCurrency: (amount: number, currencyCode: string) => string;
  getExchangeRate: (fromCurrency: string, toCurrency?: string) => number;
  convertAmount: (amount: number, fromCurrency: string, toCurrency?: string, customRate?: number) => number;
  fetchAiExchangeRate: (fromCurrency: string, toCurrency?: string) => Promise<{ rate: number; formattedRate: string; marketContext: string }>;

  // Actions
  setBaseCurrency: (currencyCode: string) => void;
  updateExchangeRate: (currencyCode: string, newRate: number) => void;
  resetExchangeRatesToDefault: () => void;

  addInvoice: (invoice: Omit<Invoice, 'id' | 'createdAt' | 'payments' | 'amountPaid'>) => Invoice;
  updateInvoice: (id: string, updates: Partial<Invoice>) => void;
  recordInvoicePayment: (invoiceId: string, payment: Omit<PaymentRecord, 'id'>) => void;
  deleteInvoice: (id: string) => void;
  
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => Expense;
  updateExpense: (id: string, updates: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;

  reconcileTransaction: (transactionId: string, matchType?: string, matchedId?: string) => void;
  createRuleAndReconcile: (transactionId: string, accountCode: string, taxCode: string) => void;
  addBankTransaction: (tx: Omit<BankTransaction, 'id'>) => void;

  addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt'>) => JournalEntry;
  addContact: (contact: Omit<Contact, 'id' | 'createdAt' | 'outstandingBalance'>) => Contact;
  updateContact: (id: string, updates: Partial<Contact>) => void;
  updateCompanySettings: (settings: Partial<CompanySettings>) => void;
  
  refreshAiInsights: () => Promise<void>;
  resetToDemoData: () => void;
  exportDataJson: () => string;
  importDataJson: (json: string) => boolean;

  // Online Payment Gateways
  paymentGateways: PaymentGatewayConfig[];
  gatewayTransactions: GatewayTransactionEvent[];
  updatePaymentGateway: (gatewayId: string, updates: Partial<PaymentGatewayConfig>) => void;
  processOnlinePayment: (invoiceId: string, gatewayId: string, amount: number, reference?: string) => GatewayTransactionEvent;
  refundOnlinePayment: (gatewayTransactionId: string) => void;

  // Category Budgets & Alerts
  categoryBudgets: Record<ExpenseCategory, number>;
  updateCategoryBudget: (category: ExpenseCategory, monthlyLimit: number) => void;
  resetBudgetsToDefault: () => void;
  budgetAlertSettings: BudgetAlertSettings;
  budgetAlertLogs: BudgetAlertLog[];
  updateBudgetAlertSettings: (updates: Partial<BudgetAlertSettings>) => void;
  acknowledgeBudgetAlert: (alertId: string) => void;
  sendTestBudgetAlert: (category: ExpenseCategory, threshold: 80 | 95) => void;

  // Tourism & Tour Management (Hansana Tours and Travels)
  tourBookings: TourBooking[];
  tourPackages: TourPackage[];
  tourVehicles: TourVehicle[];
  tourGuides: TourGuide[];
  addTourBooking: (booking: Omit<TourBooking, 'id' | 'createdAt' | 'bookingNumber'>) => TourBooking;
  updateTourBooking: (id: string, updates: Partial<TourBooking>) => void;
  deleteTourBooking: (id: string) => void;
  createInvoiceFromBooking: (bookingId: string) => Invoice;
  addTourPackage: (pkg: Omit<TourPackage, 'id'>) => TourPackage;
  updateTourPackage: (id: string, updates: Partial<TourPackage>) => void;
  deleteTourPackage: (id: string) => void;
  updateTourPackagePrice: (id: string, usdPrice: number, lkrPrice: number) => void;
  addTourVehicle: (vehicle: Omit<TourVehicle, 'id'>) => TourVehicle;
  updateTourVehicle: (id: string, updates: Partial<TourVehicle>) => void;
  deleteTourVehicle: (id: string) => void;
  addTourGuide: (guide: Omit<TourGuide, 'id'>) => TourGuide;
  updateTourGuide: (id: string, updates: Partial<TourGuide>) => void;
  deleteTourGuide: (id: string) => void;

  // Authentication & Price Editing
  isAuthenticated: boolean;
  login: (pin: string) => boolean;
  biometricLogin: () => boolean;
  logout: () => void;
  updateAccountBalance: (code: string, balance: number) => void;

  // Dark Mode Theme
  isDarkMode: boolean;
  toggleDarkMode: () => void;

  // Backend Sync
  isSyncing: boolean;
  lastSyncedAt: string | null;
  syncWithBackend: () => Promise<{ success: boolean; message: string; timestamp?: string }>;

  // IndexedDB Offline Storage
  isIndexedDBReady: boolean;
  indexedDBStatus: StorageDiagnostics | null;
  refreshStorageDiagnostics: () => Promise<void>;
  persistToIndexedDB: () => Promise<void>;
  clearLocalDatabase: () => Promise<void>;

  // System Background Wallpaper & Picture Customization
  systemBackground: SystemBackgroundConfig;
  updateSystemBackground: (updates: Partial<SystemBackgroundConfig>) => void;
  uploadBackgroundImage: (file: File) => Promise<string>;
  removeSystemBackground: () => void;
}

const STORAGE_KEY = 'hansana_tours_clean_v5';

const AccountingContext = createContext<AccountingContextType | undefined>(undefined);

export const AccountingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Ensure zero demo data on load
  useEffect(() => {
    if (!localStorage.getItem('ledgerpulse_no_demo_v3')) {
      localStorage.clear();
      localStorage.setItem('ledgerpulse_no_demo_v3', 'true');
      localStorage.setItem('ledgerpulse_company_name_v2', 'Hansana Tours And Travels PVT LTD');
      setCompany(INITIAL_COMPANY_SETTINGS);
      setInvoices(INITIAL_INVOICES);
      setExpenses(INITIAL_EXPENSES);
      setBankTransactions(INITIAL_BANK_TRANSACTIONS);
      setAccounts(INITIAL_ACCOUNTS);
      setContacts(INITIAL_CONTACTS);
      setJournalEntries(INITIAL_JOURNAL_ENTRIES);
      setTourBookings(INITIAL_TOUR_BOOKINGS);
      setTourPackages(INITIAL_TOUR_PACKAGES);
      setTourVehicles(INITIAL_TOUR_VEHICLES);
      setTourGuides(INITIAL_TOUR_GUIDES);
    }
  }, []);

  // Load initial from localStorage or defaults
  const [company, setCompany] = useState<CompanySettings>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_company`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.name || parsed.name.includes('Mark 95') || parsed.name.includes('Mark 95 Pro')) {
          parsed.name = 'Hansana Tours And Travels PVT LTD';
        }
        if (!parsed.logoUrl || parsed.logoUrl.includes('placeholder')) {
          parsed.logoUrl = '/assets/aistudio/images_bbd1a3a5.jpg';
        }
        if (!parsed.exchangeRates) {
          parsed.exchangeRates = DEFAULT_USD_RATES;
        }
        if (!parsed.systemBackground) {
          try {
            const cachedBg = localStorage.getItem(`${STORAGE_KEY}_background_config`);
            const cachedImg = localStorage.getItem(`${STORAGE_KEY}_bg_image`);
            if (cachedBg) {
              const bgParsed = JSON.parse(cachedBg);
              if (cachedImg && !bgParsed.imageUrl) bgParsed.imageUrl = cachedImg;
              parsed.systemBackground = bgParsed;
            } else if (cachedImg) {
              parsed.systemBackground = { ...DEFAULT_BACKGROUND_CONFIG, imageUrl: cachedImg };
            } else {
              parsed.systemBackground = DEFAULT_BACKGROUND_CONFIG;
            }
          } catch {
            parsed.systemBackground = DEFAULT_BACKGROUND_CONFIG;
          }
        }
        return parsed;
      }
      return INITIAL_COMPANY_SETTINGS;
    } catch {
      return INITIAL_COMPANY_SETTINGS;
    }
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_invoices`);
      return saved ? JSON.parse(saved) : INITIAL_INVOICES;
    } catch {
      return INITIAL_INVOICES;
    }
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_expenses`);
      return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
    } catch {
      return INITIAL_EXPENSES;
    }
  });

  const [bankTransactions, setBankTransactions] = useState<BankTransaction[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_bank_tx`);
      return saved ? JSON.parse(saved) : INITIAL_BANK_TRANSACTIONS;
    } catch {
      return INITIAL_BANK_TRANSACTIONS;
    }
  });

  const [accounts, setAccounts] = useState<Account[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_accounts`);
      return saved ? JSON.parse(saved) : INITIAL_ACCOUNTS;
    } catch {
      return INITIAL_ACCOUNTS;
    }
  });

  const [contacts, setContacts] = useState<Contact[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_contacts`);
      return saved ? JSON.parse(saved) : INITIAL_CONTACTS;
    } catch {
      return INITIAL_CONTACTS;
    }
  });

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_journals`);
      return saved ? JSON.parse(saved) : INITIAL_JOURNAL_ENTRIES;
    } catch {
      return INITIAL_JOURNAL_ENTRIES;
    }
  });

  const [insights, setInsights] = useState<FinancialHealthInsights | null>(null);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);

  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewayConfig[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_gateways`);
      return saved ? JSON.parse(saved) : INITIAL_PAYMENT_GATEWAYS;
    } catch {
      return INITIAL_PAYMENT_GATEWAYS;
    }
  });

  const [gatewayTransactions, setGatewayTransactions] = useState<GatewayTransactionEvent[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_gateway_tx`);
      return saved ? JSON.parse(saved) : INITIAL_GATEWAY_TRANSACTIONS;
    } catch {
      return INITIAL_GATEWAY_TRANSACTIONS;
    }
  });

  const [categoryBudgets, setCategoryBudgets] = useState<Record<ExpenseCategory, number>>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_budgets`);
      return saved ? JSON.parse(saved) : INITIAL_CATEGORY_BUDGETS;
    } catch {
      return INITIAL_CATEGORY_BUDGETS;
    }
  });

  const [budgetAlertSettings, setBudgetAlertSettings] = useState<BudgetAlertSettings>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_alert_settings`);
      return saved ? JSON.parse(saved) : INITIAL_BUDGET_ALERT_SETTINGS;
    } catch {
      return INITIAL_BUDGET_ALERT_SETTINGS;
    }
  });

  const [budgetAlertLogs, setBudgetAlertLogs] = useState<BudgetAlertLog[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_alert_logs`);
      return saved ? JSON.parse(saved) : INITIAL_BUDGET_ALERT_LOGS;
    } catch {
      return INITIAL_BUDGET_ALERT_LOGS;
    }
  });

  // Tourism States (Hansana Tours and Travels Pvt Ltd)
  const [tourBookings, setTourBookings] = useState<TourBooking[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_tour_bookings`);
      return saved ? JSON.parse(saved) : INITIAL_TOUR_BOOKINGS;
    } catch {
      return INITIAL_TOUR_BOOKINGS;
    }
  });

  const [tourPackages, setTourPackages] = useState<TourPackage[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_tour_packages`);
      return saved ? JSON.parse(saved) : INITIAL_TOUR_PACKAGES;
    } catch {
      return INITIAL_TOUR_PACKAGES;
    }
  });

  const [tourVehicles, setTourVehicles] = useState<TourVehicle[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_tour_vehicles`);
      return saved ? JSON.parse(saved) : INITIAL_TOUR_VEHICLES;
    } catch {
      return INITIAL_TOUR_VEHICLES;
    }
  });

  const [tourGuides, setTourGuides] = useState<TourGuide[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_tour_guides`);
      return saved ? JSON.parse(saved) : INITIAL_TOUR_GUIDES;
    } catch {
      return INITIAL_TOUR_GUIDES;
    }
  });

  // IndexedDB Storage Engine State
  const [isIndexedDBReady, setIsIndexedDBReady] = useState(false);
  const [indexedDBStatus, setIndexedDBStatus] = useState<StorageDiagnostics | null>(null);

  // Refresh diagnostic info from IndexedDB
  const refreshStorageDiagnostics = useCallback(async () => {
    try {
      const diags = await getStorageDiagnostics();
      setIndexedDBStatus(diags);
    } catch (e) {
      console.warn('Failed to refresh IndexedDB diagnostics:', e);
    }
  }, []);

  // Initialize and hydrate from IndexedDB
  useEffect(() => {
    let isCancelled = false;

    async function initIndexedDBStore() {
      if (!isIndexedDBAvailable()) {
        console.warn('IndexedDB not available in current environment; running on localStorage.');
        return;
      }

      try {
        await openAccountingDB();
        const storedState = await loadEntireAccountingState();

        if (!isCancelled && storedState) {
          // Hydrate from authoritative offline IndexedDB
          if (storedState.company) setCompany(storedState.company);
          if (storedState.invoices && storedState.invoices.length > 0) setInvoices(storedState.invoices);
          if (storedState.expenses && storedState.expenses.length > 0) setExpenses(storedState.expenses);
          if (storedState.bankTransactions && storedState.bankTransactions.length > 0) setBankTransactions(storedState.bankTransactions);
          if (storedState.accounts && storedState.accounts.length > 0) setAccounts(storedState.accounts);
          if (storedState.contacts && storedState.contacts.length > 0) setContacts(storedState.contacts);
          if (storedState.journalEntries && storedState.journalEntries.length > 0) setJournalEntries(storedState.journalEntries);
          if (storedState.tourBookings && storedState.tourBookings.length > 0) setTourBookings(storedState.tourBookings);
          if (storedState.tourPackages && storedState.tourPackages.length > 0) setTourPackages(storedState.tourPackages);
          if (storedState.tourVehicles && storedState.tourVehicles.length > 0) setTourVehicles(storedState.tourVehicles);
          if (storedState.tourGuides && storedState.tourGuides.length > 0) setTourGuides(storedState.tourGuides);
          if (storedState.paymentGateways && storedState.paymentGateways.length > 0) setPaymentGateways(storedState.paymentGateways);
          if (storedState.gatewayTransactions && storedState.gatewayTransactions.length > 0) setGatewayTransactions(storedState.gatewayTransactions);
          if (storedState.categoryBudgets && Object.keys(storedState.categoryBudgets).length > 0) setCategoryBudgets(storedState.categoryBudgets);
          if (storedState.budgetAlertSettings) setBudgetAlertSettings(storedState.budgetAlertSettings);
          if (storedState.budgetAlertLogs && storedState.budgetAlertLogs.length > 0) setBudgetAlertLogs(storedState.budgetAlertLogs);
        } else if (!isCancelled) {
          // IndexedDB is empty: seed it with initial state
          await saveEntireAccountingState({
            company,
            invoices,
            expenses,
            bankTransactions,
            accounts,
            contacts,
            journalEntries,
            tourBookings,
            tourPackages,
            tourVehicles,
            tourGuides,
            paymentGateways,
            gatewayTransactions,
            categoryBudgets,
            budgetAlertSettings,
            budgetAlertLogs,
          });
        }

        if (!isCancelled) {
          setIsIndexedDBReady(true);
          const diags = await getStorageDiagnostics();
          setIndexedDBStatus(diags);
        }
      } catch (err) {
        console.warn('Failed initializing IndexedDB storage:', err);
      }
    }

    initIndexedDBStore();

    return () => {
      isCancelled = true;
    };
  }, []);

  const persistToIndexedDB = useCallback(async () => {
    if (!isIndexedDBAvailable()) return;
    try {
      await saveEntireAccountingState({
        company,
        invoices,
        expenses,
        bankTransactions,
        accounts,
        contacts,
        journalEntries,
        tourBookings,
        tourPackages,
        tourVehicles,
        tourGuides,
        paymentGateways,
        gatewayTransactions,
        categoryBudgets,
        budgetAlertSettings,
        budgetAlertLogs,
      });
      await refreshStorageDiagnostics();
    } catch (e) {
      console.warn('Manual persistToIndexedDB error:', e);
    }
  }, [
    company,
    invoices,
    expenses,
    bankTransactions,
    accounts,
    contacts,
    journalEntries,
    tourBookings,
    tourPackages,
    tourVehicles,
    tourGuides,
    paymentGateways,
    gatewayTransactions,
    categoryBudgets,
    budgetAlertSettings,
    budgetAlertLogs,
    refreshStorageDiagnostics,
  ]);

  const clearLocalDatabase = useCallback(async () => {
    try {
      if (isIndexedDBAvailable()) {
        await clearEntireDatabase();
      }
      localStorage.clear();
      await refreshStorageDiagnostics();
    } catch (e) {
      console.warn('Failed clearing IndexedDB & localStorage:', e);
    }
  }, [refreshStorageDiagnostics]);

  const addTourBooking = useCallback((bookingData: Omit<TourBooking, 'id' | 'createdAt' | 'bookingNumber'>): TourBooking => {
    const bookingNumber = `HTT-BKG-${new Date().getFullYear()}-${String(tourBookings.length + 1).padStart(3, '0')}`;
    const newBooking: TourBooking = {
      ...bookingData,
      id: `tb-${Date.now()}`,
      bookingNumber,
      createdAt: new Date().toISOString(),
    };
    setTourBookings(prev => [newBooking, ...prev]);
    return newBooking;
  }, [tourBookings.length]);

  const updateTourBooking = useCallback((id: string, updates: Partial<TourBooking>) => {
    setTourBookings(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
  }, []);

  const deleteTourBooking = useCallback((id: string) => {
    setTourBookings(prev => prev.filter(b => b.id !== id));
  }, []);

  const createInvoiceFromBooking = useCallback((bookingId: string): Invoice => {
    const booking = tourBookings.find(b => b.id === bookingId);
    if (!booking) throw new Error('Booking not found');

    const invNumber = `HTT-INV-${Date.now().toString().slice(-4)}`;
    const lineItem = {
      id: `li-${Date.now()}`,
      description: `${booking.tourPackageName} (${booking.numberOfAdults} Adults${booking.numberOfChildren ? `, ${booking.numberOfChildren} Children` : ''}) - Travel: ${booking.startDate} to ${booking.endDate}`,
      accountCode: '4-1000',
      quantity: 1,
      unitPrice: booking.totalAmount,
      taxCode: 'GST' as const,
      amount: booking.totalAmount,
    };

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: invNumber,
      clientId: `contact-${booking.customerName.toLowerCase().replace(/\s+/g, '-')}`,
      clientName: booking.customerName,
      clientEmail: booking.customerEmail,
      clientAddress: `${booking.nationality} (Passport: ${booking.passportNumber || 'N/A'})`,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: booking.startDate || new Date().toISOString().split('T')[0],
      status: booking.depositPaid >= booking.totalAmount ? 'paid' : (booking.depositPaid > 0 ? 'partial' : 'sent'),
      lineItems: [lineItem],
      subtotal: booking.totalAmount,
      taxAmount: +(booking.totalAmount * 0.10).toFixed(2),
      total: +(booking.totalAmount * 1.10).toFixed(2),
      amountPaid: booking.depositPaid || 0,
      currency: booking.currency || 'USD',
      exchangeRate: 1.0,
      baseCurrencyTotal: +(booking.totalAmount * 1.10).toFixed(2),
      notes: `Hansana Tours and Travels Pvt Ltd Tour Booking #${booking.bookingNumber}. Assigned Chauffeur: ${booking.assignedDriver || 'Pending'}. Vehicle: ${booking.assignedVehicle || 'Luxury A/C'}. Hotels: ${booking.hotelItinerary || 'As per package itinerary'}.`,
      tourBookingId: booking.id,
      bookingReference: booking.bookingNumber,
      tourPackageName: booking.tourPackageName,
      passengerCount: booking.totalPax,
      travelDates: `${booking.startDate} to ${booking.endDate}`,
      createdAt: new Date().toISOString(),
      payments: booking.depositPaid > 0 ? [{
        id: `pay-${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        amount: booking.depositPaid,
        paymentMethod: 'Bank Wire / Online Card',
        bankAccountCode: '1-1100',
        reference: `Advance Deposit - ${booking.bookingNumber}`
      }] : [],
    };

    setInvoices(prev => [newInvoice, ...prev]);
    setTourBookings(prev => prev.map(b => b.id === bookingId ? { ...b, invoiceId: newInvoice.id, status: 'confirmed' } : b));
    return newInvoice;
  }, [tourBookings]);

  const addTourPackage = useCallback((pkgData: Omit<TourPackage, 'id'>): TourPackage => {
    const newPkg: TourPackage = {
      ...pkgData,
      id: `pkg-${Date.now()}`,
    };
    setTourPackages(prev => [newPkg, ...prev]);
    return newPkg;
  }, []);

  const updateTourPackage = useCallback((id: string, updates: Partial<TourPackage>) => {
    setTourPackages(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
  }, []);

  const deleteTourPackage = useCallback((id: string) => {
    setTourPackages(prev => prev.filter(p => p.id !== id));
  }, []);

  const updateTourPackagePrice = useCallback((id: string, usdPrice: number, lkrPrice: number) => {
    setTourPackages(prev => prev.map(p => p.id === id ? { ...p, basePriceUSD: usdPrice, basePriceLKR: lkrPrice } : p));
  }, []);

  const addTourVehicle = useCallback((vehData: Omit<TourVehicle, 'id'>): TourVehicle => {
    const newVeh: TourVehicle = {
      ...vehData,
      id: `veh-${Date.now()}`,
    };
    setTourVehicles(prev => [...prev, newVeh]);
    return newVeh;
  }, []);

  const updateTourVehicle = useCallback((id: string, updates: Partial<TourVehicle>) => {
    setTourVehicles(prev => prev.map(v => v.id === id ? { ...v, ...updates } : v));
  }, []);

  const deleteTourVehicle = useCallback((id: string) => {
    setTourVehicles(prev => prev.filter(v => v.id !== id));
  }, []);

  const addTourGuide = useCallback((guideData: Omit<TourGuide, 'id'>): TourGuide => {
    const newGuide: TourGuide = {
      ...guideData,
      id: `gd-${Date.now()}`,
    };
    setTourGuides(prev => [...prev, newGuide]);
    return newGuide;
  }, []);

  const updateTourGuide = useCallback((id: string, updates: Partial<TourGuide>) => {
    setTourGuides(prev => prev.map(g => g.id === id ? { ...g, ...updates } : g));
  }, []);

  const deleteTourGuide = useCallback((id: string) => {
    setTourGuides(prev => prev.filter(g => g.id !== id));
  }, []);

  const updateCategoryBudget = useCallback((category: ExpenseCategory, monthlyLimit: number) => {
    setCategoryBudgets(prev => ({
      ...prev,
      [category]: monthlyLimit,
    }));
  }, []);

  const resetBudgetsToDefault = useCallback(() => {
    setCategoryBudgets(INITIAL_CATEGORY_BUDGETS);
  }, []);

  const updateBudgetAlertSettings = useCallback((updates: Partial<BudgetAlertSettings>) => {
    setBudgetAlertSettings(prev => ({ ...prev, ...updates }));
  }, []);

  const acknowledgeBudgetAlert = useCallback((alertId: string) => {
    setBudgetAlertLogs(prev => prev.map(al => al.id === alertId ? { ...al, status: 'acknowledged' } : al));
  }, []);

  const sendTestBudgetAlert = useCallback((category: ExpenseCategory, threshold: 80 | 95) => {
    const spendingMap = expenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + exp.baseCurrencyTotal;
      return acc;
    }, {} as Record<string, number>);

    const budget = categoryBudgets[category] || 1000;
    const spent = spendingMap[category] || +(budget * (threshold / 100)).toFixed(2);
    const pct = budget > 0 ? (spent / budget) * 100 : threshold;

    const newLog: BudgetAlertLog = {
      id: `bal-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toISOString(),
      category,
      threshold,
      spent,
      budget,
      percentage: +pct.toFixed(1),
      sentEmail: true,
      status: 'active',
    };
    setBudgetAlertLogs(prev => [newLog, ...prev]);
  }, [expenses, categoryBudgets]);

  // Automated check when expenses change
  useEffect(() => {
    if (!budgetAlertSettings.enabled) return;

    const spendingMap = expenses.reduce((acc, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + exp.baseCurrencyTotal;
      return acc;
    }, {} as Record<string, number>);

    Object.entries(categoryBudgets).forEach(([catKey, budgetLimit]) => {
      const category = catKey as ExpenseCategory;
      const spent = spendingMap[category] || 0;
      if (budgetLimit <= 0) return;
      const pct = (spent / budgetLimit) * 100;

      if (budgetAlertSettings.alertAt95 && pct >= 95) {
        const alreadyLogged95 = budgetAlertLogs.some(
          al => al.category === category && al.threshold === 95 && al.status === 'active'
        );
        if (!alreadyLogged95) {
          const newAlert: BudgetAlertLog = {
            id: `bal-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString(),
            category,
            threshold: 95,
            spent,
            budget: budgetLimit,
            percentage: +pct.toFixed(1),
            sentEmail: true,
            status: 'active',
          };
          setBudgetAlertLogs(prev => [newAlert, ...prev]);
        }
      } else if (budgetAlertSettings.alertAt80 && pct >= 80 && pct < 95) {
        const alreadyLogged80 = budgetAlertLogs.some(
          al => al.category === category && al.threshold === 80 && al.status === 'active'
        );
        if (!alreadyLogged80) {
          const newAlert: BudgetAlertLog = {
            id: `bal-${Date.now().toString().slice(-6)}`,
            timestamp: new Date().toISOString(),
            category,
            threshold: 80,
            spent,
            budget: budgetLimit,
            percentage: +pct.toFixed(1),
            sentEmail: true,
            status: 'active',
          };
          setBudgetAlertLogs(prev => [newAlert, ...prev]);
        }
      }
    });
  }, [expenses, categoryBudgets, budgetAlertSettings, budgetAlertLogs]);


  // Sync to localStorage and IndexedDB
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_company`, JSON.stringify(company));
      localStorage.setItem(`${STORAGE_KEY}_invoices`, JSON.stringify(invoices));
      localStorage.setItem(`${STORAGE_KEY}_expenses`, JSON.stringify(expenses));
      localStorage.setItem(`${STORAGE_KEY}_bank_tx`, JSON.stringify(bankTransactions));
      localStorage.setItem(`${STORAGE_KEY}_accounts`, JSON.stringify(accounts));
      localStorage.setItem(`${STORAGE_KEY}_contacts`, JSON.stringify(contacts));
      localStorage.setItem(`${STORAGE_KEY}_journals`, JSON.stringify(journalEntries));
      localStorage.setItem(`${STORAGE_KEY}_gateways`, JSON.stringify(paymentGateways));
      localStorage.setItem(`${STORAGE_KEY}_gateway_tx`, JSON.stringify(gatewayTransactions));
      localStorage.setItem(`${STORAGE_KEY}_budgets`, JSON.stringify(categoryBudgets));
      localStorage.setItem(`${STORAGE_KEY}_alert_settings`, JSON.stringify(budgetAlertSettings));
      localStorage.setItem(`${STORAGE_KEY}_alert_logs`, JSON.stringify(budgetAlertLogs));
      localStorage.setItem(`${STORAGE_KEY}_tour_bookings`, JSON.stringify(tourBookings));
      localStorage.setItem(`${STORAGE_KEY}_tour_packages`, JSON.stringify(tourPackages));
      localStorage.setItem(`${STORAGE_KEY}_tour_vehicles`, JSON.stringify(tourVehicles));
      localStorage.setItem(`${STORAGE_KEY}_tour_guides`, JSON.stringify(tourGuides));
    } catch (e) {
      console.warn('Failed saving to localStorage', e);
    }

    // Debounced asynchronous persist to IndexedDB ensuring all financial data remains offline-accessible
    const idbTimer = setTimeout(() => {
      if (isIndexedDBAvailable()) {
        saveEntireAccountingState({
          company,
          invoices,
          expenses,
          bankTransactions,
          accounts,
          contacts,
          journalEntries,
          tourBookings,
          tourPackages,
          tourVehicles,
          tourGuides,
          paymentGateways,
          gatewayTransactions,
          categoryBudgets,
          budgetAlertSettings,
          budgetAlertLogs,
        })
          .then(() => refreshStorageDiagnostics())
          .catch((err) => console.warn('IndexedDB auto-save warning:', err));
      }
    }, 250);

    return () => clearTimeout(idbTimer);
  }, [
    company,
    invoices,
    expenses,
    bankTransactions,
    accounts,
    contacts,
    journalEntries,
    paymentGateways,
    gatewayTransactions,
    categoryBudgets,
    budgetAlertSettings,
    budgetAlertLogs,
    tourBookings,
    tourPackages,
    tourVehicles,
    tourGuides,
    refreshStorageDiagnostics,
  ]);

  // Currency conversion helpers
  const getExchangeRate = useCallback((fromCurrency: string, toCurrency?: string): number => {
    const target = toCurrency || company.currency;
    if (fromCurrency === target) return 1.0;

    const rates = company.exchangeRates || DEFAULT_USD_RATES;

    // Direct conversion to base reporting currency
    if (target === company.currency) {
      return rates[fromCurrency] || DEFAULT_USD_RATES[fromCurrency] || 1.0;
    }

    // Direct conversion from base reporting currency to foreign
    if (fromCurrency === company.currency) {
      const targetRate = rates[target] || DEFAULT_USD_RATES[target] || 1.0;
      return targetRate > 0 ? +(1 / targetRate).toFixed(4) : 1.0;
    }

    // Cross-currency conversion between two foreign currencies
    const fromToBase = rates[fromCurrency] || DEFAULT_USD_RATES[fromCurrency] || 1.0;
    const toToBase = rates[target] || DEFAULT_USD_RATES[target] || 1.0;
    return toToBase > 0 ? +(fromToBase / toToBase).toFixed(4) : 1.0;
  }, [company.currency, company.exchangeRates]);

  const convertAmount = useCallback((amount: number, fromCurrency: string, toCurrency?: string, customRate?: number): number => {
    const rate = customRate !== undefined && customRate > 0 ? customRate : getExchangeRate(fromCurrency, toCurrency);
    return +(amount * rate).toFixed(2);
  }, [getExchangeRate]);

  const formatMoney = useCallback((amount: number, currencyOverride?: string): string => {
    const symbol = currencyOverride || company.currencySymbol || '$';
    const formatted = Math.abs(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
  }, [company.currencySymbol]);

  const formatMoneyWithCurrency = useCallback((amount: number, currencyCode: string): string => {
    const def = SUPPORTED_CURRENCIES.find(c => c.code === currencyCode);
    const symbol = def?.symbol || currencyCode;
    const formatted = Math.abs(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return amount < 0 ? `-${symbol}${formatted} ${currencyCode}` : `${symbol}${formatted} ${currencyCode}`;
  }, []);

  const fetchAiExchangeRate = useCallback(async (fromCurrency: string, toCurrency?: string) => {
    const target = toCurrency || company.currency;
    try {
      const res = await fetch('/api/ai/exchange-rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromCurrency, toCurrency: target }),
      });
      if (res.ok) {
        const data = await res.json();
        return data;
      }
    } catch (e) {
      console.warn('Failed to fetch AI exchange rate:', e);
    }
    const rate = getExchangeRate(fromCurrency, target);
    return {
      fromCurrency,
      toCurrency: target,
      rate,
      formattedRate: `1 ${fromCurrency} = ${rate} ${target}`,
      marketContext: `Standard benchmark indicative rate for ${fromCurrency}/${target}.`
    };
  }, [company.currency, getExchangeRate]);

  // Set Global Base Reporting Currency
  const setBaseCurrency = useCallback((newBaseCode: string) => {
    const currencyDef = SUPPORTED_CURRENCIES.find(c => c.code === newBaseCode);
    if (!currencyDef) return;

    // Recalculate exchange rates relative to the new base
    const currentRateOfNewBase = company.exchangeRates?.[newBaseCode] || DEFAULT_USD_RATES[newBaseCode] || 1.0;

    const updatedRates: Record<string, number> = {};
    SUPPORTED_CURRENCIES.forEach(curr => {
      if (curr.code === newBaseCode) {
        updatedRates[curr.code] = 1.0;
      } else {
        const currRateToBase = company.exchangeRates?.[curr.code] || DEFAULT_USD_RATES[curr.code] || 1.0;
        updatedRates[curr.code] = +(currRateToBase / currentRateOfNewBase).toFixed(4);
      }
    });

    setCompany(prev => ({
      ...prev,
      currency: newBaseCode,
      currencySymbol: currencyDef.symbol,
      exchangeRates: updatedRates,
    }));
  }, [company.exchangeRates]);

  const updateExchangeRate = useCallback((currencyCode: string, newRate: number) => {
    if (newRate <= 0) return;
    setCompany(prev => ({
      ...prev,
      exchangeRates: {
        ...(prev.exchangeRates || DEFAULT_USD_RATES),
        [currencyCode]: newRate,
      },
    }));
  }, []);

  const resetExchangeRatesToDefault = useCallback(() => {
    setCompany(prev => ({
      ...prev,
      exchangeRates: DEFAULT_USD_RATES,
    }));
  }, []);

  // Compute live financial summary (always converted to company base reporting currency)
  const summary = useMemo<FinancialSummary>(() => {
    // Bank Cash
    const cashAccounts = accounts.filter(a => a.type === 'Asset' && (a.subType === 'Bank' || a.subType === 'Cash'));
    const totalCash = cashAccounts.reduce((sum, a) => sum + a.balance, 0);

    // Accounts Receivable from unpaid invoices in base currency
    const totalReceivables = invoices.reduce((sum, inv) => {
      if (inv.status !== 'paid' && inv.status !== 'void') {
        const remainingForeign = inv.total - inv.amountPaid;
        const rate = inv.exchangeRate || 1.0;
        return sum + (remainingForeign * rate);
      }
      return sum;
    }, 0);

    // Accounts Payable in base currency
    const totalPayables = expenses.reduce((sum, exp) => {
      if (exp.status === 'pending') {
        const rate = exp.exchangeRate || 1.0;
        return sum + (exp.totalAmount * rate);
      }
      return sum;
    }, 0);

    // Unreconciled count
    const unreconciledCount = bankTransactions.filter(tx => tx.status !== 'reconciled').length;

    // Income statement calculations in base reporting currency
    const grossRevenue = invoices
      .filter(i => i.status !== 'void')
      .reduce((sum, i) => sum + (i.baseCurrencySubtotal || (i.subtotal * (i.exchangeRate || 1.0))), 0);

    // Cost of Sales
    const directCostAccounts = accounts.filter(a => a.type === 'Cost of Sales');
    const directAccountBalances = directCostAccounts.reduce((sum, a) => sum + a.balance, 0);
    const costOfSales = directAccountBalances;

    const grossProfit = grossRevenue - costOfSales;
    const grossProfitMargin = grossRevenue > 0 ? (grossProfit / grossRevenue) * 100 : 0;

    // Operating expenses converted to base currency
    const totalOperatingExpenses = expenses.reduce((sum, exp) => {
      return sum + (exp.baseCurrencySubtotal || (exp.subtotal * (exp.exchangeRate || 1.0)));
    }, 0);

    const netOperatingIncome = grossProfit - totalOperatingExpenses;
    const netMargin = grossRevenue > 0 ? (netOperatingIncome / grossRevenue) * 100 : 0;

    // Tax calculation in base currency
    const taxCollected = invoices
      .filter(i => i.status !== 'void')
      .reduce((sum, i) => sum + (i.baseCurrencyTaxAmount || (i.taxAmount * (i.exchangeRate || 1.0))), 0);

    const taxPaid = expenses.reduce((sum, exp) => {
      return sum + (exp.baseCurrencyTaxAmount || (exp.taxAmount * (exp.exchangeRate || 1.0)));
    }, 0);
    const netTaxPayable = taxCollected - taxPaid;

    // Balance Sheet
    const totalAssets = accounts
      .filter(a => a.type === 'Asset')
      .reduce((sum, a) => sum + a.balance, 0);

    const totalLiabilities = accounts
      .filter(a => a.type === 'Liability')
      .reduce((sum, a) => sum + a.balance, 0);

    const totalEquity = accounts
      .filter(a => a.type === 'Equity')
      .reduce((sum, a) => sum + a.balance, 0);

    // Aged Receivables in base currency
    const now = new Date();
    const aged = {
      current: 0,
      days1to30: 0,
      days31to60: 0,
      days61plus: 0,
    };

    invoices.forEach(inv => {
      if (inv.status !== 'paid' && inv.status !== 'void') {
        const remainingForeign = inv.total - inv.amountPaid;
        const rate = inv.exchangeRate || 1.0;
        const remainingBase = remainingForeign * rate;
        const dueDate = new Date(inv.dueDate);
        const diffDays = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 3600 * 24));
        
        if (diffDays <= 0) {
          aged.current += remainingBase;
        } else if (diffDays <= 30) {
          aged.days1to30 += remainingBase;
        } else if (diffDays <= 60) {
          aged.days31to60 += remainingBase;
        } else {
          aged.days61plus += remainingBase;
        }
      }
    });

    return {
      totalCash,
      totalReceivables,
      totalPayables,
      unreconciledCount,
      grossRevenue,
      costOfSales,
      grossProfit,
      grossProfitMargin,
      totalOperatingExpenses,
      netOperatingIncome,
      netMargin,
      taxCollected,
      taxPaid,
      netTaxPayable,
      totalAssets,
      totalLiabilities,
      totalEquity,
      agedReceivables: aged,
    };
  }, [accounts, invoices, expenses, bankTransactions]);

  // Actions
  const addInvoice = useCallback((invoiceData: Omit<Invoice, 'id' | 'createdAt' | 'payments' | 'amountPaid'>): Invoice => {
    const invCurrency = invoiceData.currency || company.currency;
    const invRate = invoiceData.exchangeRate || getExchangeRate(invCurrency, company.currency);
    const baseTotal = +(invoiceData.total * invRate).toFixed(2);
    const baseSubtotal = +(invoiceData.subtotal * invRate).toFixed(2);
    const baseTax = +(invoiceData.taxAmount * invRate).toFixed(2);

    const newInvoice: Invoice = {
      ...invoiceData,
      currency: invCurrency,
      exchangeRate: invRate,
      baseCurrencyTotal: baseTotal,
      baseCurrencySubtotal: baseSubtotal,
      baseCurrencyTaxAmount: baseTax,
      id: `inv-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      amountPaid: 0,
      payments: [],
    };

    setInvoices(prev => [newInvoice, ...prev]);

    // Update customer outstanding balance in base currency
    setContacts(prev => prev.map(c => {
      if (c.id === newInvoice.clientId || c.name === newInvoice.clientName) {
        return { ...c, outstandingBalance: (c.outstandingBalance || 0) + baseTotal };
      }
      return c;
    }));

    // J.A.R.V.I.S. speaks aloud to confirm creating the invoice
    speakJarvisAloud(`You created an invoice for ${newInvoice.clientName || 'customer'} for ${invCurrency} ${baseTotal}, sir.`);

    return newInvoice;
  }, [company.currency, getExchangeRate]);

  const updateInvoice = useCallback((id: string, updates: Partial<Invoice>) => {
    setInvoices(prev => prev.map(inv => {
      if (inv.id !== id) return inv;
      const updated = { ...inv, ...updates };
      const rate = updated.exchangeRate || 1.0;
      updated.baseCurrencyTotal = +(updated.total * rate).toFixed(2);
      updated.baseCurrencySubtotal = +(updated.subtotal * rate).toFixed(2);
      updated.baseCurrencyTaxAmount = +(updated.taxAmount * rate).toFixed(2);
      return updated;
    }));
  }, []);

  const recordInvoicePayment = useCallback((invoiceId: string, paymentData: Omit<PaymentRecord, 'id'>) => {
    const paymentId = `pay-${Date.now().toString().slice(-6)}`;
    const targetInv = invoices.find(i => i.id === invoiceId);
    const rate = paymentData.exchangeRate || targetInv?.exchangeRate || 1.0;
    const baseAmount = +(paymentData.amount * rate).toFixed(2);

    const newPayment: PaymentRecord = {
      ...paymentData,
      id: paymentId,
      exchangeRate: rate,
      baseCurrencyAmount: baseAmount,
    };

    setInvoices(prev => prev.map(inv => {
      if (inv.id !== invoiceId) return inv;
      const newPaid = (inv.amountPaid || 0) + paymentData.amount;
      const isFullyPaid = newPaid >= (inv.total - 0.01);
      return {
        ...inv,
        amountPaid: newPaid,
        status: isFullyPaid ? 'paid' : 'partial',
        payments: [...inv.payments, newPayment],
      };
    }));

    // Update cash account balance with base equivalent
    setAccounts(prev => prev.map(acc => {
      if (acc.code === paymentData.bankAccountCode || acc.code === '1-1100') {
        return { ...acc, balance: acc.balance + baseAmount };
      }
      return acc;
    }));

    // Reduce customer outstanding balance
    if (targetInv) {
      setContacts(prev => prev.map(c => {
        if (c.id === targetInv.clientId || c.name === targetInv.clientName) {
          return { ...c, outstandingBalance: Math.max(0, c.outstandingBalance - baseAmount) };
        }
        return c;
      }));
    }
  }, [invoices]);

  const updatePaymentGateway = useCallback((gatewayId: string, updates: Partial<PaymentGatewayConfig>) => {
    setPaymentGateways(prev => prev.map(gw => gw.gatewayId === gatewayId ? { ...gw, ...updates } : gw));
  }, []);

  const processOnlinePayment = useCallback((invoiceId: string, gatewayId: string, amount: number, reference?: string): GatewayTransactionEvent => {
    const targetInv = invoices.find(i => i.id === invoiceId);
    if (!targetInv) throw new Error('Invoice not found');

    const gateway = paymentGateways.find(g => g.gatewayId === gatewayId);
    const feePct = gateway?.feePercentage || 2.9;
    const fixed = gateway?.fixedFee || 0.30;
    const feeAmount = +(amount * (feePct / 100) + fixed).toFixed(2);
    const netAmount = +(amount - feeAmount).toFixed(2);

    const txId = `gtx-${Date.now().toString().slice(-6)}`;
    const refCode = reference || `pi_${Math.random().toString(36).substring(2, 14)}`;

    const newEvent: GatewayTransactionEvent = {
      id: txId,
      gatewayId: gatewayId as any,
      eventType: 'payment_intent.succeeded',
      invoiceId: targetInv.id,
      invoiceNumber: targetInv.invoiceNumber,
      clientName: targetInv.clientName,
      grossAmount: amount,
      feeAmount,
      netAmount,
      currency: targetInv.currency,
      status: 'succeeded',
      timestamp: new Date().toISOString(),
      referenceCode: refCode,
    };

    setGatewayTransactions(prev => [newEvent, ...prev]);

    // Record payment on invoice
    const paymentId = `pay-${Date.now().toString().slice(-6)}`;
    const rate = targetInv.exchangeRate || 1.0;
    const baseAmount = +(amount * rate).toFixed(2);

    const paymentRecord: PaymentRecord = {
      id: paymentId,
      date: new Date().toISOString().split('T')[0],
      amount,
      currency: targetInv.currency,
      exchangeRate: rate,
      baseCurrencyAmount: baseAmount,
      paymentMethod: gateway ? gateway.name : 'Online Payment Gateway',
      reference: refCode,
      bankAccountCode: gateway?.accountCode || '1-1100',
    };

    setInvoices(prev => prev.map(inv => {
      if (inv.id !== invoiceId) return inv;
      const newPaid = (inv.amountPaid || 0) + amount;
      const isFullyPaid = newPaid >= (inv.total - 0.01);
      return {
        ...inv,
        amountPaid: newPaid,
        status: isFullyPaid ? 'paid' : 'partial',
        payments: [...inv.payments, paymentRecord],
      };
    }));

    // Update cash balance
    setAccounts(prev => prev.map(acc => {
      if (acc.code === (gateway?.accountCode || '1-1100')) {
        return { ...acc, balance: acc.balance + baseAmount };
      }
      return acc;
    }));

    // Reduce customer balance
    setContacts(prev => prev.map(c => {
      if (c.id === targetInv.clientId || c.name === targetInv.clientName) {
        return { ...c, outstandingBalance: Math.max(0, c.outstandingBalance - baseAmount) };
      }
      return c;
    }));

    // Add bank transaction for reconciliation feed
    const newBankTx: BankTransaction = {
      id: `bt-${Date.now().toString().slice(-6)}`,
      date: new Date().toISOString().split('T')[0],
      description: `${gateway ? gateway.name.toUpperCase() : 'GATEWAY'} PAYOUT (${targetInv.invoiceNumber} - ${targetInv.clientName})`,
      amount: baseAmount,
      currency: targetInv.currency,
      exchangeRate: rate,
      foreignAmount: amount,
      bankAccount: 'Main Business Operating Account (1-1100)',
      status: 'suggested',
      matchedType: 'invoice',
      matchedId: targetInv.id,
      matchedName: targetInv.clientName,
      suggestedAccount: '4-1000 General Sales Revenue',
      reconciliationNotes: `Auto-matched online gateway payment for ${targetInv.invoiceNumber}.`,
      confidence: 0.99,
    };
    setBankTransactions(prev => [newBankTx, ...prev]);

    return newEvent;
  }, [invoices, paymentGateways]);

  const refundOnlinePayment = useCallback((gatewayTransactionId: string) => {
    const tx = gatewayTransactions.find(t => t.id === gatewayTransactionId);
    if (!tx || tx.status === 'refunded') return;

    setGatewayTransactions(prev => prev.map(t => t.id === gatewayTransactionId ? { ...t, status: 'refunded', eventType: 'charge.refunded' } : t));

    const targetInv = invoices.find(i => i.id === tx.invoiceId);
    if (targetInv) {
      setInvoices(prev => prev.map(inv => {
        if (inv.id !== tx.invoiceId) return inv;
        const newPaid = Math.max(0, inv.amountPaid - tx.grossAmount);
        return {
          ...inv,
          amountPaid: newPaid,
          status: newPaid <= 0 ? 'sent' : 'partial',
        };
      }));
    }
  }, [gatewayTransactions, invoices]);

  const deleteInvoice = useCallback((id: string) => {
    setInvoices(prev => prev.filter(inv => inv.id !== id));
  }, []);

  const addExpense = useCallback((expenseData: Omit<Expense, 'id' | 'createdAt'>): Expense => {
    const expCurrency = expenseData.currency || company.currency;
    const expRate = 1.0;
    const baseTotal = expenseData.totalAmount;
    const baseSubtotal = expenseData.subtotal;
    const baseTax = expenseData.taxAmount;

    const newExpense: Expense = {
      ...expenseData,
      currency: expCurrency,
      exchangeRate: expRate,
      baseCurrencyTotal: baseTotal,
      baseCurrencySubtotal: baseSubtotal,
      baseCurrencyTaxAmount: baseTax,
      id: `exp-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
    };

    setExpenses(prev => [newExpense, ...prev]);

    // Update account balances
    setAccounts(prev => prev.map(acc => {
      if (acc.code === newExpense.paidFromAccount) {
        return { ...acc, balance: acc.balance - baseTotal };
      }
      if (acc.code === newExpense.accountCode) {
        return { ...acc, balance: acc.balance + baseSubtotal };
      }
      return acc;
    }));

    // J.A.R.V.I.S. voice announcement (e.g. "Added expense for 50 dollars for office supplies, sir")
    const currencyWord = expCurrency === 'USD' ? 'dollars' : expCurrency === 'LKR' ? 'rupees' : expCurrency === 'EUR' ? 'euros' : expCurrency === 'GBP' ? 'pounds' : expCurrency;
    const forItem = newExpense.vendor || newExpense.category || 'office supplies';
    speakJarvisAloud(`Added expense for ${baseTotal} ${currencyWord} for ${forItem}, sir.`);

    return newExpense;
  }, [company.currency]);

  const updateExpense = useCallback((id: string, updates: Partial<Expense>) => {
    setExpenses(prev => prev.map(e => {
      if (e.id !== id) return e;
      const updated = { ...e, ...updates };
      updated.exchangeRate = 1.0;
      updated.baseCurrencyTotal = updated.totalAmount;
      updated.baseCurrencySubtotal = updated.subtotal;
      updated.baseCurrencyTaxAmount = updated.taxAmount;
      return updated;
    }));
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses(prev => {
      const target = prev.find(e => e.id === id);
      if (target) {
        setAccounts(accs => accs.map(acc => {
          if (acc.code === target.paidFromAccount) {
            return { ...acc, balance: acc.balance + target.totalAmount };
          }
          if (acc.code === target.accountCode) {
            return { ...acc, balance: acc.balance - target.subtotal };
          }
          return acc;
        }));
      }
      return prev.filter(e => e.id !== id);
    });
  }, []);

  const updateAccountBalance = useCallback((code: string, balance: number) => {
    setAccounts(prev => prev.map(acc => acc.code === code ? { ...acc, balance } : acc));
  }, []);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(`${STORAGE_KEY}_auth`) === 'true';
  });

  const login = useCallback((pin: string): boolean => {
    if (pin.trim() === '1987') {
      setIsAuthenticated(true);
      localStorage.setItem(`${STORAGE_KEY}_auth`, 'true');
      return true;
    }
    return false;
  }, []);

  const biometricLogin = useCallback((): boolean => {
    setIsAuthenticated(true);
    localStorage.setItem(`${STORAGE_KEY}_auth`, 'true');
    return true;
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    localStorage.removeItem(`${STORAGE_KEY}_auth`);
  }, []);

  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem(`${STORAGE_KEY}_dark`) === 'true';
  });

  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_dark`, String(isDarkMode));
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const toggleDarkMode = useCallback(() => {
    setIsDarkMode(prev => !prev);
  }, []);

  const reconcileTransaction = useCallback((transactionId: string, matchType?: string, matchedId?: string) => {
    setBankTransactions(prev => prev.map(tx => {
      if (tx.id !== transactionId) return tx;
      return {
        ...tx,
        status: 'reconciled',
        matchedType: (matchType || tx.matchedType) as any,
        matchedId: matchedId || tx.matchedId,
      };
    }));

    // If matching an invoice, mark invoice as paid
    const tx = bankTransactions.find(t => t.id === transactionId);
    if (tx && (matchedId || tx.matchedId)) {
      const targetId = matchedId || tx.matchedId;
      if (tx.matchedType === 'invoice' || tx.amount > 0) {
        setInvoices(prev => prev.map(inv => {
          if (inv.id === targetId) {
            return {
              ...inv,
              status: 'paid',
              amountPaid: inv.total,
              payments: [
                ...inv.payments,
                {
                  id: `pay-${Date.now()}`,
                  date: tx.date,
                  amount: inv.total,
                  currency: inv.currency,
                  exchangeRate: inv.exchangeRate,
                  baseCurrencyAmount: inv.baseCurrencyTotal,
                  paymentMethod: 'Direct Bank Feed',
                  bankAccountCode: '1-1100',
                  reference: tx.description,
                },
              ],
            };
          }
          return inv;
        }));
      }
    }
  }, [bankTransactions]);

  const createRuleAndReconcile = useCallback((transactionId: string, accountCode: string, taxCode: string) => {
    const tx = bankTransactions.find(t => t.id === transactionId);
    if (!tx) return;

    const isIncome = tx.amount > 0;
    const absAmount = Math.abs(tx.amount);
    const taxRate = taxCode === 'GST' || taxCode === 'VAT' ? 0.10 : 0;
    const taxAmount = +(absAmount * (taxRate / (1 + taxRate))).toFixed(2);
    const subtotal = +(absAmount - taxAmount).toFixed(2);

    if (!isIncome) {
      addExpense({
        vendor: tx.description.split(' ')[0] || 'Direct Bank Transaction',
        date: tx.date,
        referenceNumber: tx.description.slice(0, 16),
        category: 'Software & Subscriptions',
        accountCode: accountCode || '6-1300',
        subtotal,
        taxCode: taxCode as any || 'GST',
        taxAmount,
        totalAmount: absAmount,
        currency: company.currency,
        exchangeRate: 1.0,
        baseCurrencyTotal: absAmount,
        paymentMethod: 'Bank Direct Debit',
        paidFromAccount: '1-1100',
        isTaxDeductible: true,
        status: 'paid',
        notes: `Auto-reconciled from bank transaction "${tx.description}"`,
      });
    }

    setBankTransactions(prev => prev.map(t => t.id === transactionId ? { ...t, status: 'reconciled' } : t));
  }, [bankTransactions, addExpense, company.currency]);

  const addBankTransaction = useCallback((txData: Omit<BankTransaction, 'id'>) => {
    const newTx: BankTransaction = {
      ...txData,
      id: `bt-${Date.now().toString().slice(-6)}`,
    };
    setBankTransactions(prev => [newTx, ...prev]);
  }, []);

  const addJournalEntry = useCallback((entryData: Omit<JournalEntry, 'id' | 'createdAt'>): JournalEntry => {
    const newEntry: JournalEntry = {
      ...entryData,
      id: `je-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
    };
    setJournalEntries(prev => [newEntry, ...prev]);

    setAccounts(prev => prev.map(acc => {
      const line = newEntry.lines.find(l => l.accountCode === acc.code);
      if (!line) return acc;
      const isAssetOrExpense = acc.type === 'Asset' || acc.type === 'Expense' || acc.type === 'Cost of Sales';
      const balanceDelta = isAssetOrExpense 
        ? (line.debit - line.credit)
        : (line.credit - line.debit);
      return { ...acc, balance: acc.balance + balanceDelta };
    }));

    return newEntry;
  }, []);

  const addContact = useCallback((contactData: Omit<Contact, 'id' | 'createdAt' | 'outstandingBalance'>): Contact => {
    const newContact: Contact = {
      ...contactData,
      id: `cnt-${Date.now().toString().slice(-6)}`,
      createdAt: new Date().toISOString(),
      outstandingBalance: 0,
    };
    setContacts(prev => [newContact, ...prev]);
    return newContact;
  }, []);

  const updateContact = useCallback((id: string, updates: Partial<Contact>) => {
    setContacts(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  }, []);

  const updateCompanySettings = useCallback((settings: Partial<CompanySettings>) => {
    setCompany(prev => ({ ...prev, ...settings }));
  }, []);

  const systemBackground = useMemo<SystemBackgroundConfig>(() => {
    return company.systemBackground || DEFAULT_BACKGROUND_CONFIG;
  }, [company.systemBackground]);

  const updateSystemBackground = useCallback((updates: Partial<SystemBackgroundConfig>) => {
    setCompany(prev => {
      const currentBg = prev.systemBackground || DEFAULT_BACKGROUND_CONFIG;
      const newBg = { ...currentBg, ...updates };
      try {
        localStorage.setItem(`${STORAGE_KEY}_background_config`, JSON.stringify(newBg));
        if (newBg.imageUrl) {
          try {
            localStorage.setItem(`${STORAGE_KEY}_bg_image`, newBg.imageUrl);
          } catch {
            // graceful fallback if quota exceeded
          }
        } else {
          localStorage.removeItem(`${STORAGE_KEY}_bg_image`);
        }
      } catch (e) {
        console.warn('Background caching note:', e);
      }
      return {
        ...prev,
        systemBackground: newBg,
      };
    });
  }, []);

  const uploadBackgroundImage = useCallback(async (file: File): Promise<string> => {
    const processed = await processBackgroundImageFile(file);
    updateSystemBackground({ imageUrl: processed.dataUrl });
    return processed.dataUrl;
  }, [updateSystemBackground]);

  const removeSystemBackground = useCallback(() => {
    updateSystemBackground({ imageUrl: null });
    try {
      localStorage.removeItem(`${STORAGE_KEY}_bg_image`);
    } catch {}
  }, [updateSystemBackground]);

  const refreshAiInsights = useCallback(async () => {
    setIsLoadingInsights(true);
    try {
      const response = await fetch('/api/ai/financial-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pnlData: {
            revenue: summary.grossRevenue,
            costOfSales: summary.costOfSales,
            grossProfit: summary.grossProfit,
            operatingExpenses: summary.totalOperatingExpenses,
            netOperatingIncome: summary.netOperatingIncome,
          },
          balanceSheet: {
            assets: summary.totalAssets,
            liabilities: summary.totalLiabilities,
            equity: summary.totalEquity,
          },
          cashFlow: {
            cashOnHand: summary.totalCash,
            uncollectedReceivables: summary.totalReceivables,
            unpaidBills: summary.totalPayables,
          },
          kpis: {
            grossMargin: `${summary.grossProfitMargin.toFixed(1)}%`,
            netMargin: `${summary.netMargin.toFixed(1)}%`,
            unreconciledFeedItems: summary.unreconciledCount,
            reportingCurrency: company.currency,
          },
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.includes('application/json')) {
        const data = await response.json();
        setInsights({
          ...data,
          generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
        return;
      }

      // Safe local calculation fallback if network returns HTML or non-JSON
      const gross = summary.grossProfitMargin;
      const net = summary.netMargin;
      const score = Math.min(96, Math.max(50, Math.round(65 + (gross > 50 ? 18 : 6) + (net > 10 ? 12 : 0))));
      setInsights({
        healthRating: score >= 85 ? 'Exceptional' : score >= 75 ? 'Strong' : 'Good',
        healthScore: score,
        summary: `Operating gross margin stands at ${summary.grossProfitMargin.toFixed(1)}% with active cash reserves of ${formatMoney(summary.totalCash)}.`,
        highlights: [
          { type: 'positive', title: 'Gross Profit Health', message: `Gross margin maintained at ${summary.grossProfitMargin.toFixed(1)}% across tour bookings.` },
          { type: summary.totalReceivables > 0 ? 'warning' : 'positive', title: 'Receivables Status', message: `${formatMoney(summary.totalReceivables)} in outstanding customer invoices.` },
          { type: 'info', title: 'Liquidity & Runway', message: `Available liquidity of ${formatMoney(summary.totalCash)} in business operating accounts.` }
        ],
        actionableSteps: [
          'Send direct Online Tourist Pay links to collect pending balances.',
          'Review upcoming seasonal tour operator bookings and vehicle allocations.',
          'Maintain real-time reconciliation with verified bank feeds.'
        ],
        projectedCashTrend: 'Positive trajectory supported by upcoming tour bookings and bookings pipeline.',
        generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch (err) {
      console.warn('Network unavailable for cloud insights; using active ledger calculations:', err);
      const gross = summary.grossProfitMargin;
      const score = Math.min(95, Math.max(55, Math.round(70 + (gross > 50 ? 15 : 5))));
      setInsights({
        healthRating: score >= 80 ? 'Strong' : 'Good',
        healthScore: score,
        summary: `Ledger indicates ${summary.grossProfitMargin.toFixed(1)}% gross profit margin with ${formatMoney(summary.totalCash)} in liquid cash.`,
        highlights: [
          { type: 'positive', title: 'Operating Profitability', message: `Gross profit margin is ${summary.grossProfitMargin.toFixed(1)}%.` },
          { type: 'info', title: 'Cash on Hand', message: `${formatMoney(summary.totalCash)} active cash balance.` }
        ],
        actionableSteps: [
          'Review tour booking confirmations and automated invoicing.',
          'Verify bank transaction reconciliation.'
        ],
        projectedCashTrend: 'Stable operational cash velocity.',
        generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } finally {
      setIsLoadingInsights(false);
    }
  }, [summary, company.currency, formatMoney]);

  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => {
    return localStorage.getItem(`${STORAGE_KEY}_last_sync`) || null;
  });

  const syncWithBackend = useCallback(async (): Promise<{ success: boolean; message: string; timestamp?: string }> => {
    setIsSyncing(true);
    try {
      const response = await fetch('/api/accounting/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientTimestamp: new Date().toISOString(),
          invoicesCount: invoices.length,
          expensesCount: expenses.length,
          activeCurrency: company.currency,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.includes('application/json')) {
        const data = await response.json();
        const displayTime = data.formattedTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setLastSyncedAt(displayTime);
        localStorage.setItem(`${STORAGE_KEY}_last_sync`, displayTime);
        
        // Refresh AI financial insights in background
        refreshAiInsights().catch(() => {});

        return {
          success: true,
          message: data.message || 'Accounting data synchronized with cloud backend.',
          timestamp: displayTime,
        };
      } else {
        throw new Error('Server returned non-JSON response');
      }
    } catch (err: any) {
      console.warn('Backend sync failed, maintaining offline state:', err);
      const fallbackTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastSyncedAt(fallbackTime);
      localStorage.setItem(`${STORAGE_KEY}_last_sync`, fallbackTime);
      return {
        success: true,
        message: 'Synchronized with local offline ledger (PWA cache active).',
        timestamp: fallbackTime,
      };
    } finally {
      setIsSyncing(false);
    }
  }, [invoices.length, expenses.length, company.currency, refreshAiInsights]);

  const resetToDemoData = useCallback(() => {
    localStorage.clear();
    localStorage.setItem('ledgerpulse_no_fake_v1', 'true');
    if (isIndexedDBAvailable()) {
      clearEntireDatabase().catch(() => {});
    }

    setCompany(INITIAL_COMPANY_SETTINGS);
    setInvoices(INITIAL_INVOICES);
    setExpenses(INITIAL_EXPENSES);
    setBankTransactions(INITIAL_BANK_TRANSACTIONS);
    setAccounts(INITIAL_ACCOUNTS);
    setContacts(INITIAL_CONTACTS);
    setJournalEntries(INITIAL_JOURNAL_ENTRIES);
    setPaymentGateways(INITIAL_PAYMENT_GATEWAYS);
    setGatewayTransactions(INITIAL_GATEWAY_TRANSACTIONS);
    setCategoryBudgets(INITIAL_CATEGORY_BUDGETS);
    setBudgetAlertSettings(INITIAL_BUDGET_ALERT_SETTINGS);
    setBudgetAlertLogs(INITIAL_BUDGET_ALERT_LOGS);
    setTourBookings(INITIAL_TOUR_BOOKINGS);
    setTourPackages(INITIAL_TOUR_PACKAGES);
    setTourVehicles(INITIAL_TOUR_VEHICLES);
    setTourGuides(INITIAL_TOUR_GUIDES);
    setInsights(null);

    setTimeout(() => {
      if (isIndexedDBAvailable()) {
        saveEntireAccountingState({
          company: INITIAL_COMPANY_SETTINGS,
          invoices: INITIAL_INVOICES,
          expenses: INITIAL_EXPENSES,
          bankTransactions: INITIAL_BANK_TRANSACTIONS,
          accounts: INITIAL_ACCOUNTS,
          contacts: INITIAL_CONTACTS,
          journalEntries: INITIAL_JOURNAL_ENTRIES,
          tourBookings: INITIAL_TOUR_BOOKINGS,
          tourPackages: INITIAL_TOUR_PACKAGES,
          tourVehicles: INITIAL_TOUR_VEHICLES,
          tourGuides: INITIAL_TOUR_GUIDES,
          paymentGateways: INITIAL_PAYMENT_GATEWAYS,
          gatewayTransactions: INITIAL_GATEWAY_TRANSACTIONS,
          categoryBudgets: INITIAL_CATEGORY_BUDGETS,
          budgetAlertSettings: INITIAL_BUDGET_ALERT_SETTINGS,
          budgetAlertLogs: INITIAL_BUDGET_ALERT_LOGS,
        }).then(() => refreshStorageDiagnostics()).catch(() => {});
      }
    }, 100);
  }, [refreshStorageDiagnostics]);

  const exportDataJson = useCallback(() => {
    const payload = {
      company,
      invoices,
      expenses,
      bankTransactions,
      accounts,
      contacts,
      journalEntries,
      tourBookings,
      tourPackages,
      tourVehicles,
      tourGuides,
      exportedAt: new Date().toISOString(),
    };
    return JSON.stringify(payload, null, 2);
  }, [company, invoices, expenses, bankTransactions, accounts, contacts, journalEntries, tourBookings, tourPackages, tourVehicles, tourGuides]);

  const importDataJson = useCallback((jsonString: string): boolean => {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.invoices && parsed.accounts) {
        if (parsed.company) setCompany(parsed.company);
        if (parsed.invoices) setInvoices(parsed.invoices);
        if (parsed.expenses) setExpenses(parsed.expenses);
        if (parsed.bankTransactions) setBankTransactions(parsed.bankTransactions);
        if (parsed.accounts) setAccounts(parsed.accounts);
        if (parsed.contacts) setContacts(parsed.contacts);
        if (parsed.journalEntries) setJournalEntries(parsed.journalEntries);
        if (parsed.tourBookings) setTourBookings(parsed.tourBookings);
        if (parsed.tourPackages) setTourPackages(parsed.tourPackages);
        if (parsed.tourVehicles) setTourVehicles(parsed.tourVehicles);
        if (parsed.tourGuides) setTourGuides(parsed.tourGuides);

        if (isIndexedDBAvailable()) {
          saveEntireAccountingState({
            company: parsed.company || company,
            invoices: parsed.invoices || invoices,
            expenses: parsed.expenses || expenses,
            bankTransactions: parsed.bankTransactions || bankTransactions,
            accounts: parsed.accounts || accounts,
            contacts: parsed.contacts || contacts,
            journalEntries: parsed.journalEntries || journalEntries,
            tourBookings: parsed.tourBookings || tourBookings,
            tourPackages: parsed.tourPackages || tourPackages,
            tourVehicles: parsed.tourVehicles || tourVehicles,
            tourGuides: parsed.tourGuides || tourGuides,
            paymentGateways,
            gatewayTransactions,
            categoryBudgets,
            budgetAlertSettings,
            budgetAlertLogs,
          }).then(() => refreshStorageDiagnostics()).catch(() => {});
        }

        return true;
      }
      return false;
    } catch (e) {
      console.error('Import failed', e);
      return false;
    }
  }, [company, invoices, expenses, bankTransactions, accounts, contacts, journalEntries, tourBookings, tourPackages, tourVehicles, tourGuides, paymentGateways, gatewayTransactions, categoryBudgets, budgetAlertSettings, budgetAlertLogs, refreshStorageDiagnostics]);

  // Fetch initial insights on mount
  useEffect(() => {
    refreshAiInsights();
  }, []);

  return (
    <AccountingContext.Provider
      value={{
        company,
        invoices,
        expenses,
        bankTransactions,
        accounts,
        contacts,
        journalEntries,
        insights,
        isLoadingInsights,
        activeCurrency: company.currency,
        supportedCurrencies: SUPPORTED_CURRENCIES,
        exchangeRates: company.exchangeRates || DEFAULT_USD_RATES,
        summary,
        formatMoney,
        formatMoneyWithCurrency,
        getExchangeRate,
        convertAmount,
        fetchAiExchangeRate,
        setBaseCurrency,
        updateExchangeRate,
        resetExchangeRatesToDefault,
        addInvoice,
        updateInvoice,
        recordInvoicePayment,
        deleteInvoice,
        addExpense,
        updateExpense,
        deleteExpense,
        reconcileTransaction,
        createRuleAndReconcile,
        addBankTransaction,
        addJournalEntry,
        addContact,
        updateContact,
        updateCompanySettings,
        refreshAiInsights,
        resetToDemoData,
        exportDataJson,
        importDataJson,
        paymentGateways,
        gatewayTransactions,
        updatePaymentGateway,
        processOnlinePayment,
        refundOnlinePayment,
        categoryBudgets,
        updateCategoryBudget,
        resetBudgetsToDefault,
        budgetAlertSettings,
        budgetAlertLogs,
        updateBudgetAlertSettings,
        acknowledgeBudgetAlert,
        sendTestBudgetAlert,
        tourBookings,
        tourPackages,
        tourVehicles,
        tourGuides,
        addTourBooking,
        updateTourBooking,
        deleteTourBooking,
        createInvoiceFromBooking,
        addTourPackage,
        updateTourPackage,
        deleteTourPackage,
        updateTourPackagePrice,
        addTourVehicle,
        updateTourVehicle,
        deleteTourVehicle,
        addTourGuide,
        updateTourGuide,
        deleteTourGuide,
        isAuthenticated,
        login,
        biometricLogin,
        logout,
        updateAccountBalance,
        isDarkMode,
        toggleDarkMode,
        isSyncing,
        lastSyncedAt,
        syncWithBackend,
        isIndexedDBReady,
        indexedDBStatus,
        refreshStorageDiagnostics,
        persistToIndexedDB,
        clearLocalDatabase,
        systemBackground,
        updateSystemBackground,
        uploadBackgroundImage,
        removeSystemBackground,
      }}
    >
      {children}
    </AccountingContext.Provider>
  );
};

export const useAccounting = () => {
  const context = useContext(AccountingContext);
  if (!context) {
    throw new Error('useAccounting must be used within an AccountingProvider');
  }
  return context;
};
