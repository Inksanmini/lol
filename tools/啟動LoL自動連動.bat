@echo off
chcp 65001 >nul
title HEX.GG LoL Client 自動連動橋接器
echo 正在啟動 HEX.GG LoL 選角房自動連動橋接器...
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [錯誤] 找不到 Node.js，請先到 https://nodejs.org 安裝 LTS 版本！
  pause
  exit /b 1
)
node "%~dp0lcu-bridge.js"
pause
