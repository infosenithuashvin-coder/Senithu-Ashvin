/**
 * IndexedDB Storage Engine for LedgerPulse PRO & Hansana Tours Accounting Software
 * Ensures 100% offline accessibility, unlimited local capacity (>50MB+ vs 5MB localStorage limit),
 * atomic transaction safety, and instant editing of all financial data, invoices, expenses,
 * contacts, ledger accounts, banking feeds, and tour operations without internet connection.
 */

import { 
  Invoice, 
  Expense, 
  BankTransaction, 
  Account, 
  Contact, 
  CompanySettings, 
  JournalEntry,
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
  JarvisSmartDevice
} from '../types/accounting';

export const DB_NAME = 'HansanaLedgerPulseDB_v2';
export const DB_VERSION = 2;

export const STORES = {
  INVOICES: 'invoices',
  EXPENSES: 'expenses',
  BANK_TRANSACTIONS: 'bankTransactions',
  ACCOUNTS: 'accounts',
  CONTACTS: 'contacts',
  JOURNAL_ENTRIES: 'journalEntries',
  TOUR_BOOKINGS: 'tourBookings',
  TOUR_PACKAGES: 'tourPackages',
  TOUR_VEHICLES: 'tourVehicles',
  TOUR_GUIDES: 'tourGuides',
  INVENTORY_ITEMS: 'inventoryItems',
  INVENTORY_MOVEMENTS: 'inventoryMovements',
  KEYVAL: 'keyval',
} as const;

export type StoreName = typeof STORES[keyof typeof STORES];

export interface CompleteAccountingState {
  company: CompanySettings;
  invoices: Invoice[];
  expenses: Expense[];
  bankTransactions: BankTransaction[];
  accounts: Account[];
  contacts: Contact[];
  journalEntries: JournalEntry[];
  tourBookings: TourBooking[];
  tourPackages: TourPackage[];
  tourVehicles: TourVehicle[];
  tourGuides: TourGuide[];
  paymentGateways: PaymentGatewayConfig[];
  gatewayTransactions: GatewayTransactionEvent[];
  categoryBudgets: Record<ExpenseCategory, number>;
  budgetAlertSettings: BudgetAlertSettings;
  budgetAlertLogs: BudgetAlertLog[];
  inventoryItems?: InventoryItem[];
  inventoryMovements?: InventoryMovement[];
  jarvisSchedule?: JarvisScheduleItem[];
  jarvisDevices?: JarvisSmartDevice[];
  lastSavedAt?: string;
}

export interface StorageDiagnostics {
  isSupported: boolean;
  isReady: boolean;
  totalRecords: number;
  invoicesCount: number;
  expensesCount: number;
  contactsCount: number;
  accountsCount: number;
  bookingsCount: number;
  storageEstimateMb: number;
  storageQuotaMb: number;
  isPersistent: boolean;
  lastPersistedAt: string | null;
}

let dbInstance: IDBDatabase | null = null;
let dbInitPromise: Promise<IDBDatabase> | null = null;

/**
 * Check if IndexedDB is available in the current environment
 */
export function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

/**
 * Open or initialize the IndexedDB database with all required object stores & indexes
 */
export function openAccountingDB(): Promise<IDBDatabase> {
  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }

  if (dbInitPromise) {
    return dbInitPromise;
  }

  dbInitPromise = new Promise((resolve, reject) => {
    if (!isIndexedDBAvailable()) {
      reject(new Error('IndexedDB is not supported in this runtime environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Invoices Store
      if (!db.objectStoreNames.contains(STORES.INVOICES)) {
        const store = db.createObjectStore(STORES.INVOICES, { keyPath: 'id' });
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('dueDate', 'dueDate', { unique: false });
        store.createIndex('clientId', 'clientId', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // Expenses Store
      if (!db.objectStoreNames.contains(STORES.EXPENSES)) {
        const store = db.createObjectStore(STORES.EXPENSES, { keyPath: 'id' });
        store.createIndex('category', 'category', { unique: false });
        store.createIndex('date', 'date', { unique: false });
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('accountCode', 'accountCode', { unique: false });
      }

      // Bank Transactions Store
      if (!db.objectStoreNames.contains(STORES.BANK_TRANSACTIONS)) {
        const store = db.createObjectStore(STORES.BANK_TRANSACTIONS, { keyPath: 'id' });
        store.createIndex('status', 'status', { unique: false });
        store.createIndex('date', 'date', { unique: false });
        store.createIndex('bankAccount', 'bankAccount', { unique: false });
      }

      // Accounts Store (keyed by account code, e.g., '1-1100')
      if (!db.objectStoreNames.contains(STORES.ACCOUNTS)) {
        const store = db.createObjectStore(STORES.ACCOUNTS, { keyPath: 'code' });
        store.createIndex('type', 'type', { unique: false });
        store.createIndex('name', 'name', { unique: false });
      }

      // Contacts Store
      if (!db.objectStoreNames.contains(STORES.CONTACTS)) {
        const store = db.createObjectStore(STORES.CONTACTS, { keyPath: 'id' });
        store.createIndex('type', 'type', { unique: false });
        store.createIndex('name', 'name', { unique: false });
      }

      // Journal Entries Store
      if (!db.objectStoreNames.contains(STORES.JOURNAL_ENTRIES)) {
        const store = db.createObjectStore(STORES.JOURNAL_ENTRIES, { keyPath: 'id' });
        store.createIndex('entryNumber', 'entryNumber', { unique: false });
        store.createIndex('date', 'date', { unique: false });
      }

      // Tour Bookings Store
      if (!db.objectStoreNames.contains(STORES.TOUR_BOOKINGS)) {
        const store = db.createObjectStore(STORES.TOUR_BOOKINGS, { keyPath: 'id' });
        store.createIndex('bookingNumber', 'bookingNumber', { unique: false });
        store.createIndex('status', 'status', { unique: false });
      }

      // Tour Packages Store
      if (!db.objectStoreNames.contains(STORES.TOUR_PACKAGES)) {
        db.createObjectStore(STORES.TOUR_PACKAGES, { keyPath: 'id' });
      }

      // Tour Vehicles Store
      if (!db.objectStoreNames.contains(STORES.TOUR_VEHICLES)) {
        db.createObjectStore(STORES.TOUR_VEHICLES, { keyPath: 'id' });
      }

      // Tour Guides Store
      if (!db.objectStoreNames.contains(STORES.TOUR_GUIDES)) {
        db.createObjectStore(STORES.TOUR_GUIDES, { keyPath: 'id' });
      }

      // Inventory Items Store
      if (!db.objectStoreNames.contains(STORES.INVENTORY_ITEMS)) {
        const itemStore = db.createObjectStore(STORES.INVENTORY_ITEMS, { keyPath: 'id' });
        itemStore.createIndex('sku', 'sku', { unique: false });
        itemStore.createIndex('category', 'category', { unique: false });
      }

      // Inventory Movements Store
      if (!db.objectStoreNames.contains(STORES.INVENTORY_MOVEMENTS)) {
        const movStore = db.createObjectStore(STORES.INVENTORY_MOVEMENTS, { keyPath: 'id' });
        movStore.createIndex('itemId', 'itemId', { unique: false });
        movStore.createIndex('timestamp', 'timestamp', { unique: false });
        movStore.createIndex('type', 'type', { unique: false });
      }

      // Key-Value Store for app settings, budgets, alerts, and metadata
      if (!db.objectStoreNames.contains(STORES.KEYVAL)) {
        db.createObjectStore(STORES.KEYVAL, { keyPath: 'key' });
      }
    };

    request.onsuccess = (event) => {
      dbInstance = (event.target as IDBOpenDBRequest).result;
      
      // Handle unexpected database close / version changes
      dbInstance.onversionchange = () => {
        dbInstance?.close();
        dbInstance = null;
        dbInitPromise = null;
      };
      
      // Request persistent storage if supported
      if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().catch(() => {});
      }

      resolve(dbInstance);
    };

    request.onerror = (event) => {
      dbInitPromise = null;
      reject((event.target as IDBOpenDBRequest).error);
    };
  });

  return dbInitPromise;
}

/**
 * Get all records from a given object store
 */
export async function getStoreCollection<T>(storeName: StoreName): Promise<T[]> {
  const db = await openAccountingDB();
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve((request.result as T[]) || []);
      request.onerror = () => reject(request.error);
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * Bulk save an entire collection into an object store inside an atomic readwrite transaction
 */
export async function saveStoreCollection<T>(storeName: StoreName, items: T[]): Promise<void> {
  const db = await openAccountingDB();
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);

      // Clear existing records in this store to prevent orphaned items
      store.clear();

      for (const item of items) {
        store.put(item);
      }

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error || new Error('Transaction aborted'));
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * Put a single item into an object store
 */
export async function putStoreItem<T>(storeName: StoreName, item: T): Promise<void> {
  const db = await openAccountingDB();
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      store.put(item);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * Delete a single item by key from an object store
 */
export async function deleteStoreItem(storeName: StoreName, key: IDBValidKey): Promise<void> {
  const db = await openAccountingDB();
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      store.delete(key);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * Save a value into the KEYVAL object store
 */
export async function setKeyVal<T>(key: string, value: T): Promise<void> {
  const db = await openAccountingDB();
  return new Promise((resolve, reject) => {
    try {
      const transaction = db.transaction(STORES.KEYVAL, 'readwrite');
      const store = transaction.objectStore(STORES.KEYVAL);
      store.put({ key, value, updatedAt: new Date().toISOString() });

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * Retrieve a value from the KEYVAL object store
 */
export async function getKeyVal<T>(key: string, defaultValue?: T): Promise<T | undefined> {
  try {
    const db = await openAccountingDB();
    return new Promise((resolve, reject) => {
      try {
        const transaction = db.transaction(STORES.KEYVAL, 'readonly');
        const store = transaction.objectStore(STORES.KEYVAL);
        const request = store.get(key);

        request.onsuccess = () => {
          if (request.result && request.result.value !== undefined) {
            resolve(request.result.value as T);
          } else {
            resolve(defaultValue);
          }
        };
        request.onerror = () => reject(request.error);
      } catch (e) {
        reject(e);
      }
    });
  } catch {
    return defaultValue;
  }
}

/**
 * Persist the entire accounting state to IndexedDB in parallel atomic transactions
 */
export async function saveEntireAccountingState(state: CompleteAccountingState): Promise<void> {
  const db = await openAccountingDB();
  const timestamp = new Date().toISOString();

  await Promise.all([
    saveStoreCollection(STORES.INVOICES, state.invoices),
    saveStoreCollection(STORES.EXPENSES, state.expenses),
    saveStoreCollection(STORES.BANK_TRANSACTIONS, state.bankTransactions),
    saveStoreCollection(STORES.ACCOUNTS, state.accounts),
    saveStoreCollection(STORES.CONTACTS, state.contacts),
    saveStoreCollection(STORES.JOURNAL_ENTRIES, state.journalEntries),
    saveStoreCollection(STORES.TOUR_BOOKINGS, state.tourBookings),
    saveStoreCollection(STORES.TOUR_PACKAGES, state.tourPackages),
    saveStoreCollection(STORES.TOUR_VEHICLES, state.tourVehicles),
    saveStoreCollection(STORES.TOUR_GUIDES, state.tourGuides),
    saveStoreCollection(STORES.INVENTORY_ITEMS, state.inventoryItems || []),
    saveStoreCollection(STORES.INVENTORY_MOVEMENTS, state.inventoryMovements || []),
    setKeyVal('company', state.company),
    setKeyVal('paymentGateways', state.paymentGateways),
    setKeyVal('gatewayTransactions', state.gatewayTransactions),
    setKeyVal('categoryBudgets', state.categoryBudgets),
    setKeyVal('budgetAlertSettings', state.budgetAlertSettings),
    setKeyVal('budgetAlertLogs', state.budgetAlertLogs),
    setKeyVal('jarvisSchedule', state.jarvisSchedule || []),
    setKeyVal('jarvisDevices', state.jarvisDevices || []),
    setKeyVal('lastPersistedAt', timestamp)
  ]);
}

/**
 * Load all accounting state from IndexedDB
 * Returns null if the database has not yet been populated
 */
export async function loadEntireAccountingState(): Promise<CompleteAccountingState | null> {
  try {
    const db = await openAccountingDB();

    // Check if invoices or accounts exist
    const [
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
      inventoryItems,
      inventoryMovements,
      company,
      paymentGateways,
      gatewayTransactions,
      categoryBudgets,
      budgetAlertSettings,
      budgetAlertLogs,
      jarvisSchedule,
      jarvisDevices,
      lastPersistedAt
    ] = await Promise.all([
      getStoreCollection<Invoice>(STORES.INVOICES),
      getStoreCollection<Expense>(STORES.EXPENSES),
      getStoreCollection<BankTransaction>(STORES.BANK_TRANSACTIONS),
      getStoreCollection<Account>(STORES.ACCOUNTS),
      getStoreCollection<Contact>(STORES.CONTACTS),
      getStoreCollection<JournalEntry>(STORES.JOURNAL_ENTRIES),
      getStoreCollection<TourBooking>(STORES.TOUR_BOOKINGS),
      getStoreCollection<TourPackage>(STORES.TOUR_PACKAGES),
      getStoreCollection<TourVehicle>(STORES.TOUR_VEHICLES),
      getStoreCollection<TourGuide>(STORES.TOUR_GUIDES),
      getStoreCollection<InventoryItem>(STORES.INVENTORY_ITEMS),
      getStoreCollection<InventoryMovement>(STORES.INVENTORY_MOVEMENTS),
      getKeyVal<CompanySettings>('company'),
      getKeyVal<PaymentGatewayConfig[]>('paymentGateways'),
      getKeyVal<GatewayTransactionEvent[]>('gatewayTransactions'),
      getKeyVal<Record<ExpenseCategory, number>>('categoryBudgets'),
      getKeyVal<BudgetAlertSettings>('budgetAlertSettings'),
      getKeyVal<BudgetAlertLog[]>('budgetAlertLogs'),
      getKeyVal<JarvisScheduleItem[]>('jarvisSchedule'),
      getKeyVal<JarvisSmartDevice[]>('jarvisDevices'),
      getKeyVal<string>('lastPersistedAt')
    ]);

    // If completely empty, return null to allow initial data seeding
    if (invoices.length === 0 && expenses.length === 0 && accounts.length === 0 && !company) {
      return null;
    }

    return {
      company: company as CompanySettings,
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
      inventoryItems: inventoryItems || [],
      inventoryMovements: inventoryMovements || [],
      paymentGateways: paymentGateways || [],
      gatewayTransactions: gatewayTransactions || [],
      categoryBudgets: categoryBudgets || ({} as any),
      budgetAlertSettings: budgetAlertSettings || ({} as any),
      budgetAlertLogs: budgetAlertLogs || [],
      jarvisSchedule: jarvisSchedule || [],
      jarvisDevices: jarvisDevices || [],
      lastSavedAt: lastPersistedAt || undefined
    };
  } catch (error) {
    console.warn('Failed to load accounting state from IndexedDB:', error);
    return null;
  }
}

/**
 * Clear all records in all IndexedDB stores
 */
export async function clearEntireDatabase(): Promise<void> {
  const db = await openAccountingDB();
  const allStoreNames: StoreName[] = [
    STORES.INVOICES,
    STORES.EXPENSES,
    STORES.BANK_TRANSACTIONS,
    STORES.ACCOUNTS,
    STORES.CONTACTS,
    STORES.JOURNAL_ENTRIES,
    STORES.TOUR_BOOKINGS,
    STORES.TOUR_PACKAGES,
    STORES.TOUR_VEHICLES,
    STORES.TOUR_GUIDES,
    STORES.INVENTORY_ITEMS,
    STORES.INVENTORY_MOVEMENTS,
    STORES.KEYVAL,
  ];

  await Promise.all(
    allStoreNames.map(
      (name) =>
        new Promise<void>((resolve, reject) => {
          try {
            const tx = db.transaction(name, 'readwrite');
            tx.objectStore(name).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          } catch (e) {
            reject(e);
          }
        })
    )
  );
}

/**
 * Get comprehensive diagnostics on IndexedDB health, record counts, and storage usage
 */
export async function getStorageDiagnostics(): Promise<StorageDiagnostics> {
  const isSupported = isIndexedDBAvailable();
  if (!isSupported) {
    return {
      isSupported: false,
      isReady: false,
      totalRecords: 0,
      invoicesCount: 0,
      expensesCount: 0,
      contactsCount: 0,
      accountsCount: 0,
      bookingsCount: 0,
      storageEstimateMb: 0,
      storageQuotaMb: 0,
      isPersistent: false,
      lastPersistedAt: null,
    };
  }

  try {
    const db = await openAccountingDB();
    const countStore = (name: StoreName): Promise<number> => {
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(name, 'readonly');
          const req = tx.objectStore(name).count();
          req.onsuccess = () => resolve(req.result || 0);
          req.onerror = () => resolve(0);
        } catch {
          resolve(0);
        }
      });
    };

    const [
      invoicesCount,
      expensesCount,
      bankTxCount,
      accountsCount,
      contactsCount,
      journalsCount,
      bookingsCount,
      packagesCount,
      vehiclesCount,
      guidesCount,
      lastPersistedAt,
    ] = await Promise.all([
      countStore(STORES.INVOICES),
      countStore(STORES.EXPENSES),
      countStore(STORES.BANK_TRANSACTIONS),
      countStore(STORES.ACCOUNTS),
      countStore(STORES.CONTACTS),
      countStore(STORES.JOURNAL_ENTRIES),
      countStore(STORES.TOUR_BOOKINGS),
      countStore(STORES.TOUR_PACKAGES),
      countStore(STORES.TOUR_VEHICLES),
      countStore(STORES.TOUR_GUIDES),
      getKeyVal<string>('lastPersistedAt'),
    ]);

    const totalRecords =
      invoicesCount +
      expensesCount +
      bankTxCount +
      accountsCount +
      contactsCount +
      journalsCount +
      bookingsCount +
      packagesCount +
      vehiclesCount +
      guidesCount;

    let storageEstimateMb = 0;
    let storageQuotaMb = 0;
    let isPersistent = false;

    if (typeof navigator !== 'undefined' && navigator.storage) {
      if (navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        storageEstimateMb = +(((est.usage || 0) / (1024 * 1024)).toFixed(2));
        storageQuotaMb = +(((est.quota || 0) / (1024 * 1024)).toFixed(0));
      }
      if (navigator.storage.persisted) {
        isPersistent = await navigator.storage.persisted();
      }
    }

    return {
      isSupported: true,
      isReady: true,
      totalRecords,
      invoicesCount,
      expensesCount,
      contactsCount,
      accountsCount,
      bookingsCount,
      storageEstimateMb,
      storageQuotaMb,
      isPersistent,
      lastPersistedAt: lastPersistedAt || null,
    };
  } catch (error) {
    console.warn('Failed to retrieve IndexedDB diagnostics:', error);
    return {
      isSupported: true,
      isReady: false,
      totalRecords: 0,
      invoicesCount: 0,
      expensesCount: 0,
      contactsCount: 0,
      accountsCount: 0,
      bookingsCount: 0,
      storageEstimateMb: 0,
      storageQuotaMb: 0,
      isPersistent: false,
      lastPersistedAt: null,
    };
  }
}
