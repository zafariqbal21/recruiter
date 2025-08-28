const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// Function to convert Excel date serial number to readable date
function excelDateToJSDate(excelDate) {
    if (!excelDate || excelDate === '') return '';
    
    // If it's already a string, return as is
    if (typeof excelDate === 'string') return excelDate;
    
    // If it's a number (Excel serial date), convert it
    if (typeof excelDate === 'number') {
        // Excel dates are number of days since 1900-01-01
        const utcDays = Math.floor(excelDate - 25569);
        const utcValue = utcDays * 86400;
        const dateInfo = new Date(utcValue * 1000);
        
        // Format as YYYY-MM-DD
        const year = dateInfo.getUTCFullYear();
        const month = String(dateInfo.getUTCMonth() + 1).padStart(2, '0');
        const day = String(dateInfo.getUTCDate()).padStart(2, '0');
        
        return `${year}-${month}-${day}`;
    }
    
    return '';
}

// Read the Excel file
const excelFile = path.join(__dirname, 'Postions.xlsx');

try {
    console.log('Reading Excel file:', excelFile);
    
    // Check if file exists
    if (!fs.existsSync(excelFile)) {
        console.error('Excel file not found:', excelFile);
        process.exit(1);
    }

    // Read the workbook
    const workbook = XLSX.readFile(excelFile);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert to JSON
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    console.log('Excel data loaded. Rows:', jsonData.length);
    
    if (jsonData.length < 2) {
        console.error('No data found in Excel file');
        process.exit(1);
    }

    // Get headers (first row)
    const headers = jsonData[0];
    console.log('Headers:', headers);
    
    // Process data rows (skip header row)
    const records = jsonData.slice(1).map((row, index) => {
        const record = {
            id: Date.now() + index, // Generate unique ID
            created_at: new Date().toISOString()
        };
        
        // Map Excel columns to our expected format
        headers.forEach((header, colIndex) => {
            if (header && row[colIndex] !== undefined) {
                const cleanHeader = header.trim().replace(/\s+/g, ' ');
                
                // Map Excel headers to our expected field names
                let fieldName = cleanHeader.toLowerCase();
                
                // Handle specific field mappings
                switch (fieldName) {
                    case 'recruiter':
                        record.recruiter = row[colIndex] || '';
                        break;
                    case 'bdm':
                        record.bdm = row[colIndex] || '';
                        break;
                    case 'client name':
                        record.client_name = row[colIndex] || '';
                        break;
                    case 'position name':
                        record.position_name = row[colIndex] || '';
                        break;
                    case 'no  of position':
                    case 'no of position':
                    case 'no of positions':
                        record.no_of_position = parseInt(row[colIndex]) || 0;
                        break;
                    case 'requisition logged date':
                        record.requisition_logged_date = excelDateToJSDate(row[colIndex]);
                        break;
                    case 'cvs shared  date':
                    case 'cvs shared date':
                    case 'cvs shared':
                        record.cvs_shared_date = excelDateToJSDate(row[colIndex]);
                        break;
                    case 'number of cvs':
                    case 'number of cv':
                        record.number_of_cvs = parseInt(row[colIndex]) || 0;
                        break;
                    case 'position on hold date':
                    case 'position on hold':
                        record.position_on_hold_date = excelDateToJSDate(row[colIndex]);
                        break;
                    case 'days':
                        record.days = parseInt(row[colIndex]) || 0;
                        break;
                    case 'remarks':
                        record.remarks = row[colIndex] || '';
                        break;
                    default:
                        // Try to match by partial name
                        if (cleanHeader.includes('recruiter')) {
                            record.recruiter = row[colIndex] || '';
                        } else if (cleanHeader.includes('bdm')) {
                            record.bdm = row[colIndex] || '';
                        } else if (cleanHeader.includes('client')) {
                            record.client_name = row[colIndex] || '';
                        } else if (cleanHeader.includes('position')) {
                            if (cleanHeader.includes('name')) {
                                record.position_name = row[colIndex] || '';
                            } else if (cleanHeader.includes('hold')) {
                                record.position_on_hold_date = excelDateToJSDate(row[colIndex]);
                            } else if (cleanHeader.includes('number') || cleanHeader.includes('no')) {
                                record.no_of_position = parseInt(row[colIndex]) || 0;
                            }
                        } else if (cleanHeader.includes('requisition')) {
                            record.requisition_logged_date = excelDateToJSDate(row[colIndex]);
                        } else if (cleanHeader.includes('cvs') || cleanHeader.includes('cv')) {
                            if (cleanHeader.includes('shared')) {
                                record.cvs_shared_date = excelDateToJSDate(row[colIndex]);
                            } else if (cleanHeader.includes('number')) {
                                record.number_of_cvs = parseInt(row[colIndex]) || 0;
                            }
                        } else if (cleanHeader.includes('days')) {
                            record.days = parseInt(row[colIndex]) || 0;
                        } else if (cleanHeader.includes('remarks')) {
                            record.remarks = row[colIndex] || '';
                        }
                }
            }
        });
        
        return record;
    }).filter(record => {
        // Only include records that have at least some meaningful data
        return record.recruiter || record.bdm || record.client_name || record.position_name;
    });

    console.log(`Processed ${records.length} records from Excel file`);
    
    // Save the extracted data
    const outputFile = path.join(__dirname, 'extracted-data.json');
    fs.writeFileSync(outputFile, JSON.stringify(records, null, 2));
    
    console.log('Data extracted and saved to:', outputFile);
    console.log('Sample record:', records[0]);
    
    // Also save as a JavaScript file for easy inclusion
    const jsOutputFile = path.join(__dirname, 'extracted-data.js');
    const jsContent = `// Extracted data from Excel file
const extractedData = ${JSON.stringify(records, null, 2)};

module.exports = extractedData;`;
    
    fs.writeFileSync(jsOutputFile, jsContent);
    console.log('Data also saved as JavaScript module:', jsOutputFile);
    
} catch (error) {
    console.error('Error processing Excel file:', error);
    process.exit(1);
} 