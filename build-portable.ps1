Write-Host "Building Portable Recruitment Application..." -ForegroundColor Green
Write-Host ""

Write-Host "Step 1: Installing dependencies..." -ForegroundColor Yellow
npm install

Write-Host ""
Write-Host "Step 2: Building the application..." -ForegroundColor Yellow
npm run dist-win

Write-Host ""
Write-Host "Step 3: Build complete!" -ForegroundColor Green
Write-Host "The portable application is located in the 'dist' folder." -ForegroundColor Cyan
Write-Host "You can copy the entire 'dist' folder to any computer and run the .exe file." -ForegroundColor Cyan 