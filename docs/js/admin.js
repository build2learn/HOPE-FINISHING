document.addEventListener('DOMContentLoaded', () => {
    console.log("Admin Dashboard Initialized");

    // --- UI ELEMENTS ---
    const loginScreen = document.getElementById('loginScreen');
    const dashboardScreen = document.getElementById('dashboardScreen');
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');
    const loginBtn = document.getElementById('loginBtn');
    
    // Sidebar/Nav
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.dashboard-section');
    const sectionTitle = document.getElementById('sectionTitle');
    const sectionSubtitle = document.getElementById('sectionSubtitle');
    const logoutBtnSidebar = document.getElementById('logoutBtn');
    
    // Summary Data
    const totalSubmissionsEl = document.getElementById('totalSubmissions');
    const unreadSubmissionsEl = document.getElementById('unreadSubmissions');
    const totalIncomeEl = document.getElementById('totalIncome');
    const totalExpensesEl = document.getElementById('totalExpenses');
    
    // Lists
    const submissionsList = document.getElementById('submissionsList');
    const unitsGrid = document.getElementById('unitsGrid');
    
    // Modals
    const messageModal = document.getElementById('messageModal');
    const unitModal = document.getElementById('unitModal');
    const unitDetailsModal = document.getElementById('unitDetailsModal');
    
    const sectionMeta = {
        leadsSection: { title: 'Contact Leads', subtitle: 'Manage your website inquiries' },
        unitsSection: { title: 'Unit Management', subtitle: 'Track apartment finishing progress' },
        financeSection: { title: 'Financials', subtitle: 'Monitor income and expenses' },
        configSection: { title: 'Configuration', subtitle: 'Global system settings' }
    };

    let submissions = [];
    let currentUnit = null;
    let currentProjectStatus = 'Active';

    // --- CHECK AUTH ---
    const token = localStorage.getItem('adminToken');
    if (token) {
        showDashboard();
    }

    // --- LOGIN ---
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const password = document.getElementById('password').value;
            
            loginBtn.disabled = true;
            loginBtn.innerText = 'Logging in...';

            try {
                const response = await fetch(`${window.APP_CONFIG.apiUrl}/auth/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ password })
                });

                if (response.ok) {
                    const data = await response.json();
                    localStorage.setItem('adminToken', data.token);
                    showDashboard();
                } else {
                    loginError.style.display = 'block';
                }
            } catch (err) {
                console.error('Login error', err);
                alert("Login failed. Check server connection.");
            } finally {
                loginBtn.disabled = false;
                loginBtn.innerText = 'Login';
            }
        });
    }

    function showDashboard() {
        loginScreen.style.display = 'none';
        dashboardScreen.style.display = 'block';
        fetchLeads();
        fetchUnits();
        fetchInstallationTypes();
    }

    // --- NAVIGATION LOGIC ---
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const target = item.getAttribute('data-target');
            console.log("Switching to section:", target);
            
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');

            sections.forEach(s => s.classList.remove('active'));
            const targetSection = document.getElementById(target);
            if (targetSection) {
                targetSection.classList.add('active');
                sectionTitle.innerText = sectionMeta[target].title;
                sectionSubtitle.innerText = sectionMeta[target].subtitle;
            }
        });
    });

    // --- LEADS MANAGEMENT ---
    async function fetchLeads() {
        try {
            const response = await fetch(`${window.APP_CONFIG.apiUrl}/contact`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
            });
            if (response.ok) {
                submissions = await response.json();
                renderLeads();
            } else if (response.status === 401) logout();
        } catch (err) { console.error("Fetch leads failed", err); }
    }

    function renderLeads() {
        if (!submissionsList) return;
        submissionsList.innerHTML = submissions.map(sub => `
            <tr class="${sub.isRead ? '' : 'row-unread'}">
                <td><span class="status-badge ${sub.isRead ? 'status-seen' : 'status-new'}">${sub.isRead ? 'Seen' : 'New'}</span></td>
                <td>${sub.name}</td>
                <td>${new Date(sub.submittedAt).toLocaleDateString()}</td>
                <td class="actions-btns">
                    <button class="btn-view" onclick="openMessage(${sub.id})"><i class="fa-solid fa-eye"></i> View</button>
                    <button class="btn-delete-small" onclick="deleteLead(${sub.id})"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `).join('');

        if (totalSubmissionsEl) totalSubmissionsEl.innerText = submissions.length;
        if (unreadSubmissionsEl) unreadSubmissionsEl.innerText = submissions.filter(s => !s.isRead).length;
    }

    // --- UNIT MANAGEMENT ---
    async function fetchUnits() {
        try {
            const response = await fetch(`${window.APP_CONFIG.apiUrl}/project`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
            });
            if (response.ok) {
                const units = await response.json();
                
                // Filter units based on the active tab
                const filteredUnits = units.filter(u => u.status === currentProjectStatus);
                renderUnits(filteredUnits);
                
                updateFinanceStats(units); // Stats always use all data
            }
        } catch (err) { console.error("Fetch units failed", err); }
    }

    // --- PROJECT TABS LOGIC ---
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentProjectStatus = btn.getAttribute('data-status');
            fetchUnits();
        });
    });

    function renderUnits(units) {
        if (!unitsGrid) return;
        unitsGrid.innerHTML = units.map(unit => {
            const progress = calculateProgress(unit.finishingSteps);
            return `
                <div class="unit-card" onclick="viewUnitDetails(${unit.id})">
                    <div class="unit-header" style="display:flex; justify-content: space-between; align-items: flex-start;">
                        <div class="unit-info">
                            <h4 style="margin:0; font-size:1.3rem;">${unit.clientName}</h4>
                            <p style="color: var(--text-muted); margin:0.3rem 0;"><i class="fa-solid fa-location-dot"></i> ${unit.address}</p>
                        </div>
                        <span class="unit-status status-${unit.status.toLowerCase()}">${unit.status}</span>
                    </div>
                    <div class="unit-meta" style="margin-top: 1.5rem; color: var(--text-muted); font-size: 0.9rem;">
                        <span style="display:flex; justify-content: space-between; margin-bottom: 0.5rem;">
                            <span>Project Progress</span>
                            <span>${progress}%</span>
                        </span>
                    </div>
                    <div class="progress-mini-bar">
                        <div class="progress-mini-fill" style="width: ${progress}%"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function calculateProgress(steps) {
        if (!steps || steps.length === 0) return 0;
        const done = steps.filter(s => s.status === 'Done').length;
        return Math.round((done / steps.length) * 100);
    }

    // Add Unit Logic
    const addUnitBtn = document.getElementById('addUnitBtn');
    if (addUnitBtn) {
        addUnitBtn.addEventListener('click', () => {
            unitModal.style.display = 'flex';
        });
    }

    const unitForm = document.getElementById('unitForm');
    if (unitForm) {
        unitForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            console.log("Submitting New Unit Form...");
            
            const submitBtn = e.target.querySelector('button[type="submit"]');
            submitBtn.disabled = true;
            submitBtn.innerText = "Creating...";

            const data = {
                clientName: document.getElementById('unitClientName').value,
                address: document.getElementById('unitAddress').value,
                phoneNumber: document.getElementById('unitPhone').value,
                totalContractValue: parseFloat(document.getElementById('unitTotalValue').value),
                status: 'Active'
            };

            try {
                console.log("Sending project data:", data);
                const response = await fetch(`${window.APP_CONFIG.apiUrl}/project`, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
                    },
                    body: JSON.stringify(data)
                });

                if (response.ok) {
                    console.log("Unit Created Successfully");
                    unitModal.style.display = 'none';
                    unitForm.reset();
                    fetchUnits();
                } else {
                    const errTxt = await response.text();
                    console.error("Server creation error:", errTxt);
                    alert("Error creating unit: " + (errTxt || "Check your data and try again."));
                }
            } catch (err) { 
                console.error("Unit creation network error:", err);
                alert("Network error: Could not connect to the server. Is the backend running?");
            } finally {
                submitBtn.disabled = false;
                submitBtn.innerText = "Create Project";
            }
        });
    }

    // View Unit Details
    window.viewUnitDetails = async (id) => {
        try {
            const response = await fetch(`${window.APP_CONFIG.apiUrl}/project/${id}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
            });
            currentUnit = await response.json();
            
            document.getElementById('detailUnitName').innerText = currentUnit.clientName;
            document.getElementById('detailUnitAddress').innerText = currentUnit.address;
            
            renderSteps(currentUnit.finishingSteps);
            renderFinance(currentUnit);
            
            // Add Status Toggle Button to Summary/Overview section
            const summaryBox = document.getElementById('unitFinanceSummary');
            if (summaryBox) {
                const isInactive = currentUnit.status === 'Inactive';
                const statusHtml = `
                    <div style="margin-top: 2rem; padding-top: 1rem; border-top: 1px dashed var(--glass-border);">
                        <button onclick="toggleProjectStatus(${currentUnit.id}, '${isInactive ? 'Active' : 'Inactive'}')" 
                                class="${isInactive ? 'btn-primary' : 'btn-delete-small'}" 
                                style="width: 100%; border-radius: 12px; font-size: 0.9rem; padding: 0.8rem;">
                            <i class="fa-solid ${isInactive ? 'fa-play' : 'fa-archive'}"></i> 
                            ${isInactive ? 'Reactivate Project' : 'Deactivate Project'}
                        </button>
                    </div>
                `;
                summaryBox.insertAdjacentHTML('beforeend', statusHtml);
            }
            
            unitDetailsModal.style.display = 'flex';
        } catch (err) { console.error("View unit details failed", err); }
    };

    window.toggleProjectStatus = async (id, newStatus) => {
        const actionText = newStatus === 'Inactive' ? 'deactivate' : 'reactivate';
        
        showConfirmModal(
            `${newStatus === 'Inactive' ? 'Deactivate' : 'Reactivate'} Project`,
            `Are you sure you want to ${actionText} this project? You can always change this later.`,
            async () => {
                try {
                    const response = await fetch(`${window.APP_CONFIG.apiUrl}/project/${id}/status`, {
                        method: 'PATCH',
                        headers: { 
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
                        },
                        body: JSON.stringify(newStatus)
                    });

                    if (response.ok) {
                        unitDetailsModal.style.display = 'none';
                        fetchUnits();
                    }
                } catch (err) { console.error("Toggle project status failed", err); }
            }
        );
    };

    function renderSteps(steps) {
        const list = document.getElementById('detailStepsList');
        if (!list) return;
        list.innerHTML = steps.map(step => {
            const remaining = step.totalCost - step.amountPaid;
            const progress = step.totalCost > 0 ? (step.amountPaid / step.totalCost) * 100 : 0;
            
            return `
                <div class="installation-card">
                    <div class="inst-header">
                        <span class="inst-title">${step.name}</span>
                        <select class="status-select" onchange="updateStep(${step.id}, this.value)" style="padding: 0.4rem !important; width: auto !important; height: auto !important; display: inline-block !important;">
                            <option value="Not Started" ${step.status === 'Not Started' ? 'selected' : ''}>Not Started</option>
                            <option value="In Progress" ${step.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                            <option value="Done" ${step.status === 'Done' ? 'selected' : ''}>Done</option>
                        </select>
                    </div>
                    <div class="inst-stats">
                        <div class="stat-group">
                            <span>Cost</span>
                            <b>${step.totalCost.toLocaleString()}</b>
                        </div>
                        <div class="stat-group">
                            <span>Paid</span>
                            <b style="color: #22c55e;">${step.amountPaid.toLocaleString()}</b>
                        </div>
                        <div class="stat-group">
                            <span>Remaining</span>
                            <b style="color: #ef4444;">${remaining.toLocaleString()}</b>
                        </div>
                    </div>
                    <div class="progress-mini-bar" style="margin: 1.5rem 0;">
                        <div class="progress-mini-fill" style="width: ${progress}%"></div>
                    </div>
                    <div class="inst-actions" style="display:flex; gap: 0.8rem; align-items: center;">
                        <input type="number" id="cost-${step.id}" placeholder="Cost" value="${step.totalCost}" style="padding: 0.6rem !important;">
                        <input type="number" id="paid-${step.id}" placeholder="Paid" value="${step.amountPaid}" style="padding: 0.6rem !important;">
                        <button onclick="saveStepFinancials(${step.id})" class="btn-primary" style="padding: 0.6rem 1.2rem; font-size: 0.8rem;">Save</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    window.saveStepFinancials = async (stepId) => {
        const costInput = document.getElementById(`cost-${stepId}`);
        const paidInput = document.getElementById(`paid-${stepId}`);
        const statusSelect = costInput.closest('.installation-card').querySelector('.status-select');

        const data = {
            totalCost: parseFloat(costInput.value) || 0,
            amountPaid: parseFloat(paidInput.value) || 0,
            status: statusSelect.value
        };

        try {
            await fetch(`${window.APP_CONFIG.apiUrl}/project/step/${stepId}/financials`, {
                method: 'PATCH',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
                },
                body: JSON.stringify(data)
            });
            viewUnitDetails(currentUnit.id);
            fetchUnits(); 
        } catch (err) { console.error("Save step financials failed", err); }
    };

    window.updateStep = async (stepId, status) => {
        const costInput = document.getElementById(`cost-${stepId}`);
        const paidInput = document.getElementById(`paid-${stepId}`);
        
        const data = {
            totalCost: parseFloat(costInput.value) || 0,
            amountPaid: parseFloat(paidInput.value) || 0,
            status: status
        };

        try {
            await fetch(`${window.APP_CONFIG.apiUrl}/project/step/${stepId}/financials`, {
                method: 'PATCH',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
                },
                body: JSON.stringify(data)
            });
            viewUnitDetails(currentUnit.id);
            fetchUnits();
        } catch (err) { console.error("Update step failed", err); }
    };

    // Global Finance Logic
    function renderFinance(unit) {
        const summary = document.getElementById('unitFinanceSummary');
        if (!summary) return;
        const income = unit.transactions.filter(t => t.type === 'Income').reduce((a, b) => a + b.amount, 0);
        const expenses = unit.transactions.filter(t => t.type === 'Expense').reduce((a, b) => a + b.amount, 0);
        
        summary.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.8rem;">
                <span style="color: var(--text-muted);">Contract Value</span>
                <span style="color: var(--white); font-weight: 600;">${unit.totalContractValue.toLocaleString()} EGP</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.8rem;">
                <span style="color: var(--text-muted);">Total Collected</span>
                <span style="color: #22c55e; font-weight: 600;">+ ${income.toLocaleString()} EGP</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.8rem;">
                <span style="color: var(--text-muted);">Total Expenses</span>
                <span style="color: #ef4444; font-weight: 600;">- ${expenses.toLocaleString()} EGP</span>
            </div>
            <div style="border-top: 1px solid var(--glass-border); margin-top: 1rem; padding-top: 1rem; display: flex; justify-content: space-between;">
                <span style="color: var(--white); font-weight: 700;">Working Balance</span>
                <span style="color: var(--accent-light); font-weight: 700; font-size: 1.2rem;">${(income - expenses).toLocaleString()} EGP</span>
            </div>
        `;
    }

    const addTransBtn = document.getElementById('addTransBtn');
    if (addTransBtn) {
        addTransBtn.addEventListener('click', async () => {
            const data = {
                projectUnitId: currentUnit.id,
                amount: parseFloat(document.getElementById('transAmount').value),
                type: document.getElementById('transType').value,
                description: document.getElementById('transDesc').value,
                date: new Date().toISOString()
            };

            if (isNaN(data.amount)) return;

            try {
                await fetch(`${window.APP_CONFIG.apiUrl}/finance`, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
                    },
                    body: JSON.stringify(data)
                });
                
                document.getElementById('transAmount').value = '';
                document.getElementById('transDesc').value = '';
                viewUnitDetails(currentUnit.id);
                fetchUnits();
            } catch (err) { console.error("Post transaction failed", err); }
        });
    }

    // --- STATS ---
    function updateFinanceStats(units) {
        let totalInc = 0;
        let totalExp = 0;
        units.forEach(u => {
            u.transactions.forEach(t => {
                if (t.type === 'Income') totalInc += t.amount;
                else totalExp += t.amount;
            });
        });
        if (totalIncomeEl) totalIncomeEl.innerText = `${totalInc.toLocaleString()} EGP`;
        if (totalExpensesEl) totalExpensesEl.innerText = `${totalExp.toLocaleString()} EGP`;
    }

    // --- HELPERS & ACTIONS ---
    function logout() {
        localStorage.removeItem('adminToken');
        location.reload();
    }

    if (logoutBtnSidebar) logoutBtnSidebar.addEventListener('click', logout);
    
    window.openMessage = async (id) => {
        const sub = submissions.find(s => s.id == id);
        if (!sub) return;
        
        document.getElementById('msgName').innerText = sub.name;
        document.getElementById('msgDate').innerText = new Date(sub.submittedAt).toLocaleString();
        document.getElementById('msgEmail').innerText = sub.email || 'N/A';
        document.getElementById('msgPhone').innerText = sub.phone;
        document.getElementById('msgContent').innerText = sub.message;
        
        messageModal.style.display = 'flex';

        if (!sub.isRead) {
            await fetch(`${window.APP_CONFIG.apiUrl}/contact/${id}/read`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
            });
            fetchLeads();
        }
    };

    window.deleteLead = (id) => {
        showConfirmModal(
            "Delete Lead", 
            "Are you sure you want to delete this lead? This action cannot be undone.",
            async () => {
                try {
                    await fetch(`${window.APP_CONFIG.apiUrl}/contact/${id}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
                    });
                    fetchLeads();
                } catch (err) { console.error("Delete lead failed", err); }
            }
        );
    };

    // Global Modal Closing
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal').style.display = 'none';
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });

    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            fetchLeads();
            fetchUnits();
            fetchInstallationTypes();
        });
    }

    // --- CONFIGURATION MANAGEMENT ---
    async function fetchInstallationTypes() {
        try {
            const response = await fetch(`${window.APP_CONFIG.apiUrl}/config/installation-types`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
            });
            if (response.ok) {
                const types = await response.json();
                renderInstallationTypes(types);
            }
        } catch (err) { console.error("Fetch installation types failed", err); }
    }

    function renderInstallationTypes(types) {
        const list = document.getElementById('configTypesList');
        if (!list) return;
        
        list.innerHTML = types.map(type => `
            <tr>
                <td>${type.id}</td>
                <td style="font-weight: 500;">${type.name}</td>
                <td style="text-align: right;">
                    <button class="btn-delete-small" onclick="deleteInstallationType(${type.id})">
                        <i class="fa-solid fa-trash"></i> Delete
                    </button>
                </td>
            </tr>
        `).join('');
    }

    const addTypeForm = document.getElementById('addTypeForm');
    if (addTypeForm) {
        addTypeForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('newTypeName');
            const submitBtn = e.target.querySelector('button');
            
            submitBtn.disabled = true;
            submitBtn.innerText = "Adding...";

            try {
                const response = await fetch(`${window.APP_CONFIG.apiUrl}/config/installation-types`, {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
                    },
                    body: JSON.stringify({ name: nameInput.value })
                });

                if (response.ok) {
                    nameInput.value = '';
                    fetchInstallationTypes();
                } else {
                    alert("Failed to add type. Name might be required.");
                }
            } catch (err) { console.error("Add type failed", err); }
            finally {
                submitBtn.disabled = false;
                submitBtn.innerText = "Add Type";
            }
        });
    }

    window.deleteInstallationType = (id) => {
        showConfirmModal(
            "Delete Installation Type",
            "Are you sure? Future projects will not include this step by default.",
            async () => {
                try {
                    const response = await fetch(`${window.APP_CONFIG.apiUrl}/config/installation-types/${id}`, {
                        method: 'DELETE',
                        headers: { 'Authorization': `Bearer ${localStorage.getItem('adminToken')}` }
                    });
                    
                    if (response.ok) {
                        fetchInstallationTypes();
                    }
                } catch (err) { console.error("Delete type failed", err); }
            }
        );
    };

    // --- CUSTOM CONFIRMATION MODAL LOGIC ---
    const confirmModal = document.getElementById('confirmModal');
    const confirmTitle = document.getElementById('confirmTitle');
    const confirmMessage = document.getElementById('confirmMessage');
    const confirmCancelBtn = document.getElementById('confirmCancelBtn');
    const confirmConfirmBtn = document.getElementById('confirmConfirmBtn');
    let onConfirmCallback = null;

    function showConfirmModal(title, message, onConfirm) {
        confirmTitle.innerText = title;
        confirmMessage.innerText = message;
        onConfirmCallback = onConfirm;
        confirmModal.style.display = 'flex';
    }

    if (confirmCancelBtn) {
        confirmCancelBtn.addEventListener('click', () => {
            confirmModal.style.display = 'none';
        });
    }

    if (confirmConfirmBtn) {
        confirmConfirmBtn.addEventListener('click', async () => {
            if (onConfirmCallback) {
                confirmConfirmBtn.disabled = true;
                confirmConfirmBtn.innerText = "Deleting...";
                await onConfirmCallback();
                confirmConfirmBtn.disabled = false;
                confirmConfirmBtn.innerText = "Confirm Delete";
            }
            confirmModal.style.display = 'none';
        });
    }
});
