@echo off
setlocal
for /f "delims=" %%i in ('dir /b /s "%USERPROFILE%\.m2\wrapper\dists\mvn.cmd" 2^>nul') do (
    set "MVN_CMD=%%i"
    goto :found
)
where mvn.cmd >nul 2>nul
if %ERRORLEVEL%==0 (
    mvn %*
    exit /b %ERRORLEVEL%
)
echo Could not find Maven executable. Please install Maven or add it to PATH.
exit /b 1

:found
call "%MVN_CMD%" %*
exit /b %ERRORLEVEL%
