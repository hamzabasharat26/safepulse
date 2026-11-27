@echo off
echo ========================================
echo SafePulse - Complete Reset Script
echo ========================================
echo.
echo This will:
echo  1. Stop any running processes
echo  2. Delete the database
echo  3. Clear the log of operations
echo.
pause

echo.
echo [1/3] Stopping any running processes on ports 8002 and 8081...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8002') do taskkill /F /PID %%a 2>nul
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8081') do taskkill /F /PID %%a 2>nul
echo Done.

echo.
echo [2/3] Deleting database...
if exist safepulse.db (
    del safepulse.db
    echo Database deleted: safepulse.db
) else (
    echo No database file found (this is OK)
)

echo.
echo [3/3] Reset complete!
echo.
echo ========================================
echo Next Steps:
echo ========================================
echo.
echo Terminal 1 - Start Backend:
echo   cd safepulse
echo   python -m backend.main
echo.
echo Terminal 2 - Start Frontend:
echo   cd safepulse  
echo   npm run web
echo.
echo Then in your browser:
echo   - Open DevTools (F12)
echo   - Go to Application ^> Local Storage
echo   - Delete: safepulse_token and safepulse_user
echo   - Refresh the page
echo   - Login with: demo@safepulse.app / demo1234
echo.
echo ========================================
pause
