# SmartBus Route - Web App Quick Start

**Standalone web application for SmartBus Route**

Get running in 5 minutes.

## Prerequisites

- Node.js 14+ (for backend) or Docker
- Python 3 (for serving web app)
- Modern browser (Chrome, Firefox, Safari)

## Setup

### 1. Start Backend

First, you need the backend running (from the main project):

```bash
cd ../school\ route/apps/backend
npm install
npm run dev
```

Backend will be available at: `http://localhost:3000/api`

### 2. Start Web App

```bash
# In this folder (school-route-web)
python3 -m http.server 8000
```

Open browser: **http://localhost:8000**

### 3. Login

- **Email**: driver@school.com (or any email)
- **Password**: password (or any password - demo accepts all)
- **Role**: Driver (or Administrator)
- Click **Sign In**

## Test Driver Features

1. **Route Tab** - See current route details
2. **Start Route** - Click button to activate
3. **Students Tab** - View nearby and all students
4. **Transactions Tab**
   - Select a student
   - Click Boarded/No Show/Skipped
   - See transaction in pending list
5. **Go Offline** (DevTools → Network → Offline)
   - Log another transaction
   - It stores locally (no sync yet)
6. **Go Online** and **Manual Sync**
   - Transactions sync to backend
7. **Settings** - View GPS, sync status, offline mode

## Test Admin Features

Logout and login as Administrator role.

- **Routes Tab** - View all routes, optimize
- **Students Tab** - Search students
- **Analytics** - View dashboard metrics
- **Settings** - Configure system

## Files

```
school-route-web/
├── index.html          Single-page app (16 KB)
├── styles.css          Responsive CSS (17 KB)
├── config.js           Configuration (3.6 KB)
├── db.js               IndexedDB offline (8.4 KB)
├── api.js              API client (6.7 KB)
├── app.js              Main logic (23 KB)
├── package.json        NPM metadata
├── README.md           Full documentation
├── DEPLOYMENT.md       Deployment options
└── QUICKSTART.md       This file
```

**Total: 91 KB** (gzipped ~20 KB)

## Configuration

Edit `config.js` to change API URL:

```javascript
API_BASE_URL: 'http://localhost:3000/api'  // Local
// OR
API_BASE_URL: 'https://api.smartbus.school/api'  // Production
```

## Deployment

### Docker (Recommended)
```bash
docker build -t smartbus-web .
docker run -p 80:80 smartbus-web
```

See `DEPLOYMENT.md` for more options: Nginx, AWS S3, Vercel, etc.

## Troubleshooting

### "API endpoint not found"
- Make sure backend is running: `http://localhost:3000/api/health`
- Check `API_BASE_URL` in `config.js`

### "Geolocation permission denied"
- Allow location in browser settings
- HTTPS required (except localhost)

### "IndexedDB not working"
```javascript
// Browser console
db.clear()  // Clear all stored data
db.init()   // Reinitialize
```

## Debug in Browser Console

```javascript
window.app              // App instance
CONFIG                  // Configuration
db.getStats()           // Database stats
api.health()            // Backend health check
navigator.onLine        // Online status
```

## Next Steps

1. Test all features locally
2. Update backend API URL in `config.js`
3. Deploy web app (see `DEPLOYMENT.md`)
4. Deploy backend (see backend's DEPLOYMENT_GUIDE.md)
5. Monitor API response times

## Documentation

- **README.md** - Complete technical documentation
- **DEPLOYMENT.md** - Deployment options (Docker, Nginx, AWS, Vercel)
- **QUICKSTART.md** - This 5-minute guide

## Support

For full documentation, see `README.md`
For deployment options, see `DEPLOYMENT.md`
