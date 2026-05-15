# SmartBus Route - Web Application

A vanilla HTML/CSS/JavaScript web application for SmartBus Route that combines driver and admin interfaces in a single app. Can be deployed as a website or packaged into native apps using Electron (desktop) or Capacitor (mobile).

## Features

### Driver Interface
- 🗺️ **Route Management**: View current route, distance, terrain cost, and student count
- 👥 **Student List**: See all route students with location and fee status
- 📍 **Geofencing**: Nearby students within 15m radius (powered by device GPS)
- 📋 **Transaction Logging**: Record boarding, no-show, and skip actions per student
- 🔄 **Offline-First**: All transactions stored locally and synced when connected
- 📡 **GPS Tracking**: Selective telemetry (5m distance or 10s time threshold)
- ⚙️ **Settings**: GPS, notifications, offline mode, manual sync

### Admin Interface
- 🗺️ **Route Optimization**: View and optimize routes with terrain-weighted costs
- 👥 **Student Management**: Search and manage student details
- 📊 **Analytics Dashboard**: Route costs, active routes, student count, terrain distribution
- ⚙️ **System Settings**: Configure geofence radius, terrain costs, system status

## Architecture

### Technology Stack
- **Frontend**: Vanilla HTML5, CSS3, JavaScript ES6+
- **Offline Storage**: IndexedDB (for transaction ledger, GPS positions)
- **State Management**: In-memory + localStorage
- **API Client**: Fetch API with retry logic
- **Styling**: Mobile-first responsive CSS
- **Geolocation**: HTML5 Geolocation API

### File Structure
```
apps/web/
├── index.html          # Main HTML structure (driver + admin interfaces)
├── styles.css          # Responsive CSS (mobile-first)
├── config.js           # Configuration (API URLs, constants)
├── db.js               # IndexedDB offline database wrapper
├── api.js              # Backend API client
├── app.js              # Main application logic (23KB)
└── README.md           # This file
```

### Key Components

#### 1. **Authentication** (`app.js` - `_handleLogin`)
- Demo mode: Accepts any email/password
- Stores JWT token in localStorage
- Multi-role support (driver/admin)

#### 2. **Offline Database** (`db.js`)
- IndexedDB stores: `transactions`, `positions`, `cache`
- Transaction states: PENDING, SYNCED, FAILED
- Automatic conflict resolution via device_id + timestamp

#### 3. **API Client** (`api.js`)
- Fetch wrapper with 3x retry logic
- Exponential backoff on network errors
- JWT authorization header
- Demo fallback for development

#### 4. **GPS Tracking** (`app.js` - `_startGPSTracking`)
- Uses HTML5 Geolocation API
- Selective telemetry filtering (5m/10s)
- Local storage of positions for batch reporting

#### 5. **Sync Protocol** (`app.js` - `_autoSync`)
- Atomic transaction sync on reconnection
- Deterministic conflict resolution
- Pending transaction counter

## Getting Started

### Installation

1. **Copy files to web server**
```bash
cp -r apps/web /var/www/html/smartbus-web
cd /var/www/html/smartbus-web
```

2. **Serve with any HTTP server**
```bash
# Python 3
python3 -m http.server 8000

# Node.js
npx http-server

# Or use any web server (nginx, Apache, IIS)
```

3. **Open in browser**
```
http://localhost:8000
```

### Environment Configuration

Update `config.js` for your deployment:

```javascript
API_BASE_URL: 'https://api.smartbus.school/api',  // Backend API URL
GPS_UPDATE_INTERVAL: 10000,
GEOFENCE_RADIUS: 15,  // meters
TELEMETRY_DISTANCE_THRESHOLD: 5,  // meters
```

## Demo Usage

1. **Login**
   - Role: Driver or Administrator
   - Email/Password: Any values (demo mode)
   - Click "Sign In"

2. **Driver Mode**
   - View current route (Route 1 - Downtown)
   - See 21 students with locations and fee status
   - Start/End route
   - Log transactions (Boarded, No Show, Skipped)
   - Watch pending transactions sync when online
   - Check GPS tracking status

3. **Admin Mode**
   - View all routes with terrain costs
   - Optimize routes (simulated)
   - Search and filter students
   - View analytics dashboard
   - Configure system settings

## API Endpoints

Web app communicates with backend via REST API:

### Authentication
- `POST /api/auth/login` - User login

### Routes
- `GET /api/routes` - List all routes
- `GET /api/routes/{id}` - Get route details
- `POST /api/routes/{id}/optimize` - Optimize route
- `PATCH /api/routes/{id}` - Update route status

### Students
- `GET /api/students` - List students
- `GET /api/students?route_id=X` - Students by route
- `POST /api/students/nearby` - Geofence query

### Transactions
- `POST /api/transactions` - Record transaction
- `POST /api/transactions/sync` - Batch sync
- `GET /api/ledger` - Transaction history

### Telemetry
- `POST /api/telemetry/position` - Report GPS position
- `POST /api/telemetry/positions` - Batch positions

### Analytics
- `GET /api/analytics` - Dashboard data
- `GET /api/routes/costs` - Route optimization data

## Packaging for Native Apps

### Electron (Desktop - Windows/Mac/Linux)

1. **Create `main.js`**
```javascript
const { app, BrowserWindow } = require('electron');

app.on('ready', () => {
    const win = new BrowserWindow({ width: 1200, height: 800 });
    win.loadFile('apps/web/index.html');
});
```

2. **Create `package.json`**
```json
{
    "name": "smartbus-route-desktop",
    "version": "1.0.0",
    "main": "main.js",
    "scripts": {
        "start": "electron ."
    },
    "devDependencies": {
        "electron": "^latest"
    }
}
```

3. **Build & Run**
```bash
npm install
npm start
```

### Capacitor (Mobile - iOS/Android)

1. **Initialize Capacitor**
```bash
npm init @capacitor/app
```

2. **Add Web App**
```bash
cp -r apps/web .  # Copy to app directory
```

3. **Build for iOS/Android**
```bash
npm run build
npx cap add ios
npx cap add android
npx cap open ios
npx cap open android
```

## Browser Support

- Chrome/Chromium 80+
- Firefox 75+
- Safari 13+
- Edge 80+
- Mobile browsers (iOS Safari 13+, Chrome Android)

### Required APIs
- Fetch API
- IndexedDB
- Geolocation API
- localStorage
- Service Workers (for PWA)

## Performance Optimization

### Load Time
- Main HTML: ~16 KB
- CSS: ~17 KB
- JavaScript: ~38 KB (modular)
- **Total: ~71 KB** (gzipped ~20 KB)

### Runtime
- Tab switching: <100ms
- Transaction recording: <50ms
- Database queries: <100ms
- GPS position filtering: <10ms

### Offline
- Fully functional without backend
- Transactions queued locally
- Auto-sync on reconnection
- No data loss

## Troubleshooting

### "API endpoint not found"
- Check `API_BASE_URL` in `config.js`
- Ensure backend is running on port 3000
- Check CORS headers in backend

### "Permission denied (Geolocation)"
- Enable location permissions in browser settings
- HTTPS required for geolocation (except localhost)
- Check browser privacy settings

### "IndexedDB quota exceeded"
- Clear cache: `db.clear()`
- Increase browser storage quota
- Implement data cleanup policies

### "Offline mode not working"
- Check IndexedDB support in browser
- Verify localStorage is enabled
- Check browser's offline storage settings

## Development

### Local Development
```bash
# Terminal 1: Start web server
python3 -m http.server 8000

# Terminal 2: Start backend (see DEPLOYMENT_GUIDE.md)
cd apps/backend
npm run dev

# Terminal 3: Monitor changes
# Make changes to .js/.css files, refresh browser
```

### Debug Mode
```javascript
// Browser console
window.app  // Access app instance
db          // Access offline database
api         // Access API client
CONFIG      // View configuration
```

### Testing
- Manual testing in browser DevTools
- Network tab: Monitor API calls
- Application tab: Inspect IndexedDB, localStorage
- Console: Check logs and errors

## Deployment

### Production Checklist
- [ ] Update `API_BASE_URL` to production backend
- [ ] Enable HTTPS for geolocation
- [ ] Set appropriate CORS headers
- [ ] Minify CSS/JavaScript
- [ ] Add service worker for PWA
- [ ] Configure caching headers
- [ ] Enable gzip compression
- [ ] Monitor API response times

### CDN Deployment
```bash
# Build distribution
mkdir dist
cp apps/web/* dist/

# Deploy to CDN
aws s3 sync dist/ s3://smartbus-web/
```

### Docker Deployment
```dockerfile
FROM nginx:alpine
COPY apps/web/ /usr/share/nginx/html/
EXPOSE 80
```

```bash
docker build -t smartbus-web .
docker run -p 80:80 smartbus-web
```

## License

Part of SmartBus Route SaaS platform. See root LICENSE file.

## Support

For issues or questions:
1. Check browser console for errors
2. Review `DEPLOYMENT_GUIDE.md` for backend setup
3. Check GitHub issues: [SmartBus Route Issues](https://github.com/yourusername/smartbus-route/issues)
