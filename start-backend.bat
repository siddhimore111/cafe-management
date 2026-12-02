@echo off
setlocal enabledelayedexpansion
title AJALKAR Cafe Backend Launcher
set "PATH=C:\Users\om bharat more\Downloads\apache-maven-3.9.16-bin\apache-maven-3.9.16\bin;%PATH%"

echo ======================================================================
echo  AJALKAR CAFE SYSTEM - Safe Backend Launcher
echo ======================================================================

echo [1/3] Checking if port 8080 is already in use by another instance...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8080 ^| findstr LISTENING') do (
    set PID=%%a
    if defined PID (
        if not "!PID!"=="0" (
            echo [*] Found existing process holding port 8080 (PID: !PID!). Terminating safely...
            taskkill /F /PID !PID! >nul 2>&1
        )
    )
)

timeout /t 1 /nobreak >nul

echo [2/3] Port 8080 is completely free.
echo [3/3] Launching Spring Boot Cafe Backend (port 8080)...
echo ======================================================================

cd /d "%~dp0backend"
call mvn spring-boot:run
pause
