@echo off
rem ============================================================================
rem  Builds the installable release APK of the Fajr Academy app.
rem
rem  Usage:   npm run build:apk      (or double-click this file)
rem  Output:  dist\FajrAcademy-<version>.apk
rem ============================================================================
setlocal EnableDelayedExpansion
cd /d "%~dp0.."
set "PROJECT_DIR=%CD%"

if not exist "%PROJECT_DIR%\node_modules\expo\package.json" (
  echo Dependencies are missing. Run:  npm install --legacy-peer-deps
  exit /b 1
)

if not exist "%PROJECT_DIR%\android\gradlew.bat" (
  echo [prep] Generating the native Android project...
  call npx expo prebuild --platform android --no-install
  if errorlevel 1 exit /b 1
)

if not defined JAVA_HOME (
  if exist "F:\.fajr-android-build\jdk\jdk-21.0.13.1+2\bin\java.exe" (
    set "JAVA_HOME=F:\.fajr-android-build\jdk\jdk-21.0.13.1+2"
  )
)
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"

if not defined ANDROID_HOME (
  if exist "F:\.fajr-android-build\android-sdk" (
    set "ANDROID_HOME=F:\.fajr-android-build\android-sdk"
  )
)

if not defined GRADLE_USER_HOME (
  if exist "F:\.fajr-android-build\gradle" (
    set "GRADLE_USER_HOME=F:\.fajr-android-build\gradle"
  )
)

if not exist "%PROJECT_DIR%\android\local.properties" (
  if defined ANDROID_HOME (
    set "SDK=%ANDROID_HOME:\=\\%"
    set "SDK=!SDK::=\:!"
    echo sdk.dir=!SDK!> "%PROJECT_DIR%\android\local.properties"
  )
)

echo [build] Building the release APK...
cd /d "%PROJECT_DIR%\android"
call .\gradlew.bat assembleRelease --console=plain %*
set BUILD_RESULT=%ERRORLEVEL%
cd /d "%PROJECT_DIR%"

if not %BUILD_RESULT%==0 (
  echo.
  echo Build failed with error code %BUILD_RESULT%.
  exit /b %BUILD_RESULT%
)

for /f "usebackq delims=" %%V in (`node -p "require('./app.json').expo.version"`) do set "APP_VERSION=%%V"
if not exist "%PROJECT_DIR%\dist" mkdir "%PROJECT_DIR%\dist"
copy /y "%PROJECT_DIR%\android\app\build\outputs\apk\release\app-release.apk" "%PROJECT_DIR%\dist\FajrAcademy-%APP_VERSION%.apk" >nul

echo.
echo ================================================================
echo BUILD SUCCESSFUL
echo APK: %PROJECT_DIR%\dist\FajrAcademy-%APP_VERSION%.apk
echo ================================================================
exit /b 0
