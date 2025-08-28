const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');

let mainWindow;
let server;
let db;

// Database setup
const dbPath = path.join(__dirname, 'recruitment.db');
db = new sqlite3.Database(dbPath);

// Create database table
db.serialize(() => {
    const createTableSQL = `
        CREATE TABLE IF NOT EXISTS recruitment_data (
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
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `;
    db.run(createTableSQL);
});

// Express server setup
const expressApp = express();
const PORT = 3000;

expressApp.use(cors());
expressApp.use(bodyParser.json());
expressApp.use(express.static(path.join(__dirname, 'public')));

// API Routes
expressApp.get('/api/records', (req, res) => {
    db.all('SELECT * FROM recruitment_data ORDER BY created_at DESC', [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

expressApp.post('/api/records', (req, res) => {
    const data = req.body;
    const sql = `
        INSERT INTO recruitment_data 
        (recruiter, bdm, client_name, position_name, no_of_position, 
         requisition_logged_date, cvs_shared_date, number_of_cvs, 
         position_on_hold_date, days, remarks)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    db.run(sql, [
        data.recruiter, data.bdm, data.client_name, data.position_name, 
        data.no_of_position, data.requisition_logged_date, data.cvs_shared_date,
        data.number_of_cvs, data.position_on_hold_date, data.days, data.remarks
    ], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ id: this.lastID, message: 'Record created successfully' });
    });
});

expressApp.delete('/api/records/:id', (req, res) => {
    db.run('DELETE FROM recruitment_data WHERE id = ?', [req.params.id], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Record deleted successfully' });
    });
});

expressApp.delete('/api/records', (req, res) => {
    db.run('DELETE FROM recruitment_data', [], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'All records deleted successfully' });
    });
});

expressApp.get('/api/stats', (req, res) => {
    const statsSQL = `
        SELECT 
            COUNT(*) as total_records,
            COUNT(DISTINCT recruiter) as unique_recruiters,
            COUNT(DISTINCT client_name) as unique_clients,
            COUNT(DISTINCT position_name) as unique_positions
        FROM recruitment_data
    `;
    
    db.get(statsSQL, [], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(row);
    });
});

expressApp.get('/api/options', (req, res) => {
    const optionsSQL = `
        SELECT 
            GROUP_CONCAT(DISTINCT recruiter) as recruiters,
            GROUP_CONCAT(DISTINCT bdm) as bdms,
            GROUP_CONCAT(DISTINCT client_name) as clients,
            GROUP_CONCAT(DISTINCT position_name) as positions
        FROM recruitment_data
    `;
    
    db.get(optionsSQL, [], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        const options = {
            recruiters: row.recruiters ? row.recruiters.split(',') : [],
            bdms: row.bdms ? row.bdms.split(',') : [],
            clients: row.clients ? row.clients.split(',') : [],
            positions: row.positions ? row.positions.split(',') : []
        };
        res.json(options);
    });
});

expressApp.get('/api/search', (req, res) => {
    const { query, field } = req.query;
    let sql = 'SELECT * FROM recruitment_data';
    let params = [];
    
    if (query && field) {
        sql += ` WHERE ${field} LIKE ?`;
        params.push(`%${query}%`);
    } else if (query) {
        sql += ` WHERE recruiter LIKE ? OR bdm LIKE ? OR client_name LIKE ? OR position_name LIKE ?`;
        params.push(`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`);
    }
    
    sql += ' ORDER BY created_at DESC';
    
    db.all(sql, params, (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// BDM Statistics API endpoints
expressApp.get('/api/bdm-stats', (req, res) => {
    const bdmStatsSQL = `
        SELECT
            bdm,
            COUNT(*) as total_positions,
            COUNT(CASE WHEN cvs_shared_date IS NOT NULL AND cvs_shared_date != '' THEN 1 END) as cvs_shared,
            COUNT(DISTINCT recruiter) as unique_recruiters,
            SUM(no_of_position) as total_positions_count,
            SUM(CASE WHEN number_of_cvs IS NOT NULL THEN number_of_cvs ELSE 0 END) as total_cvs_shared
        FROM recruitment_data
        GROUP BY bdm
        ORDER BY total_positions DESC
    `;

    db.all(bdmStatsSQL, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

expressApp.get('/api/bdm-positions', (req, res) => {
    const bdmPositionsSQL = `
        SELECT
            bdm,
            position_name,
            COUNT(*) as position_count,
            SUM(no_of_position) as total_positions
        FROM recruitment_data
        GROUP BY bdm, position_name
        ORDER BY bdm, position_count DESC
    `;

    db.all(bdmPositionsSQL, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

expressApp.get('/api/bdm-recruiters', (req, res) => {
    const bdmRecruitersSQL = `
        SELECT
            bdm,
            recruiter,
            COUNT(*) as recruiter_count,
            COUNT(CASE WHEN cvs_shared_date IS NOT NULL AND cvs_shared_date != '' THEN 1 END) as cvs_shared_count
        FROM recruitment_data
        GROUP BY bdm, recruiter
        ORDER BY bdm, recruiter_count DESC
    `;

    db.all(bdmRecruitersSQL, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Start the server
server = expressApp.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            enableRemoteModule: false
        },
        icon: path.join(__dirname, 'assets', 'icon.png'),
        title: 'Recruitment Manager',
        show: false
    });

    mainWindow.loadURL(`http://localhost:${PORT}`);

    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    // Create menu
    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'Exit',
                    accelerator: 'CmdOrCtrl+Q',
                    click: () => {
                        app.quit();
                    }
                }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'forceReload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                { role: 'resetZoom' },
                { role: 'zoomIn' },
                { role: 'zoomOut' },
                { type: 'separator' },
                { role: 'togglefullscreen' }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});

app.on('before-quit', () => {
    if (server) {
        server.close();
    }
    if (db) {
        db.close();
    }
}); 