@echo off
rem Startet Fadenlicht und oeffnet es im Browser.
cd /d "%~dp0"
start "" http://localhost:5180
node server.mjs
