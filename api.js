/**
 * SmartBus Route - API Client
 * Handles all backend API communication with retry & offline support
 */

class APIClient {
    constructor() {
        this.token = localStorage.getItem(CONFIG.AUTH_TOKEN_KEY);
        this.retryAttempts = 3;
        this.retryDelay = 1000;
    }

    /**
     * Set authentication token
     */
    setToken(token) {
        this.token = token;
        localStorage.setItem(CONFIG.AUTH_TOKEN_KEY, token);
    }

    /**
     * Clear authentication token
     */
    clearToken() {
        this.token = null;
        localStorage.removeItem(CONFIG.AUTH_TOKEN_KEY);
    }

    /**
     * Login to the system
     */
    async login(email, password, role) {
        const body = { email, password, role };
        const response = await this._request('POST', '/auth/login', body);

        if (response.token) {
            this.setToken(response.token);
            localStorage.setItem(CONFIG.USER_ROLE_KEY, role);
            localStorage.setItem(CONFIG.USER_ID_KEY, response.user_id);
            localStorage.setItem(CONFIG.SCHOOL_ID_KEY, response.school_id);
        }

        return response;
    }

    /**
     * Get current routes
     */
    async getRoutes() {
        return this._request('GET', '/routes');
    }

    /**
     * Get specific route details
     */
    async getRoute(routeId) {
        return this._request('GET', `/routes/${routeId}`);
    }

    /**
     * Optimize a route
     */
    async optimizeRoute(routeId) {
        return this._request('POST', `/routes/${routeId}/optimize`, {});
    }

    /**
     * Update route status
     */
    async updateRouteStatus(routeId, status) {
        return this._request('PATCH', `/routes/${routeId}`, { status });
    }

    /**
     * Get students for a route
     */
    async getStudents(routeId = null) {
        const endpoint = routeId ? `/students?route_id=${routeId}` : '/students';
        return this._request('GET', endpoint);
    }

    /**
     * Get students near location (geofencing)
     */
    async getNearbyStudents(latitude, longitude, radiusMeters = CONFIG.GEOFENCE_RADIUS) {
        return this._request('POST', '/students/nearby', {
            latitude,
            longitude,
            radius_meters: radiusMeters,
        });
    }

    /**
     * Record a transaction (BOARDED, NO_SHOW, SKIPPED)
     */
    async recordTransaction(studentId, type, metadata = {}) {
        return this._request('POST', '/transactions', {
            student_id: studentId,
            type,
            timestamp: Date.now(),
            ...metadata,
        });
    }

    /**
     * Sync offline transactions
     */
    async syncTransactions(transactions) {
        return this._request('POST', '/transactions/sync', {
            transactions,
        });
    }

    /**
     * Get transaction ledger
     */
    async getTransactionLedger(routeId = null, limit = 100) {
        const endpoint = routeId
            ? `/ledger?route_id=${routeId}&limit=${limit}`
            : `/ledger?limit=${limit}`;
        return this._request('GET', endpoint);
    }

    /**
     * Report GPS position (telemetry)
     */
    async reportPosition(latitude, longitude, accuracy, speed = null) {
        return this._request('POST', '/telemetry/position', {
            latitude,
            longitude,
            accuracy,
            speed,
            timestamp: Date.now(),
        });
    }

    /**
     * Batch report GPS positions
     */
    async reportPositions(positions) {
        return this._request('POST', '/telemetry/positions', {
            positions,
        });
    }

    /**
     * Get analytics data
     */
    async getAnalytics(filters = {}) {
        const params = new URLSearchParams(filters);
        return this._request('GET', `/analytics?${params.toString()}`);
    }

    /**
     * Get route costs (terrain-weighted)
     */
    async getRouteCosts(routeId = null) {
        const endpoint = routeId ? `/routes/${routeId}/costs` : '/routes/costs';
        return this._request('GET', endpoint);
    }

    /**
     * Check system health
     */
    async health() {
        try {
            return await this._request('GET', '/health');
        } catch (error) {
            return { status: 'disconnected', error: error.message };
        }
    }

    /**
     * Private: Make HTTP request with retry logic
     */
    async _request(method, endpoint, body = null, attempt = 0) {
        try {
            const url = CONFIG.API_BASE_URL + endpoint;
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                },
                timeout: CONFIG.API_TIMEOUT,
            };

            // Add auth token if available
            if (this.token) {
                options.headers['Authorization'] = `Bearer ${this.token}`;
            }

            // Add request body
            if (body) {
                options.body = JSON.stringify(body);
            }

            const response = await fetch(url, options);

            // Handle authentication errors
            if (response.status === 401) {
                this.clearToken();
                throw new Error('Authentication failed. Please log in again.');
            }

            // Handle other HTTP errors
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            // Retry on network errors (but not on client errors)
            if (attempt < this.retryAttempts && this._isNetworkError(error)) {
                console.warn(`Request failed, retrying (${attempt + 1}/${this.retryAttempts}):`, error);
                await this._sleep(this.retryDelay * Math.pow(2, attempt));
                return this._request(method, endpoint, body, attempt + 1);
            }

            console.error('API request failed:', error);
            throw error;
        }
    }

    /**
     * Private: Check if error is network-related
     */
    _isNetworkError(error) {
        return error instanceof TypeError && error.message.includes('fetch');
    }

    /**
     * Private: Sleep utility
     */
    _sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}

// Initialize global API client
const api = new APIClient();
