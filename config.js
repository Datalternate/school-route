/**
 * SmartBus Route - Configuration
 * Centralized configuration for the web application
 */

const CONFIG = {
    // API Configuration
    API_BASE_URL: process.env.API_URL || 'http://localhost:3000/api',
    API_TIMEOUT: 10000,
    
    // Authentication
    AUTH_TOKEN_KEY: 'smartbus_auth_token',
    USER_ROLE_KEY: 'smartbus_user_role',
    USER_ID_KEY: 'smartbus_user_id',
    SCHOOL_ID_KEY: 'smartbus_school_id',
    
    // Database
    DB_NAME: 'smartbus_offline',
    DB_VERSION: 1,
    
    // GPS & Geofencing
    GPS_ACCURACY_THRESHOLD: 10, // meters
    GPS_UPDATE_INTERVAL: 10000, // milliseconds
    TELEMETRY_DISTANCE_THRESHOLD: 5, // meters
    TELEMETRY_TIME_THRESHOLD: 10000, // milliseconds
    GEOFENCE_RADIUS: 15, // meters
    
    // Route Management
    MAX_STUDENTS_PER_ROUTE: 50,
    ROUTE_OPTIMIZATION_INTERVAL: 60000, // milliseconds
    
    // Terrain Cost Multipliers
    TERRAIN_COSTS: {
        TARMAC: 1.0,
        PAVED_CHUNKS: 1.4,
        MURRAM_GOOD: 1.8,
        EARTH_ROUGH: 2.5,
    },
    
    // Transaction Types
    TRANSACTION_TYPES: {
        BOARDED: 'BOARDED',
        NO_SHOW: 'NO_SHOW',
        SKIPPED: 'SKIPPED',
        ROUTE_UPDATED: 'ROUTE_UPDATED',
    },
    
    // Transaction States
    TRANSACTION_STATES: {
        PENDING: 'PENDING',
        SYNCED: 'SYNCED',
        FAILED: 'FAILED',
    },
    
    // UI Configuration
    NOTIFICATION_TIMEOUT: 5000,
    DEBOUNCE_DELAY: 300,
    
    // Roles
    ROLES: {
        DRIVER: 'driver',
        ADMIN: 'admin',
    },
    
    // Demo Data
    DEMO_ROUTES: [
        {
            id: 'route_1',
            name: 'Route 1 - Downtown',
            distance: 24.5,
            terrain_cost: 45.23,
            students_count: 21,
            status: 'active',
        },
        {
            id: 'route_2',
            name: 'Route 2 - Suburbs',
            distance: 18.3,
            terrain_cost: 32.15,
            students_count: 18,
            status: 'inactive',
        },
        {
            id: 'route_3',
            name: 'Route 3 - Rural',
            distance: 35.7,
            terrain_cost: 68.42,
            students_count: 24,
            status: 'inactive',
        },
    ],
    
    DEMO_STUDENTS: [
        {
            id: 'student_1',
            name: 'Ahmed Hassan',
            phone: '+254712345601',
            location: 'Nairobi CBD',
            bursar_status: 'PAID',
            route_id: 'route_1',
        },
        {
            id: 'student_2',
            name: 'Maria Omondi',
            phone: '+254712345602',
            location: 'Karen',
            bursar_status: 'PENDING',
            route_id: 'route_1',
        },
        {
            id: 'student_3',
            name: 'John Kipchoge',
            phone: '+254712345603',
            location: 'Westlands',
            bursar_status: 'PAID',
            route_id: 'route_2',
        },
        {
            id: 'student_4',
            name: 'Grace Mueni',
            phone: '+254712345604',
            location: 'Rongai',
            bursar_status: 'OVERDUE',
            route_id: 'route_2',
        },
        {
            id: 'student_5',
            name: 'David Kiplagat',
            phone: '+254712345605',
            location: 'Kiambu',
            bursar_status: 'PAID',
            route_id: 'route_3',
        },
    ],
};

// Log configuration on load (dev only)
if (typeof window !== 'undefined') {
    console.log('SmartBus Configuration Loaded:', CONFIG);
}
