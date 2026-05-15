/**
 * SmartBus Route - Offline Database Management
 * IndexedDB wrapper for offline transaction ledger
 */

class OfflineDB {
    constructor() {
        this.db = null;
        this.initialized = false;
    }

    /**
     * Initialize IndexedDB
     */
    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(CONFIG.DB_NAME, CONFIG.DB_VERSION);

            request.onerror = () => {
                console.error('IndexedDB initialization failed:', request.error);
                reject(request.error);
            };

            request.onsuccess = () => {
                this.db = request.result;
                this.initialized = true;
                console.log('IndexedDB initialized');
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Create transactions table
                if (!db.objectStoreNames.contains('transactions')) {
                    const transStore = db.createObjectStore('transactions', {
                        keyPath: 'id',
                        autoIncrement: true,
                    });
                    transStore.createIndex('timestamp', 'timestamp', { unique: false });
                    transStore.createIndex('status', 'status', { unique: false });
                    transStore.createIndex('student_id', 'student_id', { unique: false });
                }

                // Create GPS positions table
                if (!db.objectStoreNames.contains('positions')) {
                    const posStore = db.createObjectStore('positions', {
                        keyPath: 'id',
                        autoIncrement: true,
                    });
                    posStore.createIndex('timestamp', 'timestamp', { unique: false });
                    posStore.createIndex('status', 'status', { unique: false });
                }

                // Create local cache table
                if (!db.objectStoreNames.contains('cache')) {
                    const cacheStore = db.createObjectStore('cache', {
                        keyPath: 'key',
                    });
                }

                console.log('IndexedDB schema created');
            };
        });
    }

    /**
     * Record a transaction (BOARDED, NO_SHOW, SKIPPED)
     */
    async recordTransaction(studentId, type, metadata = {}) {
        const transaction = {
            student_id: studentId,
            type,
            status: navigator.onLine ? 'SYNCED' : 'PENDING',
            timestamp: Date.now(),
            device_id: this._getDeviceId(),
            ...metadata,
        };

        return this._addToStore('transactions', transaction);
    }

    /**
     * Record GPS position
     */
    async recordPosition(latitude, longitude, accuracy) {
        const position = {
            latitude,
            longitude,
            accuracy,
            timestamp: Date.now(),
            status: navigator.onLine ? 'SYNCED' : 'PENDING',
        };

        return this._addToStore('positions', position);
    }

    /**
     * Get all pending transactions
     */
    async getPendingTransactions() {
        return new Promise((resolve, reject) => {
            const store = this.db
                .transaction('transactions', 'readonly')
                .objectStore('transactions');
            const index = store.index('status');
            const request = index.getAll('PENDING');

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    }

    /**
     * Mark transactions as synced
     */
    async markTransactionsSynced(transactionIds) {
        const store = this.db.transaction('transactions', 'readwrite').objectStore('transactions');

        for (const id of transactionIds) {
            const request = store.get(id);
            request.onsuccess = () => {
                const trans = request.result;
                if (trans) {
                    trans.status = 'SYNCED';
                    store.put(trans);
                }
            };
        }

        return true;
    }

    /**
     * Get all positions since timestamp
     */
    async getPositionsSince(timestamp) {
        return new Promise((resolve, reject) => {
            const store = this.db.transaction('positions', 'readonly').objectStore('positions');
            const index = store.index('timestamp');
            const range = IDBKeyRange.lowerBound(timestamp);
            const request = index.getAll(range);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    }

    /**
     * Cache data locally
     */
    async setCache(key, value, ttl = 3600000) {
        // ttl in milliseconds (default 1 hour)
        const cacheEntry = {
            key,
            value,
            expires_at: Date.now() + ttl,
        };

        return this._addToStore('cache', cacheEntry);
    }

    /**
     * Get cached data
     */
    async getCache(key) {
        return new Promise((resolve, reject) => {
            const store = this.db.transaction('cache', 'readonly').objectStore('cache');
            const request = store.get(key);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                const result = request.result;
                if (result && result.expires_at > Date.now()) {
                    resolve(result.value);
                } else {
                    resolve(null);
                }
            };
        });
    }

    /**
     * Clear all data
     */
    async clear() {
        const stores = ['transactions', 'positions', 'cache'];

        for (const store of stores) {
            await new Promise((resolve, reject) => {
                const request = this.db.transaction(store, 'readwrite').objectStore(store).clear();
                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve();
            });
        }

        console.log('IndexedDB cleared');
    }

    /**
     * Get transaction stats
     */
    async getStats() {
        const transactions = await this._countByStatus('transactions');
        const positions = await this._countByStatus('positions');

        return {
            transactions,
            positions,
        };
    }

    /**
     * Private: Add item to store
     */
    _addToStore(storeName, item) {
        return new Promise((resolve, reject) => {
            const store = this.db.transaction(storeName, 'readwrite').objectStore(storeName);
            const request = store.add(item);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    }

    /**
     * Private: Count items by status
     */
    _countByStatus(storeName) {
        return new Promise((resolve, reject) => {
            const store = this.db.transaction(storeName, 'readonly').objectStore(storeName);
            const request = store.getAll();

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                const items = request.result;
                const counts = {
                    PENDING: 0,
                    SYNCED: 0,
                    FAILED: 0,
                };

                items.forEach((item) => {
                    if (item.status in counts) {
                        counts[item.status]++;
                    }
                });

                resolve(counts);
            };
        });
    }

    /**
     * Private: Generate device ID
     */
    _getDeviceId() {
        let deviceId = localStorage.getItem('device_id');
        if (!deviceId) {
            deviceId = 'device_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('device_id', deviceId);
        }
        return deviceId;
    }
}

// Initialize global database instance
const db = new OfflineDB();
