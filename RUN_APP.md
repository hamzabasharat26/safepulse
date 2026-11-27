# 🚀 SafePulse - How to Run

## ✅ Prerequisites Verified

- ✅ Node.js v20.19.0
- ✅ npm 11.11.0  
- ✅ Python 3.11.9
- ✅ All dependencies installed

---

## 🎯 Quick Start (3 Simple Steps)

### Step 1: Start Backend

Open **Terminal 1** (PowerShell/CMD):

```powershell
cd safepulse
python -m backend.main
```

**Wait for these messages:**
```
[MOCK MODE] Demo user created: demo@safepulse.app / demo1234
INFO:     Uvicorn running on http://0.0.0.0:8002
INFO:     Application startup complete
```

✅ Backend is ready when you see these messages!

---

### Step 2: Start Frontend

Open **Terminal 2** (separate window):

```bash
cd safepulse
npm run web
```

**Wait for:**
```
Web Bundled 485ms
Opening http://localhost:8081
```

✅ Browser will automatically open!

---

### Step 3: First Time Setup

The first time you run the app, you need to **clear cached data**:

#### Option A: Use the Cache Cleaner (Easiest)
1. Open: `http://localhost:8081` in browser
2. Open another tab: `file:///D:/Faisal/safepulse/safepulse/clear-cache.html`
3. Click **"Clear Authentication Cache"**
4. Go back to `http://localhost:8081`
5. You'll see the login screen

#### Option B: Manual Method
1. Open browser DevTools (Press **F12**)
2. Go to **Application** tab
3. Click **Local Storage** → `http://localhost:8081`
4. Delete:
   - `safepulse_token`
   - `safepulse_user`
5. Refresh page (F5)

---

### Step 4: Login

Use demo credentials:
- **Email:** `demo@safepulse.app`
- **Password:** `demo1234`

✅ You're in! The dashboard should load successfully.

---

## 🔄 Subsequent Runs

After the first time, just:

**Terminal 1:**
```powershell
cd safepulse
python -m backend.main
```

**Terminal 2:**
```bash
cd safepulse
npm run web
```

Open `http://localhost:8081` and login!

---

## 🛠️ If Something Goes Wrong

### Problem: "User profile not found"

This happens when backend restarted but frontend has old cached data.

**Fix:**
```bash
# Option 1: Use the cache cleaner
open clear-cache.html in browser

# Option 2: Run reset script
reset-app.bat

# Option 3: Manual
# Open browser console (F12) and run:
localStorage.clear(); location.reload();
```

### Problem: Backend won't start

```powershell
# Reset database
cd safepulse
del safepulse.db
python -m backend.main
```

### Problem: Port already in use

```powershell
# Kill process on port 8002
netstat -ano | findstr :8002
taskkill /F /PID <PID>
```

### Problem: Frontend shows connection error

1. ✅ Check backend is running: `curl http://localhost:8002/health`
2. ✅ Check `.env` has: `EXPO_PUBLIC_API_URL=http://localhost:8002`
3. ✅ Restart frontend

---

## 📚 What's Available

### Backend Endpoints
- **API Docs (Swagger):** http://localhost:8002/docs
- **ReDoc:** http://localhost:8002/redoc
- **Health Check:** http://localhost:8002/health

### Frontend
- **Web App:** http://localhost:8081
- **Cache Manager:** `file:///D:/Faisal/safepulse/safepulse/clear-cache.html`

### Database
- **Location:** `safepulse/safepulse.db`
- **Type:** SQLite (viewable with DB Browser for SQLite)

---

## 🎮 Using the App

### Dashboard
- View QR code
- See statistics (scans, messages, callbacks, locations)
- Recent alerts feed

### Emergency Contacts
- Add up to 5 contacts
- Email and phone are encrypted
- Reorder contacts with drag handle

### QR Code
- Download QR as image
- Share scan URL
- Regenerate QR if needed

### Profile
- Update medical info (blood group, medical notes)
- Upload profile photo
- Change password

### Testing Public Card View
1. Go to **QR** tab
2. Copy the **Scan URL** (looks like: `http://localhost:8081/card/DEMO1234`)
3. Open in new incognito window
4. You'll see the public emergency card (no login needed)
5. Try actions: Send message, Request callback, Share location

---

## 🧪 Testing the System

### Test Authentication
```bash
curl -X POST http://localhost:8002/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@safepulse.app","password":"demo1234"}'
```

### Test Health Check
```bash
curl http://localhost:8002/health
```

Should return:
```json
{
  "status": "ok",
  "environment": "development",
  "services": {
    "database": true,
    "resend": false,
    "fcm": false
  }
}
```

### Run Backend Tests
```powershell
cd safepulse
pytest backend/tests/ -v
```

---

## 📖 Documentation Files

- **START_HERE.md** - Quick reference commands
- **SETUP_COMPLETE.md** - Detailed setup information  
- **TROUBLESHOOTING.md** - Comprehensive problem-solving guide
- **RUN_APP.md** - This file
- **README.md** - Full project documentation

---

## 🔐 Demo User Credentials

| Field | Value |
|---|---|
| Email | `demo@safepulse.app` |
| Password | `demo1234` |
| QR ID | `DEMO1234` |
| Scan URL | `http://localhost:8081/card/DEMO1234` |

---

## 🛑 Stopping the App

**Backend:** Press `Ctrl+C` in Terminal 1

**Frontend:** 
1. Go to Terminal 2
2. Press `Q` or `Ctrl+C`

---

## 💡 Pro Tips

1. **Keep both terminals open** side by side to monitor logs
2. **Check backend logs first** when debugging issues
3. **Use Swagger UI** (`/docs`) to test API endpoints directly
4. **Browser DevTools** (F12) shows frontend errors in Console tab
5. **Database viewer:** Download "DB Browser for SQLite" to inspect data

---

## ✨ Features Working

- ✅ User authentication (signup/login)
- ✅ Dashboard with QR code and stats
- ✅ Emergency contact management (add/edit/delete/reorder)
- ✅ Public card view (QR scan simulation)
- ✅ Alert logging (scan, message, callback, location)
- ✅ Profile management
- ✅ Data encryption (AES-256-GCM)
- ✅ Data masking (email/phone privacy)
- ✅ Demo mode (no external API keys needed)

---

## 🎉 You're All Set!

The app is fully configured and ready to use. Enjoy building with SafePulse!

**Need help?** See `TROUBLESHOOTING.md` for detailed solutions.
