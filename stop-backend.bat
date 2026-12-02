@echo off
setlocal enabledelayedexpansion
title Stop AJALKAR Cafe Backend
echo ======================================================================
echo  AJALKAR CAFE SYSTEM - Stop Backend Process
echo ======================================================================

set FOUND=0
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8080 ^| findstr LISTENING') do (
    set PID=%%a
    if defined PID (
        if not "!PID!"=="0" (
            echo [*] Terminating backend process with PID: !PID!...
            taskkill /F /PID !PID!
            set FOUND=1
        )
    )
)

if "!FOUND!"=="0" (
    echo [OK] No active backend process found listening on port 8080.
) else (
    echo [OK] Backend service stopped cleanly.
)
timeout /t 2 /nobreak >nul
