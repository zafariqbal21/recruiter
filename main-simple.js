const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');

let mainWindow;
let server;

// Use user's documents folder for data storage
const userDataPath = path.join(process.env.USERPROFILE || process.env.HOME, 'Documents', 'Recruitment Manager');
const dataFile = path.join(userDataPath, 'recruitment-data.json');

// Ensure the directory exists
if (!fs.existsSync(userDataPath)) {
    fs.mkdirSync(userDataPath, { recursive: true });
}

// Initialize data file if it doesn't exist
if (!fs.existsSync(dataFile)) {
    // Load the extracted Excel data
    let initialData = [];
    try {
        const extractedDataPath = path.join(__dirname, 'extracted-data.js');
        if (fs.existsSync(extractedDataPath)) {
            // Import the extracted data
            const extractedData = require('./extracted-data.js');
            initialData = extractedData;
            console.log(`Loaded ${initialData.length} records from extracted Excel data`);
        } else {
            console.log('No extracted data found, starting with empty database');
        }
    } catch (error) {
        console.error('Error loading extracted data:', error);
        initialData = [];
    }
    
    fs.writeFileSync(dataFile, JSON.stringify(initialData, null, 2));
    console.log('Initialized data file with Excel data');
}

// Helper functions for data management
function readData() {
    try {
        const data = fs.readFileSync(dataFile, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading data:', error);
        return [];
    }
}

function writeData(data) {
    try {
        fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('Error writing data:', error);
        return false;
    }
}

// Express server setup
const expressApp = express();
const PORT = 3000;

expressApp.use(cors());
expressApp.use(bodyParser.json());
expressApp.use(express.static(path.join(__dirname, 'public')));

// API Routes
expressApp.get('/api/records', (req, res) => {
    try {
        const data = readData();
        res.json(data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

expressApp.post('/api/records', (req, res) => {
    try {
        const data = readData();
        const newRecord = {
            id: Date.now(),
            ...req.body,
            created_at: new Date().toISOString()
        };
        data.push(newRecord);
        writeData(data);
        res.json({ id: newRecord.id, message: 'Record created successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

expressApp.put('/api/records/:id', (req, res) => {
    try {
        const data = readData();
        const recordIndex = data.findIndex(record => record.id == req.params.id);
        
        if (recordIndex === -1) {
            return res.status(404).json({ error: 'Record not found' });
        }
        
        // Update the record while preserving the original id and created_at
        const updatedRecord = {
            ...data[recordIndex],
            ...req.body,
            id: data[recordIndex].id, // Preserve original ID
            created_at: data[recordIndex].created_at // Preserve original creation date
        };
        
        data[recordIndex] = updatedRecord;
        writeData(data);
        res.json({ message: 'Record updated successfully', record: updatedRecord });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

expressApp.delete('/api/records/:id', (req, res) => {
    try {
        const data = readData();
        const filteredData = data.filter(record => record.id != req.params.id);
        writeData(filteredData);
        res.json({ message: 'Record deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

expressApp.delete('/api/records', (req, res) => {
    try {
        writeData([]);
        res.json({ message: 'All records deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

expressApp.get('/api/stats', (req, res) => {
    try {
        const data = readData();
        const stats = {
            total_records: data.length,
            unique_recruiters: new Set(data.map(r => r.recruiter)).size,
            unique_clients: new Set(data.map(r => r.client_name)).size,
            unique_positions: new Set(data.map(r => r.position_name)).size
        };
        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

expressApp.get('/api/options', (req, res) => {
    try {
        const data = readData();
        const options = {
            recruiters: [...new Set(data.map(r => r.recruiter))],
            bdms: [...new Set(data.map(r => r.bdm))],
            clients: [...new Set(data.map(r => r.client_name))],
            positions: [...new Set(data.map(r => r.position_name))]
        };
        res.json(options);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

expressApp.get('/api/search', (req, res) => {
    try {
        const { query, field } = req.query;
        let data = readData();
        
        if (query && field) {
            data = data.filter(record => 
                record[field] && record[field].toLowerCase().includes(query.toLowerCase())
            );
        } else if (query) {
            data = data.filter(record => 
                record.recruiter?.toLowerCase().includes(query.toLowerCase()) ||
                record.bdm?.toLowerCase().includes(query.toLowerCase()) ||
                record.client_name?.toLowerCase().includes(query.toLowerCase()) ||
                record.position_name?.toLowerCase().includes(query.toLowerCase())
            );
        }
        
        res.json(data.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Turnaround Time Analysis API endpoint
expressApp.get('/api/turnaround-time', (req, res) => {
    try {
        const data = readData();
        const turnaroundStats = {};
        
        data.forEach(record => {
            // Only process records that have requisition logged date and CVs shared dates
            if (record.requisition_logged_date && (record.cvs_shared_dates || record.cvs_shared_date)) {
                let requisitionDate;
                
                // Parse requisition date
                try {
                    requisitionDate = new Date(record.requisition_logged_date);
                    if (isNaN(requisitionDate.getTime())) {
                        return; // Skip invalid date
                    }
                } catch (error) {
                    return; // Skip invalid date
                }
                
                // Handle multiple CVs shared dates
                let cvsDates = [];
                if (record.cvs_shared_dates && Array.isArray(record.cvs_shared_dates)) {
                    // New format: multiple dates
                    cvsDates = record.cvs_shared_dates.map(date => new Date(date)).filter(date => !isNaN(date.getTime()));
                } else if (record.cvs_shared_date) {
                    // Legacy format: single date
                    const cvsDate = new Date(record.cvs_shared_date);
                    if (!isNaN(cvsDate.getTime())) {
                        cvsDates = [cvsDate];
                    }
                }
                
                if (cvsDates.length === 0) {
                    return; // Skip if no valid CVs dates
                }
                
                // Calculate days from the earliest CVs shared date
                const earliestCvsDate = new Date(Math.min(...cvsDates.map(date => date.getTime())));
                const diffTime = Math.abs(earliestCvsDate - requisitionDate);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                // Skip if the difference is unreasonable (more than 365 days)
                if (diffDays > 365) {
                    return;
                }
                
                // Group by BDM
                if (!turnaroundStats[record.bdm]) {
                    turnaroundStats[record.bdm] = {
                        bdm: record.bdm,
                        total_positions: 0,
                        total_days: 0,
                        avg_turnaround_days: 0,
                        min_days: Infinity,
                        max_days: 0,
                        positions: []
                    };
                }
                
                turnaroundStats[record.bdm].total_positions++;
                turnaroundStats[record.bdm].total_days += diffDays;
                turnaroundStats[record.bdm].min_days = Math.min(turnaroundStats[record.bdm].min_days, diffDays);
                turnaroundStats[record.bdm].max_days = Math.max(turnaroundStats[record.bdm].max_days, diffDays);
                
                // Add position details
                turnaroundStats[record.bdm].positions.push({
                    position_name: record.position_name,
                    recruiter: record.recruiter,
                    client_name: record.client_name,
                    requisition_date: record.requisition_logged_date,
                    cvs_dates: record.cvs_shared_dates || [record.cvs_shared_date],
                    turnaround_days: diffDays
                });
            }
        });
        
        // Calculate averages and format the result
        const result = Object.values(turnaroundStats).map(stat => ({
            ...stat,
            avg_turnaround_days: stat.total_positions > 0 ? Math.round(stat.total_days / stat.total_positions) : 0,
            min_days: stat.min_days === Infinity ? 0 : stat.min_days
        })).sort((a, b) => b.avg_turnaround_days - a.avg_turnaround_days);
        
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Resume Volume vs. Closures Analysis API endpoint
expressApp.get('/api/resume-volume-closures', (req, res) => {
    try {
        const data = readData();
        const resumeVolumeData = [];

        data.forEach(record => {
            // Only process records that have CVs shared data
            if (record.number_of_cvs && record.number_of_cvs > 0) {
                // Determine closure status based on various indicators
                let closureStatus = 'Open';
                let closureReason = '';

                // Check if position is on hold
                if (record.position_on_hold_date) {
                    closureStatus = 'On Hold';
                    closureReason = 'Position on hold';
                }
                // Check if there are remarks indicating closure
                else if (record.remarks && record.remarks.toLowerCase().includes('closed')) {
                    closureStatus = 'Closed';
                    closureReason = 'Position closed';
                }
                // Check if there are remarks indicating filled
                else if (record.remarks && record.remarks.toLowerCase().includes('filled')) {
                    closureStatus = 'Filled';
                    closureReason = 'Position filled';
                }
                // Check if there are remarks indicating cancelled
                else if (record.remarks && record.remarks.toLowerCase().includes('cancelled')) {
                    closureStatus = 'Cancelled';
                    closureReason = 'Position cancelled';
                }
                // Check if days field indicates completion (more than 30 days since CVs shared)
                else if (record.days && record.days > 30) {
                    closureStatus = 'Stale';
                    closureReason = 'No activity for 30+ days';
                }

                resumeVolumeData.push({
                    position_name: record.position_name,
                    client_name: record.client_name,
                    bdm: record.bdm,
                    recruiter: record.recruiter,
                    number_of_cvs: record.number_of_cvs,
                    closure_status: closureStatus,
                    closure_reason: closureReason,
                    requisition_date: record.requisition_logged_date,
                    cvs_shared_date: record.cvs_shared_date,
                    days: record.days || 0,
                    remarks: record.remarks || ''
                });
            }
        });

        res.json(resumeVolumeData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Position Hold Timeline Analysis API endpoint
expressApp.get('/api/position-hold-timeline', (req, res) => {
    try {
        const data = readData();
        const positionHoldData = [];

        data.forEach(record => {
            // Only process records that have both requisition logged date and position on hold date
            if (record.requisition_logged_date && record.position_on_hold_date) {
                let requisitionDate, holdDate;
                
                // Parse requisition date
                try {
                    requisitionDate = new Date(record.requisition_logged_date);
                    if (isNaN(requisitionDate.getTime())) {
                        return; // Skip invalid date
                    }
                } catch (error) {
                    return; // Skip invalid date
                }
                
                // Parse position on hold date
                try {
                    holdDate = new Date(record.position_on_hold_date);
                    if (isNaN(holdDate.getTime())) {
                        return; // Skip invalid date
                    }
                } catch (error) {
                    return; // Skip invalid date
                }
                
                // Calculate days between requisition and hold
                const diffTime = Math.abs(holdDate - requisitionDate);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                // Skip if the difference is unreasonable (more than 365 days)
                if (diffDays > 365) {
                    return;
                }
                
                positionHoldData.push({
                    position_name: record.position_name,
                    client_name: record.client_name,
                    bdm: record.bdm,
                    recruiter: record.recruiter,
                    requisition_date: record.requisition_logged_date,
                    position_on_hold_date: record.position_on_hold_date,
                    days_to_hold: diffDays,
                    remarks: record.remarks || ''
                });
            }
        });

        // Group by BDM for analysis
        const bdmHoldStats = {};
        positionHoldData.forEach(item => {
            if (!bdmHoldStats[item.bdm]) {
                bdmHoldStats[item.bdm] = {
                    bdm: item.bdm,
                    total_positions: 0,
                    total_days: 0,
                    avg_days_to_hold: 0,
                    min_days: Infinity,
                    max_days: 0,
                    positions: []
                };
            }
            
            bdmHoldStats[item.bdm].total_positions++;
            bdmHoldStats[item.bdm].total_days += item.days_to_hold;
            bdmHoldStats[item.bdm].min_days = Math.min(bdmHoldStats[item.bdm].min_days, item.days_to_hold);
            bdmHoldStats[item.bdm].max_days = Math.max(bdmHoldStats[item.bdm].max_days, item.days_to_hold);
            bdmHoldStats[item.bdm].positions.push(item);
        });

        // Calculate averages and format the result
        const result = Object.values(bdmHoldStats).map(stat => ({
            ...stat,
            avg_days_to_hold: stat.total_positions > 0 ? Math.round(stat.total_days / stat.total_positions) : 0,
            min_days: stat.min_days === Infinity ? 0 : stat.min_days
        })).sort((a, b) => b.avg_days_to_hold - a.avg_days_to_hold);

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Recruiter Performance Matrix Analysis API endpoint
expressApp.get('/api/recruiter-performance-matrix', (req, res) => {
    try {
        const data = readData();
        const recruiterStats = {};

        data.forEach(record => {
            if (!recruiterStats[record.recruiter]) {
                recruiterStats[record.recruiter] = {
                    recruiter: record.recruiter,
                    total_positions: 0,
                    total_resumes: 0,
                    total_response_time: 0,
                    positions_with_response_time: 0,
                    avg_response_time: 0,
                    positions: []
                };
            }

            recruiterStats[record.recruiter].total_positions++;
            
            // Count resumes submitted
            if (record.number_of_cvs && record.number_of_cvs > 0) {
                recruiterStats[record.recruiter].total_resumes += record.number_of_cvs;
            }

            // Calculate response time (days between requisition logged and CVs shared)
            if (record.requisition_logged_date && record.cvs_shared_date) {
                let requisitionDate, cvsDate;
                
                try {
                    requisitionDate = new Date(record.requisition_logged_date);
                    cvsDate = new Date(record.cvs_shared_date);
                    
                    if (!isNaN(requisitionDate.getTime()) && !isNaN(cvsDate.getTime())) {
                        const diffTime = Math.abs(cvsDate - requisitionDate);
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        
                        // Skip unreasonable differences (more than 365 days)
                        if (diffDays <= 365) {
                            recruiterStats[record.recruiter].total_response_time += diffDays;
                            recruiterStats[record.recruiter].positions_with_response_time++;
                            
                            // Add position details
                            recruiterStats[record.recruiter].positions.push({
                                position_name: record.position_name,
                                client_name: record.client_name,
                                bdm: record.bdm,
                                requisition_date: record.requisition_logged_date,
                                cvs_shared_date: record.cvs_shared_date,
                                response_time_days: diffDays,
                                resumes_submitted: record.number_of_cvs || 0
                            });
                        }
                    }
                } catch (error) {
                    // Skip invalid dates
                }
            }
        });

        // Calculate averages and format the result
        const result = Object.values(recruiterStats).map(stat => ({
            ...stat,
            avg_response_time: stat.positions_with_response_time > 0 
                ? Math.round(stat.total_response_time / stat.positions_with_response_time) 
                : 0,
            avg_resumes_per_position: stat.total_positions > 0 
                ? Math.round(stat.total_resumes / stat.total_positions) 
                : 0
        })).sort((a, b) => {
            // Sort by performance score (lower response time and higher resumes = better performance)
            const aScore = (a.avg_response_time * 0.6) - (a.avg_resumes_per_position * 0.4);
            const bScore = (b.avg_response_time * 0.6) - (b.avg_resumes_per_position * 0.4);
            return aScore - bScore;
        });

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Resumes Shared by Recruiter Analysis API endpoint
expressApp.get('/api/resumes-by-recruiter', (req, res) => {
    try {
        const data = readData();
        const recruiterResumeStats = {};

        data.forEach(record => {
            if (!recruiterResumeStats[record.recruiter]) {
                recruiterResumeStats[record.recruiter] = {
                    recruiter: record.recruiter,
                    total_resumes: 0,
                    total_positions: 0,
                    avg_resumes_per_position: 0,
                    positions: []
                };
            }

            recruiterResumeStats[record.recruiter].total_positions++;
            
            // Count resumes submitted
            if (record.number_of_cvs && record.number_of_cvs > 0) {
                recruiterResumeStats[record.recruiter].total_resumes += record.number_of_cvs;
            }

            // Add position details
            recruiterResumeStats[record.recruiter].positions.push({
                position_name: record.position_name,
                client_name: record.client_name,
                bdm: record.bdm,
                resumes_submitted: record.number_of_cvs || 0,
                cvs_shared_dates: record.cvs_shared_dates || [record.cvs_shared_date],
                requisition_date: record.requisition_logged_date
            });
        });

        // Calculate averages and format the result
        const result = Object.values(recruiterResumeStats).map(stat => ({
            ...stat,
            avg_resumes_per_position: stat.total_positions > 0 
                ? Math.round(stat.total_resumes / stat.total_positions) 
                : 0
        })).sort((a, b) => b.total_resumes - a.total_resumes); // Sort by total resumes (descending)

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delayed Hiring Analysis API endpoint
expressApp.get('/api/delayed-hiring', (req, res) => {
    try {
        const data = readData();
        const delayedHiringData = [];
        


        data.forEach(record => {
            // Check if we have both CVs shared date and position on hold date
            // Note: We need to check for both old and new field names
            const hasCvsDate = record.cvs_shared_date || (record.cvs_shared_dates && record.cvs_shared_dates.length > 0);
            
            if (record.requisition_logged_date && hasCvsDate && record.position_on_hold_date) {
                let requisitionDate, cvsDate, holdDate;
                
                try {
                    requisitionDate = new Date(record.requisition_logged_date);
                    
                    // Handle multiple CVs shared dates - use the earliest one
                    let cvsDates = [];
                    if (record.cvs_shared_dates && Array.isArray(record.cvs_shared_dates)) {
                        cvsDates = record.cvs_shared_dates.map(date => new Date(date)).filter(date => !isNaN(date.getTime()));
                    } else if (record.cvs_shared_date) {
                        const cvsDate = new Date(record.cvs_shared_date);
                        if (!isNaN(cvsDate.getTime())) {
                            cvsDates = [cvsDate];
                        }
                    }
                    
                    holdDate = new Date(record.position_on_hold_date);
                    
                    if (!isNaN(requisitionDate.getTime()) && cvsDates.length > 0 && !isNaN(holdDate.getTime())) {
                        const earliestCvsDate = new Date(Math.min(...cvsDates.map(date => date.getTime())));
                        
                        // Calculate days from requisition to CVs shared
                        const daysToCvs = Math.ceil(Math.abs(earliestCvsDate - requisitionDate) / (1000 * 60 * 60 * 24));
                        
                        // Calculate days from CVs shared to position on hold
                        const daysFromCvsToHold = Math.ceil(Math.abs(holdDate - earliestCvsDate) / (1000 * 60 * 60 * 24));
                        
                        // Calculate total days from requisition to hold
                        const totalDaysToHold = Math.ceil(Math.abs(holdDate - requisitionDate) / (1000 * 60 * 60 * 24));
                        
                        // Skip unreasonable differences (more than 365 days)
                        if (daysToCvs <= 365 && daysFromCvsToHold <= 365 && totalDaysToHold <= 365) {
                            delayedHiringData.push({
                                position_name: record.position_name,
                                client_name: record.client_name,
                                bdm: record.bdm,
                                recruiter: record.recruiter,
                                requisition_date: record.requisition_logged_date,
                                cvs_shared_date: earliestCvsDate.toISOString().split('T')[0],
                                position_on_hold_date: record.position_on_hold_date,
                                days_to_cvs: daysToCvs,
                                days_from_cvs_to_hold: daysFromCvsToHold,
                                total_days_to_hold: totalDaysToHold,
                                resumes_submitted: record.number_of_cvs || 0,
                                // Flag for delayed hiring: CVs shared quickly but decision delayed
                                is_delayed_hiring: daysToCvs <= 14 && daysFromCvsToHold > 7
                            });
                        }
                    }
                } catch (error) {
                    // Skip invalid dates
                }
            }
        });

        // Sort by delay severity (highest delay after CVs shared)
        const result = delayedHiringData.sort((a, b) => b.days_from_cvs_to_hold - a.days_from_cvs_to_hold);

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Recruiter Workload Overview API endpoint
expressApp.get('/api/recruiter-workload', (req, res) => {
    try {
        const data = readData();
        const recruiterWorkloadStats = {};

        data.forEach(record => {
            if (!recruiterWorkloadStats[record.recruiter]) {
                recruiterWorkloadStats[record.recruiter] = {
                    recruiter: record.recruiter,
                    total_positions: 0,
                    positions: [],
                    months_worked: new Set()
                };
            }

            recruiterWorkloadStats[record.recruiter].total_positions++;
            
            // Add position details
            recruiterWorkloadStats[record.recruiter].positions.push({
                position_name: record.position_name,
                client_name: record.client_name,
                bdm: record.bdm,
                requisition_date: record.requisition_logged_date,
                status: record.status || 'Active'
            });

            // Track months worked based on requisition date
            if (record.requisition_logged_date) {
                try {
                    const requisitionDate = new Date(record.requisition_logged_date);
                    if (!isNaN(requisitionDate.getTime())) {
                        const monthKey = `${requisitionDate.getFullYear()}-${String(requisitionDate.getMonth() + 1).padStart(2, '0')}`;
                        recruiterWorkloadStats[record.recruiter].months_worked.add(monthKey);
                    }
                } catch (error) {
                    // Skip invalid dates
                }
            }
        });

        // Calculate averages and format the result
        const result = Object.values(recruiterWorkloadStats).map(stat => {
            const monthsCount = stat.months_worked.size;
            const avgPerMonth = monthsCount > 0 ? Math.round(stat.total_positions / monthsCount) : 0;
            
            return {
                ...stat,
                months_worked: monthsCount,
                avg_positions_per_month: avgPerMonth,
                workload_efficiency: avgPerMonth >= 5 ? 'High' : avgPerMonth >= 3 ? 'Medium' : 'Low'
            };
        }).sort((a, b) => b.total_positions - a.total_positions); // Sort by total positions (descending)

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Fastest CV Submissions API endpoint
expressApp.get('/api/fastest-cv-submissions', (req, res) => {
    try {
        const data = readData();
        const fastestSubmissions = [];

        data.forEach(record => {
            // Check if we have both requisition date and CVs shared date
            if (record.requisition_logged_date && (record.cvs_shared_date || (record.cvs_shared_dates && record.cvs_shared_dates.length > 0))) {
                let requisitionDate, cvsDate;
                
                try {
                    requisitionDate = new Date(record.requisition_logged_date);
                    
                    // Handle multiple CVs shared dates - use the earliest one
                    let cvsDates = [];
                    if (record.cvs_shared_dates && Array.isArray(record.cvs_shared_dates)) {
                        cvsDates = record.cvs_shared_dates.map(date => new Date(date)).filter(date => !isNaN(date.getTime()));
                    } else if (record.cvs_shared_date) {
                        const cvsDate = new Date(record.cvs_shared_date);
                        if (!isNaN(cvsDate.getTime())) {
                            cvsDates = [cvsDate];
                        }
                    }
                    
                    if (!isNaN(requisitionDate.getTime()) && cvsDates.length > 0) {
                        const earliestCvsDate = new Date(Math.min(...cvsDates.map(date => date.getTime())));
                        
                        // Calculate days from requisition to CVs shared
                        const diffTime = earliestCvsDate - requisitionDate;
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        
                        // Only include positions where CVs were shared within 2 days AFTER requisition
                        if (diffDays >= 0 && diffDays <= 2) {
                            let speedCategory, speedBadge;
                            if (diffDays === 0) {
                                speedCategory = 'same-day';
                                speedBadge = 'Same Day';
                            } else if (diffDays === 1) {
                                speedCategory = '1-day';
                                speedBadge = '1 Day';
                            } else {
                                speedCategory = '2-days';
                                speedBadge = '2 Days';
                            }
                            
                            fastestSubmissions.push({
                                position_name: record.position_name,
                                client_name: record.client_name,
                                bdm: record.bdm,
                                recruiter: record.recruiter,
                                requisition_date: record.requisition_logged_date,
                                cvs_shared_date: earliestCvsDate.toISOString().split('T')[0],
                                days_to_cvs: diffDays,
                                speed_category: speedCategory,
                                speed_badge: speedBadge,
                                resumes_submitted: record.number_of_cvs || 0,
                                status: record.status || 'Active'
                            });
                        }
                    }
                } catch (error) {
                    // Skip invalid dates
                }
            }
        });

        // Sort by speed (fastest first) and then by date (most recent first)
        const result = fastestSubmissions.sort((a, b) => {
            if (a.days_to_cvs !== b.days_to_cvs) {
                return a.days_to_cvs - b.days_to_cvs;
            }
            return new Date(b.requisition_date) - new Date(a.requisition_date);
        });

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Start the server
server = expressApp.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Data file location: ${dataFile}`);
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
}); 