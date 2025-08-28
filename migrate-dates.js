const fs = require('fs');

// Function to convert Excel serial number to ISO date
function excelSerialToDate(serial) {
    if (typeof serial === 'number' && serial > 1000) {
        // Excel dates start from 1900-01-01, but Excel incorrectly treats 1900 as a leap year
        // So we need to adjust for this
        const excelEpoch = new Date(1900, 0, 1);
        const days = serial - 2; // Subtract 2 to account for Excel's leap year bug
        const date = new Date(excelEpoch.getTime() + days * 24 * 60 * 60 * 1000);
        return date.toISOString().split('T')[0];
    }
    return null;
}

// Function to parse text-based dates and convert to ISO format
function parseTextDate(textDate) {
    if (!textDate || typeof textDate !== 'string') return null;
    
    // Handle ISO format dates (already correct)
    if (/^\d{4}-\d{2}-\d{2}$/.test(textDate)) {
        return textDate;
    }
    
    // Handle text-based dates like "11 Feb, 5 March, 3 March"
    const dateParts = textDate.split(',').map(part => part.trim());
    const months = {
        'jan': '01', 'january': '01',
        'feb': '02', 'february': '02',
        'mar': '03', 'march': '03',
        'apr': '04', 'april': '04',
        'may': '05',
        'jun': '06', 'june': '06',
        'jul': '07', 'july': '07',
        'aug': '08', 'august': '08',
        'sep': '09', 'september': '09',
        'oct': '10', 'october': '10',
        'nov': '11', 'november': '11',
        'dec': '12', 'december': '12'
    };
    
    const parsedDates = [];
    
    dateParts.forEach(part => {
        // Extract day and month from parts like "11 Feb" or "5 March"
        const match = part.match(/(\d{1,2})\s+([a-zA-Z]+)/i);
        if (match) {
            const day = match[1].padStart(2, '0');
            const monthName = match[2].toLowerCase();
            const month = months[monthName];
            
            if (month) {
                // Assume current year or next year if month is in the past
                const currentYear = new Date().getFullYear();
                const currentMonth = new Date().getMonth() + 1;
                
                let year = currentYear;
                if (parseInt(month) < currentMonth) {
                    year = currentYear + 1;
                }
                
                const isoDate = `${year}-${month}-${day}`;
                parsedDates.push(isoDate);
            }
        }
    });
    
    return parsedDates.length > 0 ? parsedDates : null;
}

// Function to migrate the data
function migrateData() {
    try {
        // Read the existing data
        const data = JSON.parse(fs.readFileSync('extracted-data.json', 'utf8'));
        
        console.log(`Processing ${data.length} records...`);
        
        let migratedCount = 0;
        let skippedCount = 0;
        let excelSerialCount = 0;
        
        data.forEach(record => {
            if (record.cvs_shared_date && !record.cvs_shared_dates) {
                let parsedDates = null;
                
                // Check if it's an Excel serial number
                if (typeof record.cvs_shared_date === 'number' && record.cvs_shared_date > 1000) {
                    const isoDate = excelSerialToDate(record.cvs_shared_date);
                    if (isoDate) {
                        parsedDates = [isoDate];
                        excelSerialCount++;
                    }
                } else {
                    // Try to parse as text date
                    parsedDates = parseTextDate(record.cvs_shared_date);
                }
                
                if (parsedDates) {
                    if (Array.isArray(parsedDates)) {
                        // Multiple dates
                        record.cvs_shared_dates = parsedDates;
                        record.cvs_shared_date = parsedDates[0]; // Keep first date for backward compatibility
                    } else {
                        // Single date
                        record.cvs_shared_dates = [parsedDates];
                        record.cvs_shared_date = parsedDates;
                    }
                    migratedCount++;
                } else {
                    skippedCount++;
                    console.log(`Skipped: ${record.cvs_shared_date}`);
                }
            }
        });
        
        console.log(`\nMigration complete!`);
        console.log(`Migrated: ${migratedCount} records`);
        console.log(`Excel serial numbers converted: ${excelSerialCount} records`);
        console.log(`Skipped: ${skippedCount} records`);
        
        // Write the migrated data
        fs.writeFileSync('recruitment-data.json', JSON.stringify(data, null, 2));
        console.log(`\nData saved to recruitment-data.json`);
        
        // Show sample of migrated data
        console.log(`\nSample migrated record:`);
        const sample = data.find(r => r.cvs_shared_dates);
        if (sample) {
            console.log(`Position: ${sample.position_name}`);
            console.log(`Old format: ${sample.cvs_shared_date}`);
            console.log(`New format: ${JSON.stringify(sample.cvs_shared_dates)}`);
        }
        
    } catch (error) {
        console.error('Error during migration:', error);
    }
}

// Run the migration
migrateData();
