# Recruitment Data Manager

A full-stack web application for managing recruitment data with a modern Node.js backend and responsive frontend. No Excel dependencies - everything runs within the application.

## 🚀 **Features**

### **Backend (Node.js + Express + SQLite)**
- **RESTful API**: Complete CRUD operations for recruitment data
- **SQLite Database**: Lightweight, file-based database
- **Search & Filter**: Advanced search across all fields
- **Statistics**: Real-time dashboard with data insights
- **Data Validation**: Server-side validation and error handling

### **Frontend (HTML + CSS + JavaScript)**
- **Modern UI**: Clean, responsive design with animations
- **Dashboard**: Real-time statistics and data overview
- **Form Management**: Intuitive data entry with validation
- **Data Viewing**: Searchable table with advanced filtering
- **Real-time Updates**: Live dashboard updates

## 📋 **Prerequisites**

- Node.js (v14 or higher)
- npm or yarn package manager

## 🛠️ **Installation**

1. **Clone or download the project files**

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **For development (with auto-restart)**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## 🏗️ **Project Structure**

```
recruitment-data-manager/
├── server.js              # Express.js server
├── package.json           # Dependencies and scripts
├── recruitment.db         # SQLite database (auto-created)
├── public/               # Frontend files
│   ├── index.html        # Main application page
│   ├── styles.css        # Styling and responsive design
│   └── script.js         # Frontend JavaScript
└── README.md             # This file
```

## 🎯 **API Endpoints**

### **Records Management**
- `GET /api/records` - Get all records
- `POST /api/records` - Create new record
- `PUT /api/records/:id` - Update record
- `DELETE /api/records/:id` - Delete specific record
- `DELETE /api/records` - Delete all records

### **Search & Analytics**
- `GET /api/search?query=term&field=field` - Search records
- `GET /api/stats` - Get dashboard statistics
- `GET /api/options` - Get unique values for dropdowns

## 📊 **Database Schema**

```sql
CREATE TABLE recruitment_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recruiter TEXT NOT NULL,
    bdm TEXT NOT NULL,
    client_name TEXT NOT NULL,
    position_name TEXT NOT NULL,
    no_of_position INTEGER NOT NULL,
    requisition_logged_date TEXT NOT NULL,
    cvs_shared_date TEXT,
    number_of_cvs INTEGER,
    position_on_hold_date TEXT,
    days INTEGER,
    remarks TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## 🎨 **User Interface**

### **Dashboard**
- **Statistics Cards**: Total records, unique recruiters, clients, positions
- **Action Buttons**: View all data, clear all data
- **Real-time Updates**: Live status messages

### **Data Entry Form**
- **Required Fields**: Recruiter, BDM, Client Name, Position Name, No of Position, Requisition Date
- **Optional Fields**: CVs Shared Date, Number of CVs, Position On Hold Date, Days, Remarks
- **Auto-calculation**: Days between dates
- **Validation**: Client-side and server-side validation

### **Data Viewing**
- **Searchable Table**: View all records with search and filter
- **Advanced Search**: Search across all fields or specific fields
- **Responsive Design**: Works on desktop, tablet, and mobile

## 🔧 **Configuration**

### **Environment Variables**
- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment (development/production)

### **Database**
- **SQLite**: File-based database (`recruitment.db`)
- **Auto-creation**: Database and tables created automatically
- **Persistent**: Data survives server restarts

## 🚀 **Usage**

### **1. Start the Application**
```bash
npm start
```

### **2. Access the Application**
Open `http://localhost:3000` in your browser

### **3. Add Data**
1. Fill out the recruitment form
2. Click "Submit Data"
3. View real-time dashboard updates

### **4. View and Search Data**
1. Click "View All Data" to see all records
2. Use the search box to find specific records
3. Use the filter dropdown for field-specific searches

### **5. Manage Data**
- **Clear Form**: Reset the data entry form
- **Clear All Data**: Remove all records (with confirmation)

## 🔍 **Search Capabilities**

### **Full-text Search**
- Search across all text fields simultaneously
- Case-insensitive matching
- Real-time results

### **Field-specific Search**
- Filter by Recruiter, BDM, Client Name, or Position Name
- Combine with text search for precise results

### **Advanced Queries**
- Search by date ranges
- Filter by numeric values
- Find records with specific criteria

## 📈 **Dashboard Statistics**

- **Total Records**: Number of recruitment entries
- **Unique Recruiters**: Count of different recruiters
- **Unique Clients**: Count of different clients
- **Unique Positions**: Count of different positions

## 🛡️ **Security Features**

- **Input Validation**: Server-side validation of all inputs
- **SQL Injection Protection**: Parameterized queries
- **Error Handling**: Graceful error messages
- **Data Integrity**: Database constraints and validation

## 🔄 **Data Management**

### **Adding Records**
- Form validation ensures data quality
- Auto-calculation of days between dates
- Real-time dashboard updates

### **Viewing Records**
- Searchable table with all records
- Advanced filtering options
- Responsive design for all devices

### **Data Export**
- All data stored in SQLite database
- Can be exported using database tools
- Backup and restore capabilities

## 🚨 **Troubleshooting**

### **Common Issues**

1. **Port Already in Use**
   ```bash
   # Change port in server.js or use different port
   PORT=3001 npm start
   ```

2. **Database Issues**
   ```bash
   # Delete recruitment.db and restart
   rm recruitment.db
   npm start
   ```

3. **CORS Issues**
   - CORS is enabled for local development
   - Check browser console for errors

4. **Node.js Version**
   - Ensure Node.js v14+ is installed
   - Check with `node --version`

### **Debug Mode**
```bash
# Enable debug logging
DEBUG=* npm start
```

## 🔮 **Future Enhancements**

### **Planned Features**
- **User Authentication**: Login system with roles
- **Data Export**: Export to Excel/CSV
- **Bulk Operations**: Import/export multiple records
- **Advanced Analytics**: Charts and reports
- **Email Notifications**: Automated alerts
- **API Documentation**: Swagger/OpenAPI docs

### **Technical Improvements**
- **Database Migration**: Version control for schema
- **Caching**: Redis for performance
- **Logging**: Structured logging with Winston
- **Testing**: Unit and integration tests
- **Docker**: Containerization for deployment

## 📞 **Support**

### **Getting Help**
1. Check the browser console for errors
2. Verify the server is running on port 3000
3. Check database file permissions
4. Review the API endpoints documentation

### **Development**
- **Backend**: Node.js, Express, SQLite
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Database**: SQLite with automatic migrations

## 🎉 **Benefits**

### **For Users**
- **No Excel Dependencies**: Everything runs in the browser
- **Real-time Updates**: Instant feedback and statistics
- **Advanced Search**: Find records quickly and efficiently
- **Data Integrity**: Validation and error handling
- **Responsive Design**: Works on all devices

### **For Developers**
- **Simple Setup**: Minimal dependencies
- **Easy Deployment**: Single server file
- **Extensible**: Modular architecture
- **Well-documented**: Clear API and code structure

## 📄 **License**

MIT License - feel free to use and modify as needed.

---

**Ready to manage your recruitment data efficiently? Start the server and begin adding your data!** 