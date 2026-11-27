# SafePulse - Quick Reference Card

## 🚀 Start Commands

```powershell
# Terminal 1 - Backend
cd D:\Faisal\safepulse\safepulse
python -m backend.main

# Terminal 2 - Frontend
cd D:\Faisal\safepulse\safepulse
npm run web
```

## 🔑 Demo Credentials

```
Email:    demo@safepulse.app
Password: demo1234
```

## 🌐 URLs

| Service | URL |
|---------|-----|
| Frontend | http://localhost:8081 |
| Backend | http://localhost:8002 |
| API Docs | http://localhost:8002/docs |
| Health | http://localhost:8002/health |
| Cache Cleaner | file:///D:/Faisal/safepulse/safepulse/clear-cache.html |

## 🛠️ Common Fixes

### Clear Cache (Browser Console)
```javascript
localStorage.clear(); location.reload();
```

### Reset Database
```powershell
cd safepulse
del safepulse.db
python -m backend.main
```

### Kill Process on Port
```powershell
netstat -ano | findstr :8002
taskkill /F /PID <PID>
```

## 📁 Key Files

| File | Purpose |
|------|---------|
| `START_NOW.md` | 👉 **START HERE** |
| `TROUBLESHOOTING.md` | Problem solving |
| `clear-cache.html` | Visual cache tool |
| `reset-app.bat` | Quick reset |
| `.env` | Configuration |
| `safepulse.db` | Database |

## 🎯 Troubleshooting

| Error | Fix |
|-------|-----|
| "User profile not found" | Clear cache |
| "Unable to connect" | Start backend |
| Port in use | Kill process |
| Blank page | Clear browser data |

## ✅ Verification

```bash
# Test backend
curl http://localhost:8002/health

# Test login
curl -X POST http://localhost:8002/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@safepulse.app","password":"demo1234"}'
```

## 📞 Help Resources

- **Immediate Start:** START_NOW.md
- **Detailed Guide:** RUN_APP.md  
- **Problems:** TROUBLESHOOTING.md
- **Full Analysis:** COMPLETE_ANALYSIS_SUMMARY.md

---

**🎉 Ready? Open START_NOW.md and follow the steps!**
