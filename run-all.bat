@echo off
setlocal enabledelayedexpansion
title AJALKAR Cafe System Launcher
set "PATH=C:\Users\om bharat more\Downloads\apache-maven-3.9.16-bin\apache-maven-3.9.16\bin;%PATH%"

echo ======================================================================
echo  AJALKAR CAFE SYSTEM - Safe Full Launcher (Frontend + Backend)
echo ======================================================================

echo [1/4] Checking if port 8080 is already held...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8080 ^| findstr LISTENING') do (
    set PID=%%a
    if defined PID (
        if not "!PID!"=="0" (
            echo [*] Freeing port 8080 (PID: !PID!)...
            taskkill /F /PID !PID! >nul 2>&1
        )
    )
)

echo [2/4] Starting Spring Boot Cafe Backend (port 8080)...
start "AJALKAR Backend" cmd /k "cd /d "%~dp0backend" && if exist "target\cafe-backend-0.0.1-SNAPSHOT.jar" (java -jar "target\cafe-backend-0.0.1-SNAPSHOT.jar") else (mvn spring-boot:run)"

echo [3/4] Waiting for backend to initialize...
timeout /t 10 /nobreak >nul

echo [4/4] Starting Vite Frontend (port 5173)...
start "AJALKAR Frontend" cmd /k "cd /d "%~dp0Hotel-Billing" && npm run dev"

echo ======================================================================
echo  Application is running!
echo  Backend:  http://127.0.0.1:8080
echo  Frontend: http://localhost:5173
echo ======================================================================
pause
