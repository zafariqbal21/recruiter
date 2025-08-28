const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Database setup
const db = new sqlite3.Database('./recruitment.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database');
        initDatabase();
    }
});

// Initialize database tables
function initDatabase() {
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
            cvs_shared_first_batch_date TEXT,
            number_of_cvs INTEGER,
            position_on_hold_date TEXT,
            days INTEGER,
            remarks TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `;

    db.run(createTableSQL, (err) => {
        if (err) {
            console.error('Error creating table:', err.message);
        } else {
            console.log('Recruitment data table ready');
            // Add new column to existing tables if it doesn't exist
            addNewColumnIfNotExists();
        }
    });
}

// Add new column to existing tables
function addNewColumnIfNotExists() {
    const addColumnSQL = `
        ALTER TABLE recruitment_data 
        ADD COLUMN cvs_shared_first_batch_date TEXT
    `;
    
    db.run(addColumnSQL, (err) => {
        if (err) {
            // Column might already exist, which is fine
            console.log('Column cvs_shared_first_batch_date already exists or added successfully');
        } else {
            console.log('Added new column: cvs_shared_first_batch_date');
        }
    });
}

// API Routes

// Get all records
app.get('/api/records', (req, res) => {
    const sql = 'SELECT * FROM recruitment_data ORDER BY created_at DESC';
    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Get single record
app.get('/api/records/:id', (req, res) => {
    const sql = 'SELECT * FROM recruitment_data WHERE id = ?';
    db.get(sql, [req.params.id], (err, row) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (!row) {
            res.status(404).json({ error: 'Record not found' });
            return;
        }
        res.json(row);
    });
});

// Create new record
app.post('/api/records', (req, res) => {
    const {
        recruiter,
        bdm,
        client_name,
        position_name,
        no_of_position,
        requisition_logged_date,
        cvs_shared_date,
        cvs_shared_first_batch_date,
        number_of_cvs,
        position_on_hold_date,
        days,
        remarks
    } = req.body;

    const sql = `
        INSERT INTO recruitment_data (
            recruiter, bdm, client_name, position_name, no_of_position,
            requisition_logged_date, cvs_shared_date, cvs_shared_first_batch_date, number_of_cvs,
            position_on_hold_date, days, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
        recruiter, bdm, client_name, position_name, no_of_position,
        requisition_logged_date, cvs_shared_date, cvs_shared_first_batch_date, number_of_cvs,
        position_on_hold_date, days, remarks
    ];

    db.run(sql, params, function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({
            id: this.lastID,
            message: 'Record created successfully'
        });
    });
});

// Update record
app.put('/api/records/:id', (req, res) => {
    const {
        recruiter,
        bdm,
        client_name,
        position_name,
        no_of_position,
        requisition_logged_date,
        cvs_shared_date,
        cvs_shared_first_batch_date,
        number_of_cvs,
        position_on_hold_date,
        days,
        remarks
    } = req.body;

    const sql = `
        UPDATE recruitment_data SET
            recruiter = ?, bdm = ?, client_name = ?, position_name = ?,
            no_of_position = ?, requisition_logged_date = ?, cvs_shared_date = ?,
            cvs_shared_first_batch_date = ?, number_of_cvs = ?, position_on_hold_date = ?, days = ?, remarks = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    `;

    const params = [
        recruiter, bdm, client_name, position_name, no_of_position,
        requisition_logged_date, cvs_shared_date, cvs_shared_first_batch_date, number_of_cvs,
        position_on_hold_date, days, remarks, req.params.id
    ];

    db.run(sql, params, function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ error: 'Record not found' });
            return;
        }
        res.json({ message: 'Record updated successfully' });
    });
});

// Delete record
app.delete('/api/records/:id', (req, res) => {
    const sql = 'DELETE FROM recruitment_data WHERE id = ?';
    db.run(sql, [req.params.id], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        if (this.changes === 0) {
            res.status(404).json({ error: 'Record not found' });
            return;
        }
        res.json({ message: 'Record deleted successfully' });
    });
});

// Delete all records
app.delete('/api/records', (req, res) => {
    const sql = 'DELETE FROM recruitment_data';
    db.run(sql, [], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: `All records deleted (${this.changes} records)` });
    });
});

// Search records
app.get('/api/search', (req, res) => {
    const { query, field } = req.query;
    
    let sql = 'SELECT * FROM recruitment_data';
    let params = [];

    if (query) {
        if (field) {
            sql += ` WHERE ${field} LIKE ?`;
            params.push(`%${query}%`);
        } else {
            sql += ` WHERE recruiter LIKE ? OR bdm LIKE ? OR client_name LIKE ? OR position_name LIKE ? OR remarks LIKE ?`;
            params.push(`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`);
        }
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

// Get statistics
app.get('/api/stats', (req, res) => {
    const statsSQL = `
        SELECT 
            COUNT(*) as total_records,
            COUNT(DISTINCT recruiter) as unique_recruiters,
            COUNT(DISTINCT bdm) as unique_bdms,
            COUNT(DISTINCT client_name) as unique_clients,
            COUNT(DISTINCT position_name) as unique_positions
        FROM recruitment_data
    `;

    db.get(statsSQL, [], (err, stats) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(stats);
    });
});

// Get BDM-wise statistics for charts
app.get('/api/bdm-stats', (req, res) => {
    const bdmStatsSQL = `
        SELECT 
            bdm,
            COUNT(*) as total_positions,
            COUNT(CASE WHEN (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '') THEN 1 END) as cvs_shared,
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

// Get BDM-wise positions breakdown
app.get('/api/bdm-positions', (req, res) => {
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

// Get BDM-wise recruiters breakdown
app.get('/api/bdm-recruiters', (req, res) => {
    const bdmRecruitersSQL = `
        SELECT 
            bdm,
            recruiter,
            COUNT(*) as recruiter_count,
            COUNT(CASE WHEN (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '') THEN 1 END) as cvs_shared_count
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

// Get unique values for dropdowns
app.get('/api/options', (req, res) => {
    const optionsSQL = `
        SELECT 
            (SELECT GROUP_CONCAT(DISTINCT recruiter) FROM recruitment_data) as recruiters,
            (SELECT GROUP_CONCAT(DISTINCT bdm) FROM recruitment_data) as bdms,
            (SELECT GROUP_CONCAT(DISTINCT client_name) FROM recruitment_data) as clients,
            (SELECT GROUP_CONCAT(DISTINCT position_name) FROM recruitment_data) as positions
    `;

    db.get(optionsSQL, [], (err, options) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        
        // Parse the comma-separated values into arrays
        const result = {
            recruiters: options.recruiters ? options.recruiters.split(',') : [],
            bdms: options.bdms ? options.bdms.split(',') : [],
            clients: options.clients ? options.clients.split(',') : [],
            positions: options.positions ? options.positions.split(',') : []
        };
        
        res.json(result);
    });
});

// Chart API Endpoints

// Get turnaround time data
app.get('/api/turnaround-time', (req, res) => {
    const sql = `
        SELECT 
            bdm,
            COUNT(*) as total_positions,
            AVG(CASE 
                WHEN (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') 
                AND requisition_logged_date IS NOT NULL AND requisition_logged_date != ''
                THEN CAST((julianday(cvs_shared_first_batch_date) - julianday(requisition_logged_date)) AS INTEGER)
                WHEN (cvs_shared_date IS NOT NULL AND cvs_shared_date != '') 
                AND requisition_logged_date IS NOT NULL AND requisition_logged_date != ''
                THEN CAST((julianday(cvs_shared_date) - julianday(requisition_logged_date)) AS INTEGER)
                ELSE NULL 
            END) as avg_turnaround_days
        FROM recruitment_data 
        WHERE (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '')
           OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '')
        GROUP BY bdm 
        ORDER BY avg_turnaround_days ASC
    `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Get resume volume closures data
app.get('/api/resume-volume-closures', (req, res) => {
    const sql = `
        SELECT 
            bdm,
            COUNT(*) as total_positions,
            COUNT(CASE WHEN (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '') THEN 1 END) as cvs_shared_count,
            COUNT(CASE WHEN position_on_hold_date IS NOT NULL AND position_on_hold_date != '' THEN 1 END) as on_hold_count,
            COUNT(CASE WHEN days IS NOT NULL AND days > 0 THEN 1 END) as closed_count
        FROM recruitment_data 
        GROUP BY bdm 
        ORDER BY total_positions DESC
    `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Get position hold timeline data
app.get('/api/position-hold-timeline', (req, res) => {
    const sql = `
        SELECT 
            bdm,
            COUNT(*) as total_positions,
            AVG(CASE 
                WHEN position_on_hold_date IS NOT NULL AND position_on_hold_date != '' 
                AND (
                    (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '')
                    OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '')
                )
                THEN CAST((julianday(position_on_hold_date) - julianday(COALESCE(cvs_shared_first_batch_date, cvs_shared_date))) AS INTEGER)
                ELSE NULL 
            END) as avg_hold_days,
            MIN(CASE 
                WHEN position_on_hold_date IS NOT NULL AND position_on_hold_date != '' 
                AND (
                    (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '')
                    OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '')
                )
                THEN CAST((julianday(position_on_hold_date) - julianday(COALESCE(cvs_shared_first_batch_date, cvs_shared_date))) AS INTEGER)
                ELSE NULL 
            END) as min_hold_days,
            MAX(CASE 
                WHEN position_on_hold_date IS NOT NULL AND position_on_hold_date != '' 
                AND (
                    (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '')
                    OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '')
                )
                THEN CAST((julianday(position_on_hold_date) - julianday(COALESCE(cvs_shared_first_batch_date, cvs_shared_date))) AS INTEGER)
                ELSE NULL 
            END) as max_hold_days
        FROM recruitment_data 
        WHERE position_on_hold_date IS NOT NULL AND position_on_hold_date != ''
        AND (
            (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '')
            OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '')
        )
        GROUP BY bdm 
        ORDER BY avg_hold_days ASC
    `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Get recruiter performance matrix data
app.get('/api/recruiter-performance-matrix', (req, res) => {
    const sql = `
        SELECT 
            recruiter,
            COUNT(*) as total_positions,
            COUNT(CASE WHEN (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '') THEN 1 END) as cvs_shared_count,
            AVG(CASE 
                WHEN (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') 
                AND requisition_logged_date IS NOT NULL AND requisition_logged_date != ''
                THEN CAST((julianday(cvs_shared_first_batch_date) - julianday(requisition_logged_date)) AS INTEGER)
                WHEN (cvs_shared_date IS NOT NULL AND cvs_shared_date != '') 
                AND requisition_logged_date IS NOT NULL AND requisition_logged_date != ''
                THEN CAST((julianday(cvs_shared_date) - julianday(requisition_logged_date)) AS INTEGER)
                ELSE NULL 
            END) as avg_response_time,
            COUNT(CASE WHEN days IS NOT NULL AND days > 0 THEN 1 END) as closed_positions
        FROM recruitment_data 
        GROUP BY recruiter 
        ORDER BY cvs_shared_count DESC
    `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Get resumes by recruiter data
app.get('/api/resumes-by-recruiter', (req, res) => {
    const sql = `
        SELECT 
            recruiter,
            COUNT(*) as total_positions,
            SUM(COALESCE(number_of_cvs, 0)) as total_cvs,
            AVG(COALESCE(number_of_cvs, 0)) as avg_cvs_per_position,
            COUNT(CASE WHEN number_of_cvs > 0 THEN 1 END) as positions_with_cvs
        FROM recruitment_data 
        GROUP BY recruiter 
        ORDER BY total_cvs DESC
    `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Get delayed hiring data
app.get('/api/delayed-hiring', (req, res) => {
    const sql = `
        SELECT 
            *,
            CASE 
                WHEN (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') 
                AND position_on_hold_date IS NOT NULL AND position_on_hold_date != ''
                AND CAST((julianday(position_on_hold_date) - julianday(cvs_shared_first_batch_date)) AS INTEGER) > 7
                WHEN (cvs_shared_date IS NOT NULL AND cvs_shared_date != '') 
                AND position_on_hold_date IS NOT NULL AND position_on_hold_date != ''
                AND CAST((julianday(position_on_hold_date) - julianday(cvs_shared_date)) AS INTEGER) > 7
                THEN 1 
                ELSE 0 
            END as is_delayed_hiring,
            CASE 
                WHEN (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') 
                AND position_on_hold_date IS NOT NULL AND position_on_hold_date != ''
                THEN CAST((julianday(position_on_hold_date) - julianday(cvs_shared_first_batch_date)) AS INTEGER)
                WHEN (cvs_shared_date IS NOT NULL AND cvs_shared_date != '') 
                AND position_on_hold_date IS NOT NULL AND position_on_hold_date != ''
                THEN CAST((julianday(position_on_hold_date) - julianday(cvs_shared_date)) AS INTEGER)
                ELSE NULL 
            END as days_delayed
        FROM recruitment_data 
        WHERE ((cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != ''))
        AND position_on_hold_date IS NOT NULL AND position_on_hold_date != ''
        ORDER BY days_delayed DESC
    `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Get recruiter workload data
app.get('/api/recruiter-workload', (req, res) => {
    const sql = `
        SELECT 
            recruiter,
            COUNT(*) as total_positions,
            COUNT(CASE WHEN (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '') THEN 1 END) as active_positions,
            COUNT(CASE WHEN position_on_hold_date IS NOT NULL AND position_on_hold_date != '' THEN 1 END) as on_hold_positions,
            COUNT(CASE WHEN days IS NOT NULL AND days > 0 THEN 1 END) as closed_positions
        FROM recruitment_data 
        GROUP BY recruiter 
        ORDER BY total_positions DESC
    `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Get fastest CV submissions data
app.get('/api/fastest-cv-submissions', (req, res) => {
    const sql = `
        SELECT 
            recruiter,
            bdm,
            position_name,
            requisition_logged_date,
            COALESCE(cvs_shared_first_batch_date, cvs_shared_date) as cvs_shared_date,
            CAST((julianday(COALESCE(cvs_shared_first_batch_date, cvs_shared_date)) - julianday(requisition_logged_date)) AS INTEGER) as days_to_cv
        FROM recruitment_data 
        WHERE (cvs_shared_first_batch_date IS NOT NULL AND cvs_shared_first_batch_date != '') OR (cvs_shared_date IS NOT NULL AND cvs_shared_date != '')
        AND requisition_logged_date IS NOT NULL AND requisition_logged_date != ''
        ORDER BY days_to_cv ASC
        LIMIT 20
    `;

    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// Serve the main application
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('API endpoints:');
    console.log('  GET  /api/records - Get all records');
    console.log('  POST /api/records - Create new record');
    console.log('  PUT  /api/records/:id - Update record');
    console.log('  DELETE /api/records/:id - Delete record');
    console.log('  GET  /api/search - Search records');
    console.log('  GET  /api/stats - Get statistics');
    console.log('  GET  /api/bdm-stats - Get BDM-wise statistics');
    console.log('  GET  /api/bdm-positions - Get BDM-wise positions');
    console.log('  GET  /api/bdm-recruiters - Get BDM-wise recruiters');
    console.log('  GET  /api/options - Get dropdown options');
    console.log('  GET  /api/turnaround-time - Get turnaround time data');
    console.log('  GET  /api/resume-volume-closures - Get resume volume data');
    console.log('  GET  /api/position-hold-timeline - Get position hold timeline');
    console.log('  GET  /api/recruiter-performance-matrix - Get recruiter performance');
    console.log('  GET  /api/resumes-by-recruiter - Get resumes by recruiter');
    console.log('  GET  /api/delayed-hiring - Get delayed hiring data');
    console.log('  GET  /api/recruiter-workload - Get recruiter workload');
    console.log('  GET  /api/fastest-cv-submissions - Get fastest CV submissions');
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('Database connection closed');
        }
        process.exit(0);
    });
}); 