@echo off
rem Hello, Packet! test launcher
rem   test.cmd              lint + typecheck + all tests
rem   test.cmd watch        re-run tests on every save
rem   test.cmd <file>       run one test file (e.g. tests\sim\nat.test.ts)
rem Without arguments (e.g. double-click) the window waits for a key at the end; set NO_PAUSE=1 to skip.
setlocal
chcp 65001 >nul
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo [エラー] Node.js が見つかりません。https://nodejs.org/ からインストールしてください。
  set "RESULT=1"
  goto :end
)

if not exist node_modules (
  echo [準備] 依存パッケージをインストールしています...
  call npm install
  if errorlevel 1 (
    echo [エラー] npm install に失敗しました。
    set "RESULT=1"
    goto :end
  )
)

if "%~1"=="" goto :all
if /i "%~1"=="watch" goto :watch
goto :file

:all
echo [実行] lint、型チェック、全テスト
call npm run check
set "RESULT=%errorlevel%"
goto :end

:watch
echo [実行] 監視モード（保存するたびに再実行。終了は q または Ctrl+C）
call npx vitest
set "RESULT=%errorlevel%"
goto :end

:file
if not exist "%~1" (
  echo [エラー] テストファイルが見つかりません: %~1
  set "RESULT=1"
  goto :end
)
echo [実行] %~1
call npx vitest run "%~1"
set "RESULT=%errorlevel%"
goto :end

:end
echo.
if "%RESULT%"=="0" (echo [結果] 成功しました) else (echo [結果] 失敗しました（終了コード %RESULT%）)
rem Keep the window open when started without arguments (double-click).
if "%~1"=="" if not defined NO_PAUSE pause
exit /b %RESULT%
