# 🚀 Quick Start Guide

Everything is installed and ready to run!

## 1️⃣ Start the Backend

```powershell
cd safepulse
python -m backend.main
```

**Expected Output:**
```
INFO:     Uvicorn running on http://0.0.0.0:8002
```

Visit these URLs:
- API: http://localhost:8002
- Swagger UI: http://localhost:8002/docs (interactive API docs)
- ReDoc: http://localhost:8002/redoc

## 2️⃣ Start the Frontend (in a new terminal)

```bash
cd safepulse
npm run web
```

**Expected Output:**
```
expo: export EXPO_PUBLIC_API_URL=http://localhost:8002
...
Opening http://localhost:8081
```

The web app will open automatically.

## 3️⃣ Login with Demo Credentials

- **Email**: `demo@safepulse.app`
- **Password**: `demo1234`

## 4️⃣ Explore the App

### What You Can Do:
- ✅ View your emergency QR card
- ✅ Manage emergency contacts (add, edit, delete)
- ✅ View your profile and medical info
- ✅ See dashboard stats
- ✅ Review alert history
- ✅ View notification preferences

### Test the Public Card:
1. Go to **QR** tab
2. Copy the **Scan URL**
3. Open the URL in a new tab to see the public card view
4. This is what a stranger would see after scanning your QR code

## 📊 Test the Backend API

### Check health
```bash
curl http://localhost:8002/health
```

### Get demo user profile
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:8002/profile
```

Get your token from the frontend:
1. Open browser DevTools (F12)
2. Go to Application → Local Storage
3. Find `authToken` or `token`

### Explore all endpoints
Visit Swagger UI: http://localhost:8002/docs

## 🗄️ View the Database

SQLite database is at: `safepulse/safepulse.db`

**View it with:**
- SQLite Browser: https://sqlitebrowser.org/
- VSCode Extension: "SQLite" by alexcvzz
- Command line: `sqlite3 safepulse.db`

## 📝 Example: Add an Emergency Contact via API

```bash
# 1. Get your auth token from the frontend

# 2. Add a contact
curl -X POST http://localhost:8002/contacts \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Mom",
    "email": "mom@example.com",
    "phone": "+1-555-0123"
  }'

# 3. View contacts
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8002/contacts
```

## 🧪 Run Backend Tests

```powershell
cd safepulse\backend
pytest tests/ -v
```

Tests include:
- API endpoint tests
- Encryption/decryption
- Data masking
- Rate limiting

## 🛑 Stop the Servers

- **Backend**: Press `Ctrl+C` in the backend terminal
- **Frontend**: Press `q` in the frontend terminal (or `Ctrl+C`)

## 🔄 Reset Everything

### Reset Database
```powershell
cd safepulse
del safepulse.db
python -m backend.main  # Creates fresh database
```

### Clear Node Cache
```bash
cd safepulse
rmdir /s /q node_modules
npm install
npm run web
```

## 📚 Learn More

- Full Documentation: See `SETUP_COMPLETE.md`
- API Reference: See `README.md` (API Reference section)
- Architecture: See `README.md` (Architecture Overview section)

## 🐛 Troubleshooting

### Port Already in Use
```powershell
# Find what's using port 8002
netstat -ano | findstr :8002

# Kill the process (replace PID with the process ID)
taskkill /PID <PID> /F
```

### Frontend can't reach backend
- Check `.env` file has: `EXPO_PUBLIC_API_URL=http://localhost:8002`
- Verify backend is running on port 8002
- Check browser console (F12) for connection errors

### Module not found errors
```bash
cd safepulse
npm install
npm run web
```

## 💡 Tips

1. **Use Swagger UI** (`http://localhost:8002/docs`) to test API endpoints
2. **Check backend logs** to see what's happening server-side
3. **Use browser DevTools** (F12) to debug frontend issues
4. **Check email/push logs** in backend console (demo mode logs everything)

---

**Ready? Start the backend first, then the frontend!** 🎉
