# 🚀 Quick Start Guide - Portable Recruitment Application

## 📋 What You Need

1. **Node.js** (Download from https://nodejs.org/ - LTS version)
2. **Windows 10/11** (for building)
3. **Visual Studio Build Tools** (optional - for sqlite3 compilation)

## 🎯 Quick Setup Steps

### Step 1: Install Visual Studio Build Tools (Recommended)

1. Download Visual Studio Build Tools: https://visualstudio.microsoft.com/downloads/#build-tools-for-visual-studio-2022
2. Install with "Desktop development with C++" workload
3. This ensures sqlite3 compiles properly

### Step 2: Build the Application

**Option A: Using the simple build script**
```bash
build-simple.bat
```

**Option B: Using PowerShell**
```powershell
.\build-portable.ps1
```

**Option C: Manual build**
```bash
npm install
npm run dist-win
```

### Step 3: Locate Your Portable App

After building, you'll find:
- **Location**: `dist` folder
- **Main file**: `Recruitment Manager.exe`
- **Size**: ~100-200 MB

### Step 4: Test the Application

1. Navigate to the `dist` folder
2. Double-click `Recruitment Manager.exe`
3. The application should open in a desktop window
4. Test all features (form, charts, data viewing)

## 🔧 Troubleshooting

### Issue: "sqlite3 compilation failed"
**Solution**: Install Visual Studio Build Tools with C++ workload

### Issue: "Application won't start"
**Solution**: 
- Check if antivirus is blocking
- Run as administrator
- Ensure all files are present in dist folder

### Issue: "Port already in use"
**Solution**: Close other instances or restart computer

## 📁 Deploying to Other Computers

### Method 1: Copy Entire Folder
1. Copy the entire `dist` folder to USB drive
2. Transfer to target computer
3. Double-click the `.exe` file

### Method 2: Create Desktop Shortcut
1. Copy `dist` folder to `C:\Program Files\Recruitment Manager\`
2. Right-click desktop → New → Shortcut
3. Browse to the `.exe` file
4. Name it "Recruitment Manager"

## 🎉 Success!

Your portable application is ready! It will:
- ✅ Run on any Windows computer (no Node.js required)
- ✅ Store data locally in SQLite database
- ✅ Work completely offline
- ✅ Include all charts and analytics
- ✅ Have a modern, responsive interface

## 📞 Need Help?

If you encounter issues:
1. Check the console for error messages
2. Ensure Visual Studio Build Tools are installed
3. Try running as administrator
4. Check if antivirus is blocking the application

---

**Happy Recruiting! 🎯** 