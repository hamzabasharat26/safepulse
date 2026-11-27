# SafePulse Troubleshooting Guide

## Common Issues and Solutions

### Issue 1: "User profile not found" Error

**Symptoms:**
- Frontend loads but shows red error banner: "User profile not found"
- Happens after backend restart or database reset
- Backend logs show 404 errors on authenticated endpoints

**Root Cause:**
The frontend has cached authentication tokens from a previous session, but the backend database was recreated or the user profile no longer exists.

**Solution:**

#### Quick Fix - Clear Browser Cache (Web)
1. Open browser DevTools (F12)
2. Go to **Application** tab → **Local Storage**
3. Find `localhost:8081`
4. Delete these keys:
   - `safepulse_token`
   - `safepulse_user`
5. Refresh the page (F5)
6. You'll be redirected to login

#### Alternative - Use Browser Console
```javascript
localStorage.removeItem('safepulse_token');
localStorage.removeItem('safepulse_user');
location.reload();
```

#### Permanent Fix Applied
The codebase has been updated to automatically detect this error and clear auth state. After refreshing, you should be auto-logged out.

---

### Issue 2: Backend Won't Start

**Symptoms:**
- `python -m backend.main` shows errors
- "Unable to open database file" errors
- Port already in use errors

**Solutions:**

#### Database Path Issues
If you see `sqlite3.OperationalError: unable to open database file`:

```powershell
cd safepulse
# Delete old database
del safepulse.db
# Restart backend - database will be recreated
python -m backend.main
```

#### Port Already in Use
If port 8002 is already taken:

```powershell
# Find what's using port 8002
netstat -ano | findstr :8002

# Kill the process (replace <PID> with actual process ID)
taskkill /PID <PID> /F

# Or change port in .env file
# Edit .env: PORT=8003
# Edit .env: EXPO_PUBLIC_API_URL=http://localhost:8003
```

---

### Issue 3: Frontend Can't Connect to Backend

**Symptoms:**
- "Unable to connect to the server" error
- "Please check your internet connection" message
- Browser console shows network errors

**Check List:**

1. **Is backend running?**
   ```powershell
   # Test backend directly
   curl http://localhost:8002/health
   ```
   Should return: `{"status":"ok",...}`

2. **Are ports correct?**
   - Backend: http://localhost:8002
   - Frontend: http://localhost:8081
   
3. **Check .env configuration:**
   ```env
   EXPO_PUBLIC_API_URL=http://localhost:8002  ✅
   PORT=8002  ✅
   ```

4. **Restart frontend after backend:**
   ```bash
   cd safepulse
   # Stop frontend (Ctrl+C)
   # Restart
   npm run web
   ```

---

### Issue 4: Login Not Working

**Symptoms:**
- Can't login with credentials
- "Invalid email or password" error
- No demo user available

**Solution:**

The demo user is automatically created on backend startup:
- **Email:** `demo@safepulse.app`
- **Password:** `demo1234`

If it's not working:

1. **Restart backend to recreate demo user:**
   ```powershell
   cd safepulse
   # Stop backend (Ctrl+C)
   # Delete database
   del safepulse.db
   # Restart - demo user will be auto-created
   python -m backend.main
   ```

2. **Check backend logs for:**
   ```
   [MOCK MODE] Demo user created: demo@safepulse.app / demo1234
   ```

3. **Create your own account:**
   - Click "Sign up" on login screen
   - Fill in your details
   - Complete registration

---

### Issue 5: Blank Page or White Screen

**Symptoms:**
- Frontend loads but shows nothing
- No errors in UI
- Stuck on loading screen

**Solutions:**

1. **Clear all caches:**
   ```bash
   cd safepulse
   # Delete node modules and reinstall
   rmdir /s /q node_modules
   npm install
   npm run web
   ```

2. **Check browser console (F12) for errors**

3. **Try incognito/private browsing mode**

4. **Check if backend is running and accessible**

---

### Issue 6: Database Issues

**Symptoms:**
- SQLAlchemy errors
- "no such table" errors
- Data not persisting

**Solutions:**

#### Reset Database Completely
```powershell
cd safepulse
# Stop backend (Ctrl+C)
del safepulse.db
python -m backend.main
```

#### Check Database Location
```powershell
# Database should be at:
# D:\Faisal\safepulse\safepulse\safepulse.db

# Verify it exists
dir safepulse.db
```

#### View Database Contents
Use SQLite Browser or VS Code extension:
- Download: https://sqlitebrowser.org/
- Open: `safepulse\safepulse.db`
- View tables: users, emergency_contacts, alerts, mock_auth

---

## Complete Reset Procedure

If nothing works, perform a complete reset:

### 1. Stop All Running Processes
```powershell
# Stop backend (Ctrl+C in backend terminal)
# Stop frontend (Ctrl+C in frontend terminal)
```

### 2. Clear All Data
```powershell
cd safepulse

# Delete database
del safepulse.db

# Clear frontend cache (run in browser console)
# localStorage.clear(); location.reload();
```

### 3. Restart Backend
```powershell
cd safepulse
python -m backend.main
```

Wait for:
```
[MOCK MODE] Demo user created: demo@safepulse.app / demo1234
INFO:     Uvicorn running on http://0.0.0.0:8002
```

### 4. Restart Frontend
```powershell
# In a NEW terminal
cd safepulse
npm run web
```

### 5. Login
- Go to http://localhost:8081
- Login with: `demo@safepulse.app` / `demo1234`
- Dashboard should load successfully

---

## Verification Checklist

Use this to verify everything is working:

- [ ] Backend running on port 8002
- [ ] Frontend running on port 8081
- [ ] Database file exists: `safepulse\safepulse.db`
- [ ] Health check works: `curl http://localhost:8002/health`
- [ ] Demo user can login
- [ ] Dashboard loads without errors
- [ ] Can add emergency contacts
- [ ] QR code displays properly

---

## Quick Commands Reference

### Backend
```powershell
# Start backend
cd safepulse
python -m backend.main

# Run tests
pytest backend/tests/ -v

# Check health
curl http://localhost:8002/health
```

### Frontend
```bash
# Start frontend
cd safepulse
npm run web

# Clear cache and restart
rmdir /s /q node_modules
npm install
npm run web
```

### Database
```powershell
# Reset database
del safepulse.db

# View database
sqlite3 safepulse.db
# Then: .tables, SELECT * FROM users;
```

---

## Getting Help

### Check Logs

**Backend logs:**
Look for errors in the terminal where you ran `python -m backend.main`

**Frontend logs:**
1. Open browser DevTools (F12)
2. Go to **Console** tab
3. Look for red error messages

### Common Error Patterns

| Error Message | Solution |
|---|---|
| "User profile not found" | Clear localStorage, see Issue 1 |
| "Unable to connect to server" | Check backend is running, see Issue 3 |
| "Invalid email or password" | Use demo credentials, see Issue 4 |
| "Port already in use" | Kill process or change port, see Issue 2 |
| "unable to open database file" | Reset database, see Issue 6 |

---

## Still Stuck?

1. ✅ Followed complete reset procedure
2. ✅ Checked all logs for specific errors
3. ✅ Verified ports and configuration
4. ✅ Tried in incognito mode

**Next Steps:**
- Check if Python 3.11+ is installed: `python --version`
- Check if Node 18+ is installed: `node --version`
- Review `.env` file matches `.env.template`
- Check Windows firewall isn't blocking ports 8002/8081
