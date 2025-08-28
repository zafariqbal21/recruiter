# Portable Recruitment Application Setup Guide

This guide will help you create a portable desktop application that can run on any computer without requiring Node.js installation.

## 🎯 What We're Creating

A standalone desktop application that:
- ✅ Runs on any Windows computer (no Node.js required)
- ✅ Includes all dependencies bundled
- ✅ Has a desktop icon for easy access
- ✅ Stores data locally in SQLite database
- ✅ Works offline

## 📋 Prerequisites

1. **Node.js** (only needed on the development machine)
2. **Git** (optional, for version control)
3. **Windows 10/11** (for building Windows executable)

## 🚀 Step-by-Step Instructions

### Step 1: Prepare the Development Environment

1. **Install Node.js** (if not already installed)
   - Download from: https://nodejs.org/
   - Choose LTS version
   - Verify installation: `node --version`

2. **Clone or download the project**
   ```bash
   git clone <repository-url>
   # OR download and extract the ZIP file
   ```

3. **Navigate to project directory**
   ```bash
   cd Recruiters
   ```

### Step 2: Install Dependencies

Run one of these commands:

**Option A: Using the batch file**
```bash
build-portable.bat
```

**Option B: Using PowerShell**
```powershell
.\build-portable.ps1
```

**Option C: Manual installation**
```bash
npm install
npm run dist-win
```

### Step 3: Build the Portable Application

The build process will:
1. Install all required dependencies
2. Package the application with Electron
3. Create a portable executable
4. Generate the final files in the `dist` folder

### Step 4: Locate the Portable Application

After building, you'll find:
- **Location**: `dist` folder
- **Main file**: `Recruitment Manager.exe`
- **Size**: Approximately 100-200 MB (includes Node.js runtime)

### Step 5: Test the Portable Application

1. **Navigate to the dist folder**
2. **Double-click** `Recruitment Manager.exe`
3. **Verify the application opens** in a desktop window
4. **Test all features** (form submission, charts, data viewing)

### Step 6: Deploy to Other Computers

#### Method A: Copy Entire Folder
1. Copy the entire `dist` folder to a USB drive
2. Transfer to target computer
3. Double-click the `.exe` file

#### Method B: Create Desktop Shortcut
1. Copy the `dist` folder to `C:\Program Files\Recruitment Manager\`
2. Right-click on desktop → New → Shortcut
3. Browse to the `.exe` file
4. Name it "Recruitment Manager"

#### Method C: Create Installer (Advanced)
1. Use tools like Inno Setup or NSIS
2. Create a professional installer
3. Include desktop shortcuts and start menu entries

## 📁 File Structure After Build

```
dist/
├── Recruitment Manager.exe          # Main executable
├── resources/                       # Application resources
│   ├── app.asar                    # Packaged application
│   └── node_modules/               # Dependencies
├── locales/                        # Language files
└── *.dll                          # Windows dependencies
```

## 🔧 Troubleshooting

### Common Issues and Solutions

#### Issue 1: "Application won't start"
**Solution**: 
- Check if antivirus is blocking the application
- Run as administrator
- Ensure all files in the dist folder are present

#### Issue 2: "Port already in use"
**Solution**:
- Close any other instances of the application
- Restart the computer
- Check if port 3000 is used by another application

#### Issue 3: "Database error"
**Solution**:
- Ensure write permissions in the application folder
- Check if the database file is corrupted
- Delete the database file to start fresh

#### Issue 4: "Charts not displaying"
**Solution**:
- Check internet connection (for Chart.js CDN)
- Refresh the application
- Clear browser cache

### Performance Optimization

1. **First Launch**: May take 10-30 seconds to start
2. **Subsequent Launches**: Should be faster
3. **Memory Usage**: Approximately 100-200 MB
4. **Storage**: Database file grows with data

## 🎨 Customization Options

### Changing the Application Icon

1. **Create icon files**:
   - `icon.ico` (Windows)
   - `icon.icns` (macOS)
   - `icon.png` (Linux)

2. **Place in assets folder**:
   ```
   assets/
   ├── icon.ico
   ├── icon.icns
   └── icon.png
   ```

3. **Rebuild the application**:
   ```bash
   npm run dist-win
   ```

### Modifying Application Settings

Edit `main.js` to change:
- Window size
- Application title
- Default port
- Database location

## 📊 Features Included

✅ **Data Management**
- Add recruitment records
- View all data with search
- Clear all data
- Auto-calculate days between dates

✅ **Dashboard**
- Total records count
- Unique recruiters count
- Unique clients count
- Unique positions count

✅ **Charts & Analytics**
- BDM-wise positions chart
- CVs shared chart
- Recruiters distribution chart
- Performance comparison chart

✅ **User Interface**
- Modern, responsive design
- Form validation
- Success/error messages
- Modal data viewer

## 🔒 Security Considerations

1. **Data Storage**: All data is stored locally in SQLite
2. **No Internet Required**: Works completely offline
3. **No Data Transmission**: No data sent to external servers
4. **Local Database**: Database file is in the application folder

## 📈 Future Enhancements

Potential improvements:
- [ ] Export data to Excel
- [ ] Import data from Excel
- [ ] Backup/restore functionality
- [ ] User authentication
- [ ] Multi-user support
- [ ] Advanced reporting
- [ ] Email integration

## 🆘 Support

If you encounter issues:

1. **Check the console** for error messages
2. **Verify all files** are present in the dist folder
3. **Test on a clean system** to isolate issues
4. **Check system requirements** (Windows 10/11)

## 📝 Notes

- The portable application is self-contained
- No installation required on target computers
- Database is created automatically on first run
- Application can be run from USB drive
- All dependencies are bundled with the executable

---

**Happy Recruiting! 🎉** 