/**
 * SmartBus Route - Main Application Logic
 * Handles UI interactions, state management, and data flow
 */

class SmartBusApp {
    constructor() {
        this.currentUser = null;
        this.currentRoute = null;
        this.currentStudents = [];
        this.pendingTransactions = [];
        this.isOnline = navigator.onLine;
        this.gpsWatcher = null;
        this.lastGpsPosition = null;
        this.initialized = false;
    }

    /**
     * Initialize the application
     */
    async init() {
        try {
            // Initialize offline database
            await db.init();

            // Setup event listeners
            this._setupEventListeners();
            this._setupNetworkListeners();

            // Check if user is already logged in
            const token = localStorage.getItem(CONFIG.AUTH_TOKEN_KEY);
            const role = localStorage.getItem(CONFIG.USER_ROLE_KEY);

            if (token && role) {
                await this._loadUserSession(role);
            } else {
                this._showScreen('login-screen');
            }

            this.initialized = true;
            console.log('SmartBus App initialized');
        } catch (error) {
            console.error('App initialization failed:', error);
            this._showNotification('Failed to initialize app: ' + error.message, 'error');
        }
    }

    /**
     * Private: Setup event listeners
     */
    _setupEventListeners() {
        // Login form
        document.getElementById('login-form').addEventListener('submit', (e) =>
            this._handleLogin(e)
        );

        // Logout button
        document.getElementById('logout-btn').addEventListener('click', () => this._handleLogout());

        // Navigation tabs
        document.querySelectorAll('.nav-tab').forEach((tab) => {
            tab.addEventListener('click', (e) => this._handleTabChange(e));
        });

        // Driver interface
        document.getElementById('start-route-btn').addEventListener('click', () =>
            this._startRoute()
        );
        document.getElementById('end-route-btn').addEventListener('click', () => this._endRoute());
        document.getElementById('manual-sync-btn').addEventListener('click', () =>
            this._manualSync()
        );

        // Transaction buttons
        document.querySelectorAll('[data-transaction]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const type = e.target.dataset.transaction;
                this._handleTransaction(type);
            });
        });

        // Admin interface
        document.getElementById('optimize-route-btn').addEventListener('click', () =>
            this._optimizeRoute()
        );
        document.getElementById('student-search').addEventListener('input', (e) =>
            this._filterStudents(e.target.value)
        );
    }

    /**
     * Private: Setup network listeners
     */
    _setupNetworkListeners() {
        window.addEventListener('online', () => {
            this.isOnline = true;
            this._updateOfflineIndicator();
            this._showNotification('Back online', 'success');
            this._autoSync();
        });

        window.addEventListener('offline', () => {
            this.isOnline = false;
            this._updateOfflineIndicator();
            this._showNotification('Offline mode enabled', 'warning');
        });
    }

    /**
     * Handle login
     */
    async _handleLogin(e) {
        e.preventDefault();

        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const role = document.getElementById('role').value;

        try {
            // Demo: Accept any credentials
            const response = await api.login(email, password, role);
            this.currentUser = {
                id: response.user_id || 'user_' + Math.random().toString(36).substr(2, 9),
                name: email.split('@')[0],
                role,
                email,
            };

            this._showNotification(`Logged in as ${this.currentUser.name}`, 'success');
            this._loadUserSession(role);
        } catch (error) {
            console.log('Login error (demo mode, using mock token)', error);
            // Demo fallback
            this.currentUser = {
                id: 'user_' + Math.random().toString(36).substr(2, 9),
                name: email.split('@')[0],
                role,
                email,
            };
            api.setToken('mock_token_' + Date.now());
            localStorage.setItem(CONFIG.USER_ROLE_KEY, role);
            this._showNotification(`Logged in as ${this.currentUser.name} (demo)`, 'success');
            this._loadUserSession(role);
        }
    }

    /**
     * Handle logout
     */
    async _handleLogout() {
        try {
            // Stop GPS tracking
            if (this.gpsWatcher) {
                navigator.geolocation.clearWatch(this.gpsWatcher);
                this.gpsWatcher = null;
            }

            // Clear auth
            api.clearToken();
            localStorage.removeItem(CONFIG.USER_ROLE_KEY);
            this.currentUser = null;

            this._showScreen('login-screen');
            this._showNotification('Logged out successfully', 'success');
        } catch (error) {
            console.error('Logout failed:', error);
        }
    }

    /**
     * Load user session
     */
    async _loadUserSession(role) {
        try {
            // Update header
            const userName = this.currentUser?.name || 'User';
            document.getElementById('user-name').textContent = userName;

            if (role === CONFIG.ROLES.DRIVER) {
                await this._loadDriverInterface();
                this._showScreen('driver-screen');
            } else if (role === CONFIG.ROLES.ADMIN) {
                await this._loadAdminInterface();
                this._showScreen('admin-screen');
            }

            // Auto-sync if online
            if (this.isOnline) {
                this._autoSync();
            }

            // Update offline indicator
            this._updateOfflineIndicator();
        } catch (error) {
            console.error('Failed to load user session:', error);
            this._showNotification('Failed to load interface', 'error');
        }
    }

    /**
     * Load driver interface
     */
    async _loadDriverInterface() {
        try {
            // Load routes (demo data)
            const routes = CONFIG.DEMO_ROUTES;
            this.currentRoute = routes[0];

            // Populate route information
            document.getElementById('route-name').textContent = this.currentRoute.name;
            document.getElementById('route-distance').textContent =
                this.currentRoute.distance + ' km';
            document.getElementById('route-cost').textContent = this.currentRoute.terrain_cost;
            document.getElementById('student-count').textContent =
                this.currentRoute.students_count;

            // Load students
            this.currentStudents = CONFIG.DEMO_STUDENTS.filter(
                (s) => s.route_id === this.currentRoute.id
            );
            this._renderStudents();

            // Load pending transactions
            await this._loadPendingTransactions();

            // Start GPS tracking
            this._startGPSTracking();

            console.log('Driver interface loaded');
        } catch (error) {
            console.error('Failed to load driver interface:', error);
        }
    }

    /**
     * Load admin interface
     */
    async _loadAdminInterface() {
        try {
            // Load routes
            const routes = CONFIG.DEMO_ROUTES;
            this._renderRoutes(routes);

            // Populate route select
            const routeSelect = document.getElementById('route-select');
            routeSelect.innerHTML = '<option value="">All Routes</option>';
            routes.forEach((route) => {
                const option = document.createElement('option');
                option.value = route.id;
                option.textContent = route.name;
                routeSelect.appendChild(option);
            });

            // Load students
            this._renderAdminStudents(CONFIG.DEMO_STUDENTS);

            // Load analytics
            this._loadAnalytics();

            console.log('Admin interface loaded');
        } catch (error) {
            console.error('Failed to load admin interface:', error);
        }
    }

    /**
     * Start route
     */
    async _startRoute() {
        try {
            document.getElementById('start-route-btn').style.display = 'none';
            document.getElementById('end-route-btn').style.display = 'inline-block';
            document.getElementById('route-status').textContent = 'Active';
            document.getElementById('route-status').className = 'status active';

            this._showNotification(`Route ${this.currentRoute.name} started`, 'success');
        } catch (error) {
            console.error('Failed to start route:', error);
        }
    }

    /**
     * End route
     */
    async _endRoute() {
        try {
            document.getElementById('start-route-btn').style.display = 'inline-block';
            document.getElementById('end-route-btn').style.display = 'none';
            document.getElementById('route-status').textContent = 'Inactive';
            document.getElementById('route-status').className = 'status inactive';

            // Sync all transactions
            await this._autoSync();

            this._showNotification('Route ended and transactions synced', 'success');
        } catch (error) {
            console.error('Failed to end route:', error);
        }
    }

    /**
     * Handle transaction
     */
    async _handleTransaction(type) {
        const studentSelect = document.getElementById('student-select');
        const studentId = studentSelect.value;

        if (!studentId) {
            this._showNotification('Please select a student', 'warning');
            return;
        }

        try {
            // Record in offline database
            await db.recordTransaction(studentId, type);

            // If online, sync immediately
            if (this.isOnline) {
                await api.recordTransaction(studentId, type);
            }

            const student = this.currentStudents.find((s) => s.id === studentId);
            this._showNotification(`${type}: ${student?.name || studentId}`, 'success');

            // Reload pending transactions
            await this._loadPendingTransactions();

            // Reset select
            studentSelect.value = '';
        } catch (error) {
            console.error('Failed to record transaction:', error);
            this._showNotification('Failed to record transaction', 'error');
        }
    }

    /**
     * Load pending transactions
     */
    async _loadPendingTransactions() {
        try {
            const pending = await db.getPendingTransactions();
            this.pendingTransactions = pending;

            // Update UI
            const container = document.getElementById('pending-transactions');
            if (pending.length === 0) {
                container.innerHTML = '<p class="empty-state">No pending transactions</p>';
            } else {
                container.innerHTML = pending
                    .map(
                        (trans) => `
                    <div class="transaction-item">
                        <div class="transaction-item-info">
                            <strong>${trans.type}</strong>
                            <small>Student: ${trans.student_id}</small>
                            <small>${new Date(trans.timestamp).toLocaleString()}</small>
                        </div>
                        <span class="status">${trans.status}</span>
                    </div>
                `
                    )
                    .join('');
            }

            // Update sync stats
            const stats = await db.getStats();
            document.getElementById('pending-count').textContent = stats.transactions.PENDING;
            document.getElementById('synced-count').textContent = stats.transactions.SYNCED;
        } catch (error) {
            console.error('Failed to load pending transactions:', error);
        }
    }

    /**
     * Manual sync
     */
    async _manualSync() {
        try {
            await this._autoSync();
            this._showNotification('Sync completed', 'success');
        } catch (error) {
            console.error('Sync failed:', error);
            this._showNotification('Sync failed: ' + error.message, 'error');
        }
    }

    /**
     * Auto sync (internal)
     */
    async _autoSync() {
        if (!this.isOnline) {
            return;
        }

        try {
            const pending = await db.getPendingTransactions();
            if (pending.length > 0) {
                await api.syncTransactions(pending);
                await db.markTransactionsSynced(pending.map((t) => t.id));
                await this._loadPendingTransactions();
            }
        } catch (error) {
            console.error('Auto sync failed:', error);
        }
    }

    /**
     * Start GPS tracking
     */
    _startGPSTracking() {
        if (!navigator.geolocation) {
            console.warn('Geolocation not supported');
            return;
        }

        const options = {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0,
        };

        this.gpsWatcher = navigator.geolocation.watchPosition(
            (position) => this._handleGPSUpdate(position),
            (error) => console.error('GPS error:', error),
            options
        );

        console.log('GPS tracking started');
    }

    /**
     * Handle GPS update
     */
    async _handleGPSUpdate(position) {
        const { latitude, longitude, accuracy } = position.coords;

        // Check if moved significantly (5m or 10s)
        if (this.lastGpsPosition) {
            const distance = this._haversineDistance(
                this.lastGpsPosition.latitude,
                this.lastGpsPosition.longitude,
                latitude,
                longitude
            );

            const timeDiff = Date.now() - this.lastGpsPosition.timestamp;

            if (
                distance < CONFIG.TELEMETRY_DISTANCE_THRESHOLD &&
                timeDiff < CONFIG.TELEMETRY_TIME_THRESHOLD
            ) {
                return; // Skip this update
            }
        }

        this.lastGpsPosition = { latitude, longitude, accuracy, timestamp: Date.now() };

        // Record locally
        await db.recordPosition(latitude, longitude, accuracy);

        // Report if online
        if (this.isOnline) {
            try {
                await api.reportPosition(latitude, longitude, accuracy);
            } catch (error) {
                console.warn('Failed to report position:', error);
            }
        }
    }

    /**
     * Render students for driver
     */
    _renderStudents() {
        const select = document.getElementById('student-select');
        select.innerHTML = '<option value="">Select a student</option>';

        this.currentStudents.forEach((student) => {
            const option = document.createElement('option');
            option.value = student.id;
            option.textContent = `${student.name} (${student.location})`;
            select.appendChild(option);
        });

        // Render nearby students
        const nearbyContainer = document.getElementById('nearby-students');
        const nearbyStudents = this.currentStudents.slice(0, 3); // First 3 as "nearby"
        nearbyContainer.innerHTML = nearbyStudents
            .map(
                (student) => `
            <div class="student-item">
                <div class="student-item-info">
                    <strong>${student.name}</strong>
                    <small>📍 ${student.location}</small>
                    <small>Fee: ${student.bursar_status}</small>
                </div>
                <span class="status">${student.bursar_status === 'PAID' ? '✓' : '✗'}</span>
            </div>
        `
            )
            .join('');

        // Render all students
        const allContainer = document.getElementById('all-students');
        allContainer.innerHTML = this.currentStudents
            .map(
                (student) => `
            <div class="student-item">
                <div class="student-item-info">
                    <strong>${student.name}</strong>
                    <small>📍 ${student.location}</small>
                    <small>📞 ${student.phone}</small>
                </div>
                <span class="status">${student.bursar_status === 'PAID' ? '✓ Paid' : '✗ ' + student.bursar_status}</span>
            </div>
        `
            )
            .join('');
    }

    /**
     * Render routes for admin
     */
    _renderRoutes(routes) {
        const container = document.getElementById('routes-list');
        container.innerHTML = routes
            .map(
                (route) => `
            <div class="route-item">
                <div class="route-item-info">
                    <strong>${route.name}</strong>
                    <small>Distance: ${route.distance} km</small>
                    <small>Students: ${route.students_count}</small>
                </div>
                <div>
                    <span class="status">${route.status}</span>
                    <span>Cost: ${route.terrain_cost}</span>
                </div>
            </div>
        `
            )
            .join('');
    }

    /**
     * Render admin students
     */
    _renderAdminStudents(students) {
        const container = document.getElementById('admin-students-list');
        container.innerHTML = students
            .map(
                (student) => `
            <div class="student-item">
                <div class="student-item-info">
                    <strong>${student.name}</strong>
                    <small>📍 ${student.location}</small>
                    <small>Fee Status: ${student.bursar_status}</small>
                </div>
                <span class="status">${student.bursar_status}</span>
            </div>
        `
            )
            .join('');
    }

    /**
     * Filter students
     */
    _filterStudents(query) {
        const filtered = CONFIG.DEMO_STUDENTS.filter(
            (s) =>
                s.name.toLowerCase().includes(query.toLowerCase()) ||
                s.location.toLowerCase().includes(query.toLowerCase())
        );
        this._renderAdminStudents(filtered);
    }

    /**
     * Optimize route
     */
    async _optimizeRoute() {
        try {
            this._showNotification('Optimizing route...', 'info');
            // Simulate optimization
            setTimeout(() => {
                this._showNotification('Route optimized successfully', 'success');
            }, 2000);
        } catch (error) {
            console.error('Route optimization failed:', error);
            this._showNotification('Optimization failed', 'error');
        }
    }

    /**
     * Load analytics
     */
    async _loadAnalytics() {
        try {
            const stats = {
                total_routes: CONFIG.DEMO_ROUTES.length,
                active_routes: CONFIG.DEMO_ROUTES.filter((r) => r.status === 'active').length,
                total_students: CONFIG.DEMO_STUDENTS.length,
                avg_cost:
                    (CONFIG.DEMO_ROUTES.reduce((sum, r) => sum + r.terrain_cost, 0) /
                        CONFIG.DEMO_ROUTES.length)
                        .toFixed(2),
            };

            document.getElementById('total-routes').textContent = stats.total_routes;
            document.getElementById('active-routes').textContent = stats.active_routes;
            document.getElementById('total-students-stat').textContent = stats.total_students;
            document.getElementById('avg-cost').textContent = stats.avg_cost;
        } catch (error) {
            console.error('Failed to load analytics:', error);
        }
    }

    /**
     * Handle tab changes
     */
    _handleTabChange(e) {
        const tabName = e.target.dataset.tab;

        // Update active tab button
        document.querySelectorAll('.nav-tab').forEach((tab) => tab.classList.remove('active'));
        e.target.classList.add('active');

        // Update active tab content
        document.querySelectorAll('.tab-content').forEach((content) => {
            content.classList.remove('active');
        });
        const tabId = tabName + '-tab';
        const tab = document.getElementById(tabId);
        if (tab) {
            tab.classList.add('active');
        }
    }

    /**
     * Show screen
     */
    _showScreen(screenName) {
        document.querySelectorAll('.screen').forEach((screen) => screen.classList.remove('active'));
        document.getElementById(screenName).classList.add('active');
    }

    /**
     * Show notification
     */
    _showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification show ${type}`;

        setTimeout(() => {
            notification.classList.remove('show');
        }, CONFIG.NOTIFICATION_TIMEOUT);
    }

    /**
     * Update offline indicator
     */
    _updateOfflineIndicator() {
        const indicator = document.getElementById('offline-indicator');
        if (this.isOnline) {
            indicator.style.display = 'none';
        } else {
            indicator.style.display = 'block';
        }
    }

    /**
     * Haversine distance calculation
     */
    _haversineDistance(lat1, lon1, lat2, lon2) {
        const R = 6371000; // Earth's radius in meters
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLon = ((lon2 - lon1) * Math.PI) / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos((lat1 * Math.PI) / 180) *
                Math.cos((lat2 * Math.PI) / 180) *
                Math.sin(dLon / 2) *
                Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new SmartBusApp();
    app.init();
    window.app = app; // For debugging
});
