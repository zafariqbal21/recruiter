@echo off
echo Building Portable Recruitment Application (Simplified Version)...
echo.

echo Step 1: Cleaning previous build...
if exist dist rmdir /s /q dist
if exist node_modules rmdir /s /q node_modules

echo.
echo Step 2: Installing dependencies...
npm install

echo.
echo Step 3: Building the application...
npm run dist-win

echo.
echo Step 4: Build complete!
echo The portable application is located in the 'dist' folder.
echo You can copy the entire 'dist' folder to any computer and run the .exe file.
pause 