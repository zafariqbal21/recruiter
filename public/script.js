// Recruitment Data Management with IndexedDB
class RecruitmentDataManager {
    constructor() {
        this.dbName = 'RecruitmentDB';
        this.dbVersion = 1;
        this.storeName = 'recruitmentData';
        this.db = null;
        this.initPromise = this.init();
    }

    async init() {
        try {
            this.db = await this.openDB();
            console.log('Database initialized successfully');
            return this.db;
        } catch (error) {
            console.error('Failed to initialize database:', error);
            throw error;
        }
    }

    openDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                if (!db.objectStoreNames.contains(this.storeName)) {
                    const store = db.createObjectStore(this.storeName, { 
                        keyPath: 'id', 
                        autoIncrement: true 
                    });
                    
                    // Create indexes for efficient searching
                    store.createIndex('recruiter', 'recruiter', { unique: false });
                    store.createIndex('bdm', 'bdm', { unique: false });
                    store.createIndex('clientName', 'clientName', { unique: false });
                    store.createIndex('positionName', 'positionName', { unique: false });
                    store.createIndex('date', 'requisitionLoggedDate', { unique: false });
                }
            };
        });
    }

    async ensureDB() {
        if (!this.db) {
            await this.initPromise;
        }
        return this.db;
    }

    async addRecord(data) {
        const db = await this.ensureDB();
        const transaction = db.transaction([this.storeName], 'readwrite');
        const store = transaction.objectStore(this.storeName);
        
        const record = {
            ...data,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        return new Promise((resolve, reject) => {
            const request = store.add(record);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAllRecords() {
        const db = await this.ensureDB();
        const transaction = db.transaction([this.storeName], 'readonly');
        const store = transaction.objectStore(this.storeName);
        
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => {
                console.log('Retrieved records:', request.result);
                resolve(request.result);
            };
            request.onerror = () => reject(request.error);
        });
    }

    async searchRecords(query, field = null) {
        const records = await this.getAllRecords();
        
        if (!query) return records;

        const searchTerm = query.toLowerCase();
        return records.filter(record => {
            if (field) {
                return record[field] && record[field].toLowerCase().includes(searchTerm);
            } else {
                // Search across all text fields
                const searchableFields = ['recruiter', 'bdm', 'clientName', 'positionName', 'remarks'];
                return searchableFields.some(field => 
                    record[field] && record[field].toLowerCase().includes(searchTerm)
                );
            }
        });
    }

    async deleteRecord(id) {
        const db = await this.ensureDB();
        const transaction = db.transaction([this.storeName], 'readwrite');
        const store = transaction.objectStore(this.storeName);
        
        return new Promise((resolve, reject) => {
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async clearAllData() {
        const db = await this.ensureDB();
        const transaction = db.transaction([this.storeName], 'readwrite');
        const store = transaction.objectStore(this.storeName);
        
        return new Promise((resolve, reject) => {
            const request = store.clear();
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async importFromExcel(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
                    
                    console.log('Excel data:', jsonData);
                    
                    if (jsonData.length < 2) {
                        reject(new Error('No data found in Excel file'));
                        return;
                    }

                    const headers = jsonData[0];
                    console.log('Headers:', headers);
                    
                    const records = jsonData.slice(1).map(row => {
                        const record = {};
                        headers.forEach((header, index) => {
                            if (header && row[index] !== undefined) {
                                // Clean up the header name to match our expected format
                                const cleanHeader = header.trim().replace(/\s+/g, ' ');
                                record[cleanHeader] = row[index];
                            }
                        });
                        return record;
                    });

                    console.log('Processed records:', records);

                    // Add records to database
                    let addedCount = 0;
                    for (const record of records) {
                        if (Object.keys(record).length > 0) {
                            await this.addRecord(record);
                            addedCount++;
                        }
                    }

                    console.log(`Added ${addedCount} records to database`);
                    resolve(addedCount);
                } catch (error) {
                    console.error('Import error:', error);
                    reject(error);
                }
            };
            reader.readAsArrayBuffer(file);
        });
    }

    async exportToExcel() {
        const records = await this.getAllRecords();
        const headers = [
            'Recruiter', 'BDM', 'Client Name', 'Position Name', 'No Of Position',
            'Requisition Logged Date', 'CVs Shared Date', 'Number Of CVs',
            'Position On Hold Date', 'Days', 'Remarks'
        ];

        const worksheet = XLSX.utils.json_to_sheet(records);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Recruitment Data');

        const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([excelBuffer], { 
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `Recruitment_Data_${new Date().toISOString().split('T')[0]}.xlsx`;
        link.click();
        URL.revokeObjectURL(url);
    }
}

// Global data manager instance
let dataManager;

// Charts management
class ChartsManager {
    constructor() {
        this.charts = {};
        this.colors = {
            primary: '#4F46E5',
            secondary: '#06B6D4',
            success: '#10B981',
            warning: '#F59E0B',
            danger: '#EF4444',
            info: '#8B5CF6',
            light: '#F3F4F6',
            dark: '#374151'
        };
    }

    async loadCharts() {
        try {
            await Promise.all([
                this.loadBDMChart(),
                this.loadRecruiterChart(),
                this.loadTurnaroundChart(),
                this.loadCVsChart()
            ]);
        } catch (error) {
            console.error('Error loading charts:', error);
        }
    }

    async loadBDMChart() {
        try {
            const response = await fetch('/api/bdm-stats');
            const data = await response.json();
            
            const ctx = document.getElementById('bdmChart').getContext('2d');
            
            if (this.charts.bdm) {
                this.charts.bdm.destroy();
            }

            this.charts.bdm = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: data.map(item => item.bdm),
                    datasets: [{
                        label: 'Total Positions',
                        data: data.map(item => item.total_positions),
                        backgroundColor: this.colors.primary,
                        borderRadius: 4
                    }, {
                        label: 'CVs Shared',
                        data: data.map(item => item.cvs_shared),
                        backgroundColor: this.colors.success,
                        borderRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    },
                    plugins: {
                        legend: {
                            position: 'top'
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error loading BDM chart:', error);
        }
    }

    async loadRecruiterChart() {
        try {
            const response = await fetch('/api/recruiter-workload');
            const data = await response.json();
            
            const ctx = document.getElementById('recruiterChart').getContext('2d');
            
            if (this.charts.recruiter) {
                this.charts.recruiter.destroy();
            }

            this.charts.recruiter = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: data.map(item => item.recruiter),
                    datasets: [{
                        data: data.map(item => item.total_positions),
                        backgroundColor: [
                            this.colors.primary,
                            this.colors.success,
                            this.colors.warning,
                            this.colors.info,
                            this.colors.secondary
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom'
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error loading recruiter chart:', error);
        }
    }

    async loadTurnaroundChart() {
        try {
            const response = await fetch('/api/turnaround-time');
            const data = await response.json();
            
            const ctx = document.getElementById('turnaroundChart').getContext('2d');
            
            if (this.charts.turnaround) {
                this.charts.turnaround.destroy();
            }

            this.charts.turnaround = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: data.map(item => item.bdm),
                    datasets: [{
                        label: 'Average Turnaround Days',
                        data: data.map(item => item.avg_turnaround_days || 0),
                        borderColor: this.colors.warning,
                        backgroundColor: this.colors.warning + '20',
                        fill: true,
                        tension: 0.4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: 'Days'
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            display: false
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error loading turnaround chart:', error);
        }
    }

    async loadCVsChart() {
        try {
            const response = await fetch('/api/resumes-by-recruiter');
            const data = await response.json();
            
            const ctx = document.getElementById('cvsChart').getContext('2d');
            
            if (this.charts.cvs) {
                this.charts.cvs.destroy();
            }

            this.charts.cvs = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: data.map(item => item.recruiter),
                    datasets: [{
                        label: 'Total CVs',
                        data: data.map(item => item.total_cvs),
                        backgroundColor: this.colors.secondary,
                        borderRadius: 4
                    }, {
                        label: 'Positions',
                        data: data.map(item => item.total_positions),
                        backgroundColor: this.colors.info,
                        borderRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    },
                    plugins: {
                        legend: {
                            position: 'top'
                        }
                    }
                }
            });
        } catch (error) {
            console.error('Error loading CVs chart:', error);
        }
    }

    refreshCharts() {
        this.loadCharts();
    }
}

// Global charts manager
let chartsManager;

// Form handling and data management
document.addEventListener('DOMContentLoaded', async function() {
    const form = document.getElementById('recruitmentForm');
    const clearBtn = document.getElementById('clearBtn');
    const successMessage = document.getElementById('successMessage');
    const importBtn = document.getElementById('importBtn');
    const exportBtn = document.getElementById('exportBtn');
    const viewDataBtn = document.getElementById('viewDataBtn');
    const clearDataBtn = document.getElementById('clearDataBtn');
    const refreshChartsBtn = document.getElementById('refreshChartsBtn');
    const dataStatus = document.getElementById('dataStatus');

    // Initialize data manager
    dataManager = new RecruitmentDataManager();
    
    // Initialize charts manager
    chartsManager = new ChartsManager();
    
    // Wait for database to be initialized
    try {
        await dataManager.initPromise;
        console.log('Database ready');
        
        // Load charts after database is ready
        setTimeout(() => {
            chartsManager.loadCharts();
        }, 1000);
        
    } catch (error) {
        console.error('Failed to initialize database:', error);
        showDataStatus('❌ Failed to initialize database', 'error');
    }

    // Auto-calculate days between dates
    const requisitionDate = document.getElementById('requisitionLoggedDate');
    const cvsSharedDate = document.getElementById('cvsSharedDate');
    const daysField = document.getElementById('days');

    function calculateDays() {
        if (requisitionDate.value && cvsSharedDate.value) {
            const start = new Date(requisitionDate.value);
            const end = new Date(cvsSharedDate.value);
            const diffTime = Math.abs(end - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            daysField.value = diffDays;
        }
    }

    requisitionDate.addEventListener('change', calculateDays);
    cvsSharedDate.addEventListener('change', calculateDays);

    // Import Excel data
    importBtn.addEventListener('click', function() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.xlsx,.xls';
        input.onchange = async function(e) {
            const file = e.target.files[0];
            if (file) {
                try {
                    showDataStatus('📥 Importing data...', 'info');
                    const count = await dataManager.importFromExcel(file);
                    showDataStatus(`✅ Successfully imported ${count} records from ${file.name}`, 'success');
                    updateDataCount();
                } catch (error) {
                    console.error('Import error:', error);
                    showDataStatus(`❌ Error importing data: ${error.message}`, 'error');
                }
            }
        };
        input.click();
    });

    // Export to Excel
    exportBtn.addEventListener('click', async function() {
        try {
            await dataManager.exportToExcel();
            showDataStatus('✅ Data exported to Excel successfully', 'success');
        } catch (error) {
            showDataStatus(`❌ Error exporting data: ${error.message}`, 'error');
        }
    });

    // View all data
    viewDataBtn.addEventListener('click', async function() {
        try {
            console.log('Loading all records...');
            const records = await dataManager.getAllRecords();
            console.log('Records loaded:', records);
            showDataModal(records);
        } catch (error) {
            console.error('Error loading data:', error);
            showDataStatus(`❌ Error loading data: ${error.message}`, 'error');
        }
    });

    // Clear all data
    clearDataBtn.addEventListener('click', async function() {
        if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
            try {
                await dataManager.clearAllData();
                showDataStatus('✅ All data cleared successfully', 'success');
                updateDataCount();
                chartsManager.refreshCharts();
            } catch (error) {
                showDataStatus(`❌ Error clearing data: ${error.message}`, 'error');
            }
        }
    });

    // Refresh charts
    refreshChartsBtn.addEventListener('click', function() {
        showDataStatus('🔄 Refreshing charts...', 'info');
        chartsManager.refreshCharts();
        setTimeout(() => {
            showDataStatus('✅ Charts refreshed', 'success');
        }, 1000);
    });

    // Clear form functionality
    clearBtn.addEventListener('click', function() {
        form.reset();
        daysField.value = '';
    });

    // Form submission
    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        try {
            const formData = new FormData(form);
            const data = {
                recruiter: formData.get('recruiter'),
                bdm: formData.get('bdm'),
                clientName: formData.get('clientName'),
                positionName: formData.get('positionName'),
                noOfPosition: formData.get('noOfPosition'),
                requisitionLoggedDate: formData.get('requisitionLoggedDate'),
                cvsSharedDate: formData.get('cvsSharedDate'),
                numberOfCVs: formData.get('numberOfCVs'),
                positionOnHoldDate: formData.get('positionOnHoldDate'),
                days: formData.get('days'),
                remarks: formData.get('remarks')
            };

            // Validate required fields
            const requiredFields = ['recruiter', 'bdm', 'clientName', 'positionName', 'noOfPosition', 'requisitionLoggedDate'];
            const missingFields = requiredFields.filter(field => !data[field]);

            if (missingFields.length > 0) {
                throw new Error(`Please fill in all required fields: ${missingFields.join(', ')}`);
            }

            // Save to database
            await dataManager.addRecord(data);

            showSuccessMessage();
            showDataStatus('✅ Data saved successfully', 'success');
            updateDataCount();
            chartsManager.refreshCharts();

            form.reset();
            daysField.value = '';

        } catch (error) {
            console.error('Error submitting form:', error);
            alert('Error submitting form: ' + error.message);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    });

    // Show data status
    function showDataStatus(message, type) {
        dataStatus.textContent = message;
        dataStatus.className = `data-status ${type}`;
        setTimeout(() => {
            dataStatus.textContent = '';
            dataStatus.className = 'data-status';
        }, 5000);
    }

    // Update data count
    async function updateDataCount() {
        try {
            if (!dataManager || !dataManager.db) {
                console.log('Database not ready yet, skipping data count update');
                return;
            }
            const records = await dataManager.getAllRecords();
            const count = records.length;
            console.log(`Database contains ${count} records`);
            if (count > 0) {
                showDataStatus(`📊 ${count} records in database`, 'info');
            }
        } catch (error) {
            console.error('Error updating data count:', error);
        }
    }

    // Show success message
    function showSuccessMessage() {
        successMessage.style.display = 'flex';
        setTimeout(() => {
            successMessage.style.display = 'none';
        }, 3000);
    }

    // Initialize data count after database is ready
    setTimeout(async () => {
        try {
            await updateDataCount();
        } catch (error) {
            console.error('Error in initial data count update:', error);
        }
    }, 1000);

    // Add helpful features
    const today = new Date().toISOString().split('T')[0];
    requisitionDate.setAttribute('max', today);
    cvsSharedDate.setAttribute('max', today);

    if (!requisitionDate.value) {
        requisitionDate.value = today;
    }
});

// Data modal functionality
function showDataModal(records) {
    const modal = document.getElementById('dataModal');
    const dataTable = document.getElementById('dataTable');
    const searchInput = document.getElementById('searchInput');
    const filterField = document.getElementById('filterField');

    console.log('Showing modal with records:', records);

    // Render table
    function renderTable(data) {
        console.log('Rendering table with data:', data);
        
        if (data.length === 0) {
            dataTable.innerHTML = '<p class="no-data">No records found</p>';
            return;
        }

        const headers = [
            'Recruiter', 'BDM', 'Client Name', 'Position Name', 'No Of Position',
            'Requisition Logged Date', 'CVs Shared Date', 'Number Of CVs',
            'Position On Hold Date', 'Days', 'Remarks'
        ];

        let tableHTML = `
            <table>
                <thead>
                    <tr>
                        ${headers.map(header => `<th>${header}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
        `;

        data.forEach(record => {
            console.log('Processing record:', record);
            tableHTML += `
                <tr>
                    <td>${record.recruiter || ''}</td>
                    <td>${record.bdm || ''}</td>
                    <td>${record.clientName || ''}</td>
                    <td>${record.positionName || ''}</td>
                    <td>${record.noOfPosition || ''}</td>
                    <td>${record.requisitionLoggedDate || ''}</td>
                    <td>${record.cvsSharedDate || ''}</td>
                    <td>${record.numberOfCVs || ''}</td>
                    <td>${record.positionOnHoldDate || ''}</td>
                    <td>${record.days || ''}</td>
                    <td>${record.remarks || ''}</td>
                </tr>
            `;
        });

        tableHTML += '</tbody></table>';
        dataTable.innerHTML = tableHTML;
    }

    // Initial render
    renderTable(records);

    // Search functionality
    searchInput.addEventListener('input', async function() {
        const query = this.value;
        const field = filterField.value;
        const filteredRecords = await dataManager.searchRecords(query, field);
        renderTable(filteredRecords);
    });

    // Filter functionality
    filterField.addEventListener('change', async function() {
        const query = searchInput.value;
        const field = this.value;
        const filteredRecords = await dataManager.searchRecords(query, field);
        renderTable(filteredRecords);
    });

    modal.style.display = 'flex';
}

function closeDataModal() {
    const modal = document.getElementById('dataModal');
    modal.style.display = 'none';
}

// Close modal when clicking outside
window.addEventListener('click', function(event) {
    const modal = document.getElementById('dataModal');
    if (event.target === modal) {
        closeDataModal();
    }
}); 