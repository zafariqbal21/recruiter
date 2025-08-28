@echo off
echo Building Portable Recruitment Application...
echo.

echo Step 1: Installing dependencies...
npm install

echo.
echo Step 2: Building the application...
npm run dist-win

echo.
echo Step 3: Build complete!
echo The portable application is located in the 'dist' folder.
echo You can copy the entire 'dist' folder to any computer and run the .exe file.
pause 