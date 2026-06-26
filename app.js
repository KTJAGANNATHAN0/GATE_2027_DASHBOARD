// GATE 2027 Prep Tracker — Main Application Script

// Initial default state
const initialAppState = {
    completed: [], // array of indices of completed schedule items
    notes: {},     // map of index -> notes text
    scores: [],    // array of mock scores { id, name, score, target, date }
    formulas: {},  // map of subject -> boolean (formula sheet drafted)
    theme: 'dark', // 'dark' or 'light'
    startDate: "", // dynamic study schedule start date
    syllabusMastery: {}, // checklist tracker for mastered syllabus topics
    customTasks: {}, // map of YYYY-MM-DD -> array of custom tasks
    deletedTasks: [] // array of indices of deleted default schedule tasks
};

let appState = { ...initialAppState };

// Map subjects to human-friendly shorthand and color categories
const subjectConfig = {
    "Eng. Mathematics": { name: "Engineering Maths", class: "sb-maths", color: "#C8D9E6" },
    "Discrete Maths": { name: "Discrete Maths", class: "sb-digital", color: "#567C8D" },
    "DS & Algorithms": { name: "DS & Algorithms", class: "sb-dsalgo", color: "#C8D9E6" },
    "COA — Digital Logic": { name: "COA & Digital Logic", class: "sb-coa", color: "#567C8D" },
    "Operating Systems": { name: "Operating Systems", class: "sb-os", color: "#C8D9E6" },
    "DBMS": { name: "Databases (DBMS)", class: "sb-dbms", color: "#567C8D" },
    "Computer Networks": { name: "Computer Networks", class: "sb-cn", color: "#C8D9E6" },
    "Theory of Computation": { name: "Theory of Computation", class: "sb-toc", color: "#567C8D" },
    "Compiler Design": { name: "Compiler Design", class: "sb-compiler", color: "#C8D9E6" },
    "General Aptitude": { name: "General Aptitude", class: "sb-aptitude", color: "#567C8D" },
    "Self Assessment": { name: "Self Assessment", class: "sb-assessment", color: "#7998A6" },
    "Buffer Day": { name: "Buffer Day", class: "sb-buffer", color: "#8FA8BA" }
};

// Calendar State
let calendarCurrentDate = new Date();
let calendarSelectedDateStr = "";

// Day sequence mappings
let dateToDayMap = {};
let uniqueDatesList = [];

// --- INITIALIZATION ---
document.addEventListener("DOMContentLoaded", () => {
    loadState();
    initializeDayMapping();
    setupNavigation();
    setupThemeToggle();
    calculateCountdown();
    renderSubjectProgress();
    updateDashboardStats();
    renderMilestones();
    renderSchedule();
    renderFormulaChecklist();
    renderResources();
    renderScoresTable();
    drawAnalyticsChart();
    setupCalendar();
    setupBackupHandlers();
    setupStartDateSettings();
    setupSyllabusExplorer();

    // Set countdown calculation to refresh every hour
    setInterval(calculateCountdown, 3600000);
});

// Load state from local storage
function loadState() {
    const saved = localStorage.getItem("gate_prep_tracker_state");
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            // Ensure backwards compatibility by merging
            appState = { ...initialAppState, ...parsed };
            if (!appState.customTasks) appState.customTasks = {};
            if (!appState.deletedTasks) appState.deletedTasks = [];
        } catch (e) {
            console.error("Failed to parse saved state, using defaults:", e);
            appState = { ...initialAppState };
        }
    } else {
        appState = { ...initialAppState };
    }
    
    // Set theme on load
    if (appState.theme === 'light') {
        document.body.classList.add("light-theme");
        updateThemeIcon(true);
    } else {
        document.body.classList.remove("light-theme");
        updateThemeIcon(false);
    }
}

// Save state to local storage
function saveState() {
    localStorage.setItem("gate_prep_tracker_state", JSON.stringify(appState));
}

// --- ROADMAP COUNTDOWNS ---
function calculateCountdown() {
    const daysEl = document.getElementById("countdown-days");
    const elapsedDaysEl = document.getElementById("metric-days-elapsed");
    const now = new Date();
    now.setHours(0,0,0,0);

    const labelEl = daysEl.nextElementSibling;
    // Determine base start date (user-defined or today)
    const baseStart = appState.startDate ? new Date(appState.startDate + "T00:00:00") : new Date();
    baseStart.setHours(0,0,0,0);
    const target = new Date(baseStart);
    target.setDate(target.getDate() + 225);

    const diff = target - now;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

    if (days < 0) {
        daysEl.textContent = "Finished!";
        daysEl.style.fontSize = "1.25rem";
    } else if (days === 0) {
        daysEl.textContent = "Last Day!";
        daysEl.style.fontSize = "1.25rem";
    } else {
        daysEl.textContent = days;
        daysEl.style.fontSize = "2.2rem";
    }
    if (labelEl) labelEl.textContent = "Days left for GATE";

    // Days elapsed since base start
    const elapsedDiff = now - baseStart;
    const elapsedDays = Math.floor(elapsedDiff / (1000 * 60 * 60 * 24)) + 1;
    elapsedDaysEl.textContent = Math.max(0, elapsedDays);
}

// --- THEME CONTROL ---
function setupThemeToggle() {
    const toggleBtn = document.getElementById("theme-toggle");
    toggleBtn.addEventListener("click", () => {
        const isLight = document.body.classList.toggle("light-theme");
        appState.theme = isLight ? 'light' : 'dark';
        saveState();
        updateThemeIcon(isLight);
        drawAnalyticsChart(); // Redraw chart for contrast
    });
}

function updateThemeIcon(isLight) {
    const icon = document.getElementById("theme-icon");
    if (isLight) {
        // Moon Icon
        icon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
    } else {
        // Sun Icon
        icon.innerHTML = `
            <circle cx="12" cy="12" r="5"></circle>
            <line x1="12" y1="1" x2="12" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="23"></line>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
            <line x1="1" y1="12" x2="3" y2="12"></line>
            <line x1="21" y1="12" x2="23" y2="12"></line>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
        `;
    }
}

// --- NAVIGATION SYSTEM ---
function setupNavigation() {
    const navItems = document.querySelectorAll(".nav-item");
    const sections = document.querySelectorAll(".view-section");

    navItems.forEach(item => {
        item.addEventListener("click", () => {
            const targetId = item.getAttribute("data-target");
            
            // Toggle nav item classes
            navItems.forEach(nav => nav.classList.remove("active"));
            item.classList.add("active");
            
            // Toggle view sections
            sections.forEach(section => {
                if (section.id === targetId) {
                    section.classList.add("active");
                } else {
                    section.classList.remove("active");
                }
            });

            // If switching to mobile sidebar, close sidebar menu or scroll up
            if (window.innerWidth <= 1024) {
                document.querySelector("main").scrollTop = 0;
            }
        });
    });
}

// --- CALCULATE STATS & PROGRESS ---
function updateDashboardStats() {
    const activeDefaultCount = GATE_SCHEDULE_DATA.schedule.filter((_, idx) => !appState.deletedTasks || !appState.deletedTasks.includes(idx)).length;
    
    let customTotal = 0;
    let customCompleted = 0;
    if (appState.customTasks) {
        for (const date in appState.customTasks) {
            const list = appState.customTasks[date] || [];
            list.forEach(t => {
                customTotal++;
                if (t.completed) customCompleted++;
            });
        }
    }
    
    const totalCount = activeDefaultCount + customTotal;
    const completedCount = appState.completed.filter(idx => !appState.deletedTasks || !appState.deletedTasks.includes(idx)).length + customCompleted;
    
    // Overall completion percentage
    const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    
    // Update Sidebar progress elements
    document.getElementById("progress-percentage-text").textContent = `${percent}%`;
    
    const circle = document.getElementById("progress-indicator-circle");
    const radius = 50;
    const circumference = 2 * Math.PI * radius; // ~314.15
    const offset = circumference - (percent / 100) * circumference;
    circle.style.strokeDashoffset = offset;
    
    // Update Stats widgets
    document.getElementById("metric-completed-count").textContent = `${completedCount} / ${totalCount}`;
    
    // Calculate mock average
    const scoreVal = document.getElementById("metric-accuracy-avg");
    if (appState.scores.length === 0) {
        scoreVal.textContent = "--%";
    } else {
        const sum = appState.scores.reduce((acc, curr) => acc + curr.score, 0);
        const avg = Math.round(sum / appState.scores.length);
        scoreVal.textContent = `${avg}%`;
    }

    // Recommendation card
    renderRecommendationCard();
}

function renderSubjectProgress() {
    const list = document.getElementById("subject-progress-list");
    list.innerHTML = "";
    
    // Group tasks by subject
    const subjectStats = {};
    Object.keys(subjectConfig).forEach(sub => {
        subjectStats[sub] = { total: 0, done: 0 };
    });
    
    GATE_SCHEDULE_DATA.schedule.forEach((task, index) => {
        // Skip deleted tasks
        if (appState.deletedTasks && appState.deletedTasks.includes(index)) return;
        
        let sub = task.subject;
        if (!subjectStats[sub]) {
            // Fallback config mapping if exact name differs
            subjectStats[sub] = { total: 0, done: 0 };
        }
        subjectStats[sub].total++;
        if (appState.completed.includes(index)) {
            subjectStats[sub].done++;
        }
    });

    if (appState.customTasks) {
        for (const date in appState.customTasks) {
            const list = appState.customTasks[date] || [];
            list.forEach(task => {
                let sub = task.subject;
                if (!subjectStats[sub]) {
                    subjectStats[sub] = { total: 0, done: 0 };
                }
                subjectStats[sub].total++;
                if (task.completed) {
                    subjectStats[sub].done++;
                }
            });
        }
    }

    // Render subjects
    Object.keys(subjectStats).forEach(sub => {
        const stats = subjectStats[sub];
        if (stats.total === 0 || sub === "Buffer Day") return; // Skip zero items or buffers

        const config = subjectConfig[sub] || { name: sub, class: "sb-buffer", color: "#64748b" };
        const percent = Math.round((stats.done / stats.total) * 100);
        
        const item = document.createElement("div");
        item.className = "subject-summary-item";
        item.innerHTML = `
            <span class="subject-badge-pill" style="background-color: ${config.color}"></span>
            <span class="subject-name-pill" title="${config.name}">${config.name}</span>
            <span class="subject-percent-pill">${percent}%</span>
        `;
        list.appendChild(item);
    });
}

// --- RECOMMENDATION ENGINE ---
function renderRecommendationCard() {
    const nextTaskIndex = GATE_SCHEDULE_DATA.schedule.findIndex((task, index) => {
        const isDeleted = appState.deletedTasks && appState.deletedTasks.includes(index);
        return !isDeleted && !appState.completed.includes(index) && task.subject !== "Self Assessment" && task.subject !== "Buffer Day";
    });

    const card = document.getElementById("recommendation-card");
    const recTitle = document.getElementById("rec-title");
    const recDesc = document.getElementById("rec-desc");
    const recSub = document.getElementById("rec-subject");
    const recTime = document.getElementById("rec-time");
    
    const completeBtn = document.getElementById("rec-complete-btn");

    if (nextTaskIndex === -1) {
        recTitle.textContent = "All Done! 🎉";
        recDesc.textContent = "You've marked all study tasks complete. Awesome job, keep practicing mocks!";
        recSub.className = "subject-badge sb-buffer";
        recSub.textContent = "Done";
        recTime.textContent = "--:--";
        completeBtn.style.display = "none";
    } else {
        const task = GATE_SCHEDULE_DATA.schedule[nextTaskIndex];
        const config = subjectConfig[task.subject] || { name: task.subject, class: "sb-buffer" };
        
        recTitle.textContent = `Study: ${task.week_topic || 'GATE Topic'}`;
        recDesc.textContent = task.topics;
        recSub.className = `subject-badge ${config.class}`;
        recSub.textContent = config.name;
        
        const dayNum = dateToDayMap[task.date] || 1;
        const formattedDateText = appState.startDate ? `${getFormattedDate(task.date)} (${getCalculatedDayOfWeek(dayNum)})` : `Day ${dayNum}`;
        recTime.textContent = `${formattedDateText}`;
        
        completeBtn.style.display = "inline-flex";
        
        // Remove old event listeners
        completeBtn.onclick = () => {
            toggleTaskCompleted(nextTaskIndex, true);
        };
    }
}

// --- MILESTONES CHECKER ---
function renderMilestones() {
    const container = document.getElementById("milestones-tracker-container");
    container.innerHTML = "";
    
    // Core milestone criteria checklist helper
    const checkMilestoneAchieved = (index) => {
        const totalTasks = GATE_SCHEDULE_DATA.schedule.length;
        const totalCompleted = appState.completed.length;
        
        switch (index) {
            case 0: // Milestone 1 - June 20, 2026: Phase 1 complete.
                // Find all Phase 1 task indices
                const p1Indices = GATE_SCHEDULE_DATA.schedule
                    .map((t, idx) => ({phase: t.phase, idx}))
                    .filter(t => t.phase === "Phase 1")
                    .map(t => t.idx);
                return p1Indices.length > 0 && p1Indices.every(idx => appState.completed.includes(idx));
            case 1: // Milestone 2 - OS complete.
                const osIndices = GATE_SCHEDULE_DATA.schedule
                    .map((t, idx) => ({sub: t.subject, idx}))
                    .filter(t => t.sub === "Operating Systems")
                    .map(t => t.idx);
                return osIndices.length > 0 && osIndices.every(idx => appState.completed.includes(idx));
            case 2: // Milestone 3 - DBMS complete.
                const dbmsIndices = GATE_SCHEDULE_DATA.schedule
                    .map((t, idx) => ({sub: t.subject, idx}))
                    .filter(t => t.sub === "DBMS")
                    .map(t => t.idx);
                return dbmsIndices.length > 0 && dbmsIndices.every(idx => appState.completed.includes(idx));
            case 3: // Milestone 4 - All 10 subjects complete.
                // Subjects are in Phase 1, 2 and 3
                const mainSyllabusIndices = GATE_SCHEDULE_DATA.schedule
                    .map((t, idx) => ({phase: t.phase, idx}))
                    .filter(t => ["Phase 1", "Phase 2", "Phase 3"].includes(t.phase))
                    .map(t => t.idx);
                return mainSyllabusIndices.length > 0 && mainSyllabusIndices.every(idx => appState.completed.includes(idx));
            case 4: // Milestone 5 - 4+ full mocks done.
                return appState.scores.length >= 4;
            case 5: // Consistently >= 80/100 mocks
                if (appState.scores.length === 0) return false;
                const matches = appState.scores.filter(s => s.score >= 80);
                return matches.length >= 3;
            default:
                return false;
        }
    };

    GATE_SCHEDULE_DATA.milestones.forEach((m, idx) => {
        const achieved = checkMilestoneAchieved(idx);
        
        const item = document.createElement("div");
        item.className = `milestone-item ${achieved ? 'achieved' : ''}`;
        
        // Split title and desc
        const parts = m.split(":");
        const title = parts[0] || m;
        const desc = parts.slice(1).join(":") || "";
        
        item.innerHTML = `
            <div class="milestone-marker">
                <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>
            </div>
            <div class="milestone-details">
                <span class="milestone-title-text">${title}</span>
                <span class="milestone-desc-text">${desc.trim()}</span>
            </div>
        `;
        container.appendChild(item);
    });
}

// --- SCHEDULE TRACKER FEED ---
let activeFilters = {
    search: "",
    phase: "all",
    subject: "all",
    status: "all" // all, pending, completed, weekly-tests
};

function renderSchedule() {
    const list = document.getElementById("schedule-list-container");
    list.innerHTML = "";
    
    const searchVal = activeFilters.search.toLowerCase();
    
    let filteredCount = 0;

    GATE_SCHEDULE_DATA.schedule.forEach((task, index) => {
        // Skip deleted tasks
        if (appState.deletedTasks && appState.deletedTasks.includes(index)) return;

        // Apply Filters
        const isCompleted = appState.completed.includes(index);
        
        // 1. Status filter
        if (activeFilters.status === "completed" && !isCompleted) return;
        if (activeFilters.status === "pending" && isCompleted) return;
        if (activeFilters.status === "weekly-tests" && !task.subject.includes("Self Assessment")) return;
        
        // 2. Phase filter
        if (activeFilters.phase !== "all" && task.phase !== activeFilters.phase) return;
        
        // 3. Subject filter
        if (activeFilters.subject !== "all" && task.subject !== activeFilters.subject) return;
        
        // 4. Search Filter
        if (searchVal) {
            const matchText = (task.topics + " " + task.subject + " " + task.phase + " " + task.week + " " + (task.week_topic || '')).toLowerCase();
            if (!matchText.includes(searchVal)) return;
        }

        filteredCount++;
        
        const config = subjectConfig[task.subject] || { name: task.subject, class: "sb-buffer" };
        
        // Make individual row item
        const row = document.createElement("div");
        row.className = `glass-panel schedule-row ${isCompleted ? 'completed' : ''}`;
        row.id = `schedule-task-${index}`;
        
        // Find if notes exist
        const noteText = appState.notes[index] || "";
        
        // Resources quick look markup
        const matchedResource = GATE_SCHEDULE_DATA.resources.find(r => r.subject === task.subject) || {};
        
        const dayNum = dateToDayMap[task.date] || 1;
        const formattedDateText = appState.startDate ? `${getFormattedDate(task.date)} <span style="font-size:0.72rem; color:var(--text-muted);">(${getCalculatedDayOfWeek(dayNum)})</span>` : `Day ${dayNum}`;

        row.innerHTML = `
            <div class="schedule-row-header" onclick="toggleRowExpand(${index})">
                <div class="checkbox-container" onclick="event.stopPropagation()">
                    <input type="checkbox" id="chk-${index}" class="check-input" ${isCompleted ? 'checked' : ''} onchange="handleCheckboxChange(${index}, this.checked)">
                    <label for="chk-${index}" class="check-custom">
                        <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </label>
                </div>
                <div class="date-badge" style="min-width: 140px;">${formattedDateText}</div>
                <span class="subject-badge ${config.class}">${config.name}</span>
                <div class="session-topic-summary" title="${task.topics}">${task.topics}</div>
                <div class="expand-chevron">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </div>
            </div>
            <div class="schedule-row-expanded-content">
                <div class="learning-objectives-full">
                    <strong>Topics & Details:</strong><br>
                    ${task.topics}
                </div>
                <div class="expanded-actions-grid">
                    <div class="note-input-container">
                        <label for="note-${index}">Study Notes & Mistakes Log</label>
                        <textarea id="note-${index}" class="note-textarea" placeholder="Log details: formulas, mistake log, or custom pointers..." oninput="saveTaskNotes(${index}, this.value)">${noteText}</textarea>
                    </div>
                    <div class="actions-column-right">
                        <div style="font-size: 0.8rem; color: var(--text-secondary);">
                            <strong>Phase:</strong> ${task.phase}<br>
                            <strong>Week:</strong> ${task.week} ${task.week_topic ? `(${task.week_topic})` : ''}<br>
                            ${matchedResource.english ? `<strong>Reference:</strong> ${matchedResource.book || 'Standard Books'}` : ''}
                        </div>
                        <div style="display:flex; gap: 8px;">
                            ${matchedResource.english ? `
                                <a href="https://www.youtube.com/results?search_query=gate+computer+science+${encodeURIComponent(task.subject + ' ' + (task.week_topic || ''))}" target="_blank" class="btn-secondary" style="padding: 8px 14px; text-decoration:none;">
                                    🔍 Find Video
                                </a>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
        list.appendChild(row);
    });
    
    if (filteredCount === 0) {
        const empty = document.createElement("div");
        empty.style.textAlign = "center";
        empty.style.padding = "40px";
        empty.style.color = "var(--text-muted)";
        empty.textContent = "No schedule items match your filter criteria.";
        list.appendChild(empty);
    }
}

// Expands and collapses accordion rows
window.toggleRowExpand = function(index) {
    const row = document.getElementById(`schedule-task-${index}`);
    if (row) {
        row.classList.toggle("expanded");
    }
};

window.handleCheckboxChange = function(index, checked) {
    toggleTaskCompleted(index, checked);
};

function toggleTaskCompleted(index, completed) {
    if (typeof index === 'string' && index.startsWith('custom-')) {
        if (appState.customTasks) {
            for (const date in appState.customTasks) {
                const task = appState.customTasks[date].find(t => t.id === index);
                if (task) {
                    task.completed = completed;
                    break;
                }
            }
        }
        saveState();
        updateDashboardStats();
        renderSubjectProgress();
        renderMilestones();
        if (typeof renderCalendar === "function") {
            renderCalendar();
        }
        return;
    }

    if (typeof index === 'string') {
        index = parseInt(index);
    }

    const idx = appState.completed.indexOf(index);
    
    if (completed && idx === -1) {
        appState.completed.push(index);
    } else if (!completed && idx !== -1) {
        appState.completed.splice(idx, 1);
    }
    
    saveState();
    
    // Sync checkbox UI on schedule page if it exists
    const chk = document.getElementById(`chk-${index}`);
    if (chk) chk.checked = completed;
    
    const row = document.getElementById(`schedule-task-${index}`);
    if (row) {
        if (completed) row.classList.add("completed");
        else row.classList.remove("completed");
    }
    
    // Refresh calculations
    updateDashboardStats();
    renderSubjectProgress();
    renderMilestones();
    if (typeof renderCalendar === "function") {
        renderCalendar();
    }
}

window.saveTaskNotes = function(index, value) {
    appState.notes[index] = value;
    saveState();
};

// Setup filters events
document.getElementById("schedule-search").addEventListener("input", (e) => {
    activeFilters.search = e.target.value;
    renderSchedule();
});

document.getElementById("filter-phase").addEventListener("change", (e) => {
    activeFilters.phase = e.target.value;
    renderSchedule();
});

document.getElementById("filter-subject").addEventListener("change", (e) => {
    activeFilters.subject = e.target.value;
    renderSchedule();
});

// Status buttons
document.querySelectorAll(".tag-chips-row .chip-button").forEach(btn => {
    btn.addEventListener("click", () => {
        // Skip reset button
        if (btn.id === "btn-clear-filters") return;
        
        document.querySelectorAll(".tag-chips-row .chip-button").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        
        const status = btn.getAttribute("data-status");
        if (status) {
            activeFilters.status = status;
            renderSchedule();
        }
    });
});

document.getElementById("btn-clear-filters").addEventListener("click", () => {
    document.getElementById("schedule-search").value = "";
    document.getElementById("filter-phase").value = "all";
    document.getElementById("filter-subject").value = "all";
    
    activeFilters = {
        search: "",
        phase: "all",
        subject: "all",
        status: "all"
    };
    
    document.querySelectorAll(".tag-chips-row .chip-button").forEach(b => b.classList.remove("active"));
    document.querySelector("[data-status='all']").classList.add("active");
    
    renderSchedule();
});

// --- STUDY CALENDAR CONTROLLER & RENDER ENGINE ---

function setupCalendar() {
    const prevBtn = document.getElementById("calendar-prev-month-btn");
    const nextBtn = document.getElementById("calendar-next-month-btn");
    const todayBtn = document.getElementById("calendar-today-btn");
    
    if (prevBtn) {
        prevBtn.addEventListener("click", () => {
            calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() - 1);
            renderCalendar();
        });
    }
    if (nextBtn) {
        nextBtn.addEventListener("click", () => {
            calendarCurrentDate.setMonth(calendarCurrentDate.getMonth() + 1);
            renderCalendar();
        });
    }
    if (todayBtn) {
        todayBtn.addEventListener("click", () => {
            calendarCurrentDate = new Date();
            renderCalendar();
        });
    }
    
    renderCalendar();
}

function getISODateString(date) {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function getCalculatedDateToTasksMap() {
    const map = {};
    // Populate default schedule tasks only if a start date is set
    if (appState.startDate) {
        GATE_SCHEDULE_DATA.schedule.forEach((task, idx) => {
            if (appState.deletedTasks && appState.deletedTasks.includes(idx)) return;
            const dayNum = dateToDayMap[task.date];
            if (!dayNum) return;
            const date = new Date(appState.startDate + 'T00:00:00');
            date.setDate(date.getDate() + (dayNum - 1));
            const isoString = getISODateString(date);
            if (!map[isoString]) {
                map[isoString] = [];
            }
            map[isoString].push({ task, index: idx });
        });
    }
    // Populate custom tasks (available even without a start date)
    if (appState.customTasks) {
        for (const dateStr in appState.customTasks) {
            const list = appState.customTasks[dateStr] || [];
            list.forEach(task => {
                if (!map[dateStr]) {
                    map[dateStr] = [];
                }
                map[dateStr].push({ task: task, index: task.id });
            });
        }
    }
    return map;
}

function renderCalendar() {
    const wrapper = document.getElementById("calendar-content-wrapper");
    const noStart = document.getElementById("calendar-no-start-date");
    const viewContainer = document.getElementById("calendar-view-container");
    
    if (!wrapper || !noStart || !viewContainer) return;

    // Allow calendar rendering even without a start date.
    // Show a subtle notice but keep the calendar visible.
    if (!appState.startDate) {
        noStart.style.display = "block"; // Inform user a start date isn’t set.
        viewContainer.style.display = "flex"; // Still render the calendar.
        // No date mapping will be available, so tasks will not appear.
    } else {
        noStart.style.display = "none";
        viewContainer.style.display = "flex";
    }
    
    const label = document.getElementById("calendar-month-year-label");
    const grid = document.getElementById("calendar-grid");
    if (!label || !grid) return;
    
    grid.innerHTML = "";
    
    const year = calendarCurrentDate.getFullYear();
    const month = calendarCurrentDate.getMonth();
    
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    label.textContent = `${monthNames[month]} ${year}`;
    
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const prevTotalDays = new Date(year, month, 0).getDate();
    
    const dateMap = getCalculatedDateToTasksMap();
    
    if (!calendarSelectedDateStr) {
        calendarSelectedDateStr = getISODateString(new Date());
    }
    
    let cellsHTML = "";
    
    // 1. Sibling month padding from previous month
    for (let i = firstDayIndex - 1; i >= 0; i--) {
        const day = prevTotalDays - i;
        cellsHTML += `
            <div class="calendar-day-cell sibling-month">
                <span class="calendar-day-number">${day}</span>
            </div>
        `;
    }
    
    // 2. Current month days
    for (let day = 1; day <= totalDays; day++) {
        const dateObj = new Date(year, month, day);
        const isoString = getISODateString(dateObj);
        const dayTasks = dateMap[isoString] || [];
        
        const isSelected = isoString === calendarSelectedDateStr;
        const isToday = isoString === getISODateString(new Date());
        const isFullyCompleted = dayTasks.length > 0 && dayTasks.every(({ task, index }) => {
            return task.isCustom ? task.completed : appState.completed.includes(index);
        });
        
        let cellClasses = "calendar-day-cell";
        if (isSelected) cellClasses += " selected";
        if (isToday) cellClasses += " today";
        
        let borderStyle = "";
        if (isFullyCompleted) {
            borderStyle = "border-color: var(--accent-green); background: rgba(143, 192, 169, 0.05);";
        }
        
        let dotsHTML = "";
        if (dayTasks.length > 0) {
            dotsHTML = `<div class="calendar-day-dots">`;
            dayTasks.forEach(({ task, index }) => {
                const config = subjectConfig[task.subject] || { color: "#8fa8ba" };
                const isTaskDone = task.isCustom ? task.completed : appState.completed.includes(index);
                const opacity = isTaskDone ? 0.35 : 1.0;
                dotsHTML += `<span class="calendar-dot" style="background-color: ${config.color}; opacity: ${opacity};" title="${task.subject}: ${task.topics}"></span>`;
            });
            dotsHTML += `</div>`;
        }
        
        cellsHTML += `
            <div class="${cellClasses}" style="${borderStyle}" onclick="selectCalendarDate('${isoString}')">
                <span class="calendar-day-number">${day}</span>
                ${dotsHTML}
            </div>
        `;
    }
    
    // 3. Sibling month padding from next month
    const totalRendered = firstDayIndex + totalDays;
    const nextPadding = 42 - totalRendered;
    for (let day = 1; day <= nextPadding; day++) {
        cellsHTML += `
            <div class="calendar-day-cell sibling-month">
                <span class="calendar-day-number">${day}</span>
            </div>
        `;
    }
    
    grid.innerHTML = cellsHTML;
    renderSelectedDayTasks();
}

window.selectCalendarDate = function(isoString) {
    calendarSelectedDateStr = isoString;
    renderCalendar();
};

function renderSelectedDayTasks() {
    const container = document.getElementById("calendar-day-tasks");
    const label = document.getElementById("calendar-selected-day-label");
    if (!container || !label) return;
    
    container.innerHTML = "";
    
    const dateMap = getCalculatedDateToTasksMap();
    const dayTasks = dateMap[calendarSelectedDateStr] || [];
    
    const dateObj = new Date(calendarSelectedDateStr + 'T00:00:00');
    const dateOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const formattedDate = dateObj.toLocaleDateString('en-US', dateOptions);
    
    label.textContent = `Tasks for ${formattedDate}`;
    
    // Add custom objective inputs header
    const addHeader = document.createElement("div");
    addHeader.className = "glass-panel";
    addHeader.style.padding = "14px";
    addHeader.style.display = "flex";
    addHeader.style.gap = "8px";
    addHeader.style.alignItems = "center";
    addHeader.style.borderStyle = "dashed";
    addHeader.style.marginBottom = "10px";
    addHeader.innerHTML = `
        <input type="text" id="calendar-new-task-input" placeholder="Add custom study objective for this day..." style="flex-grow: 1; padding: 8px 12px; border-radius: 8px; background: rgba(0,0,0,0.15); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 0.85rem; outline: none;">
        <select id="calendar-new-task-subject" style="padding: 8px; border-radius: 8px; background: var(--bg-secondary); border: 1px solid var(--border-color); color: var(--text-primary); font-size: 0.85rem; outline: none; cursor: pointer;">
            <option value="General">General</option>
            <option value="Eng. Mathematics">Engineering Maths</option>
            <option value="Discrete Maths">Discrete Maths</option>
            <option value="DS & Algorithms">DS & Algorithms</option>
            <option value="COA — Digital Logic">COA & Digital</option>
            <option value="Operating Systems">Operating Systems</option>
            <option value="DBMS">DBMS</option>
            <option value="Computer Networks">Computer Networks</option>
            <option value="Theory of Computation">TOC</option>
            <option value="Compiler Design">Compiler Design</option>
            <option value="General Aptitude">Aptitude</option>
        </select>
        <button onclick="addCustomCalendarTask()" class="btn-primary" style="padding: 8px 14px; font-size: 0.85rem;">Add</button>
    `;
    container.appendChild(addHeader);
    
    if (dayTasks.length === 0) {
        const emptyMsg = document.createElement("div");
        emptyMsg.className = "glass-panel";
        emptyMsg.style.padding = "16px";
        emptyMsg.style.textAlign = "center";
        emptyMsg.style.color = "var(--text-muted)";
        emptyMsg.textContent = "No study tasks scheduled for this date.";
        container.appendChild(emptyMsg);
        return;
    }
    
    dayTasks.forEach(({ task, index }) => {
        const isCompleted = task.isCustom ? task.completed : appState.completed.includes(index);
        const config = subjectConfig[task.subject] || { name: task.subject, class: "sb-buffer" };
        const matchedResource = GATE_SCHEDULE_DATA.resources.find(r => r.subject === task.subject) || {};
        const noteText = task.isCustom ? "" : (appState.notes[index] || "");
        const dayNum = task.isCustom ? 0 : (dateToDayMap[task.date] || 1);
        
        const taskCard = document.createElement("div");
        taskCard.className = `glass-panel schedule-row ${isCompleted ? 'completed' : ''}`;
        taskCard.style.padding = "16px";
        taskCard.style.display = "flex";
        taskCard.style.flexDirection = "column";
        taskCard.style.gap = "12px";
        
        taskCard.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%;">
                <div style="display: flex; align-items: center; gap: 12px; flex-grow: 1;">
                    <div class="checkbox-container" onclick="event.stopPropagation()">
                        <input type="checkbox" id="cal-chk-${index}" class="check-input" ${isCompleted ? 'checked' : ''} onchange="handleCheckboxChange('${index}', this.checked); setTimeout(renderCalendar, 50)">
                        <label for="cal-chk-${index}" class="check-custom">
                            <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        </label>
                    </div>
                    <span class="subject-badge ${config.class}">${config.name}</span>
                    <div class="session-topic-summary" style="font-weight:600; white-space: normal;" title="${task.topics}">${task.topics}</div>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="font-size:0.8rem; font-weight: 500; color:var(--text-muted);">${task.isCustom ? 'Custom' : 'Day ' + dayNum}</span>
                    ${task.isCustom ? `<button class="btn-icon" style="width:28px; height:28px; color:var(--accent-blue); border-color:transparent; background:transparent;" onclick="editCustomCalendarTask('${index}')" title="Edit Task">✎</button>` : ''}
                    ${task.isCustom ? `<button class="btn-icon" style="width:28px; height:28px; color:var(--accent-red); border-color:transparent; background:transparent;" onclick="deleteCalendarTask('${index}')" title="Delete Task">✕</button>` : ''}
                    ${!task.isCustom ? `<button class="btn-icon" style="width:28px; height:28px; color:var(--accent-red); border-color:transparent; background:transparent;" onclick="deleteCalendarTask('${index}')" title="Delete Task">✕</button>` : ''}
                </div>
            </div>
            <div style="border-top: 1px solid var(--border-color); padding-top: 12px; display: flex; flex-direction: column; gap: 10px;">
                <div style="font-size:0.85rem; color: var(--text-secondary);">
                    <strong>Phase:</strong> ${task.phase || 'Custom Phase'} &bull; <strong>Week:</strong> ${task.week || 'Custom Week'} ${task.week_topic ? `(${task.week_topic})` : ''}
                </div>
                ${!task.isCustom ? `
                <div class="note-input-container">
                    <label for="cal-note-${index}" style="font-size:0.75rem; font-weight:600; color:var(--text-secondary); text-transform:uppercase;">Study Notes & Mistakes Log</label>
                    <textarea id="cal-note-${index}" class="note-textarea" style="height:60px;" placeholder="Log details: formulas, mistake log, or custom pointers..." oninput="saveTaskNotes(${index}, this.value)">${noteText}</textarea>
                </div>
                ` : ''}
                <div style="display: flex; gap: 8px; justify-content: flex-end; margin-top: 4px;">
                    ${matchedResource.english ? `
                        <a href="https://www.youtube.com/results?search_query=gate+computer+science+${encodeURIComponent(task.subject + ' ' + (task.week_topic || ''))}" target="_blank" class="btn-secondary" style="padding: 6px 12px; font-size:0.8rem; text-decoration:none;">
                            🔍 Find Video
                        </a>
                    ` : ''}
                </div>
            </div>
        `;
        container.appendChild(taskCard);
    });
}

window.deleteCalendarTask = function(index) {
    if (!confirm("Are you sure you want to delete this study objective?")) {
        return;
    }
    
    if (typeof index === 'string' && index.startsWith('custom-')) {
        if (appState.customTasks && appState.customTasks[calendarSelectedDateStr]) {
            appState.customTasks[calendarSelectedDateStr] = appState.customTasks[calendarSelectedDateStr].filter(t => t.id !== index);
            saveState();
        }
    } else {
        const idx = parseInt(index);
        if (!isNaN(idx)) {
            if (!appState.deletedTasks) {
                appState.deletedTasks = [];
            }
            if (!appState.deletedTasks.includes(idx)) {
                appState.deletedTasks.push(idx);
            }
            // Remove from completed if present
            const compIdx = appState.completed.indexOf(idx);
            if (compIdx !== -1) {
                appState.completed.splice(compIdx, 1);
            }
            saveState();
        }
    }
    
    renderCalendar();
    updateDashboardStats();
};

window.addCustomCalendarTask = function() {
    const input = document.getElementById("calendar-new-task-input");
    const subjectSelect = document.getElementById("calendar-new-task-subject");
    if (!input || !subjectSelect) return;
    
    const text = input.value.trim();
    if (!text) {
        alert("Please enter an objective description.");
        return;
    }
    
    if (!appState.customTasks) {
        appState.customTasks = {};
    }
    if (!appState.customTasks[calendarSelectedDateStr]) {
        appState.customTasks[calendarSelectedDateStr] = [];
    }
    
    const newTask = {
        id: "custom-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        topics: text,
        subject: subjectSelect.value,
        completed: false,
        isCustom: true
    };
    
    appState.customTasks[calendarSelectedDateStr].push(newTask);
    saveState();
    
    input.value = "";
    // Refresh calendar view and stats to show the new task
    renderCalendar();
    updateDashboardStats();
};

// --- MOCK PERFORMANCE SCORES ---

// Edit custom calendar task
window.editCustomCalendarTask = function(id) {
    if (!appState.customTasks || !calendarSelectedDateStr) return;
    const tasks = appState.customTasks[calendarSelectedDateStr] || [];
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const newDesc = prompt('Edit task description:', task.topics);
    if (newDesc !== null) {
        task.topics = newDesc.trim();
        saveState();
        renderCalendar();
    }
};
function renderScoresTable() {
    const tbody = document.getElementById("score-table-body");
    tbody.innerHTML = "";
    
    // Sort scores by date ascending
    const sorted = [...appState.scores].sort((a,b) => new Date(a.date) - new Date(b.date));
    
    sorted.forEach((score) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td>${score.date}</td>
            <td><strong>${score.name}</strong></td>
            <td>${score.score}%</td>
            <td>${score.target}%</td>
            <td>
                <button class="btn-icon" style="width:28px; height:28px; color:var(--accent-red); border-color:transparent;" onclick="deleteMockScore('${score.id}')" title="Delete Score">
                    ✕
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    if (appState.scores.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">No mock tests logged yet.</td></tr>`;
    }
}

document.getElementById("btn-save-score").addEventListener("click", () => {
    const nameEl = document.getElementById("mock-name");
    const scoreEl = document.getElementById("mock-score");
    const targetEl = document.getElementById("mock-target");
    const dateEl = document.getElementById("mock-date");
    
    if (!nameEl.value || !scoreEl.value || !targetEl.value || !dateEl.value) {
        alert("Please fill in all score fields.");
        return;
    }
    
    const newScore = {
        id: Date.now().toString(),
        name: nameEl.value,
        score: parseFloat(scoreEl.value),
        target: parseFloat(targetEl.value),
        date: dateEl.value
    };
    
    appState.scores.push(newScore);
    saveState();
    
    // Reset form
    nameEl.value = "";
    scoreEl.value = "";
    targetEl.value = "";
    dateEl.value = "";
    
    // Refresh table & charts
    renderScoresTable();
    updateDashboardStats();
    renderMilestones();
    drawAnalyticsChart();
});

window.deleteMockScore = function(id) {
    if (confirm("Are you sure you want to delete this mock test entry?")) {
        appState.scores = appState.scores.filter(s => s.id !== id);
        saveState();
        renderScoresTable();
        updateDashboardStats();
        renderMilestones();
        drawAnalyticsChart();
    }
};

// Draw dynamic SVG charts
function drawAnalyticsChart() {
    const svg = document.getElementById("analytics-chart-svg");
    svg.innerHTML = "";
    
    if (appState.scores.length === 0) {
        svg.innerHTML = `<text x="300" y="110" text-anchor="middle" fill="var(--text-muted)">Log tests below to build score charts</text>`;
        return;
    }
    
    const sorted = [...appState.scores].sort((a,b) => new Date(a.date) - new Date(b.date));
    
    // Chart limits
    const width = 600;
    const height = 220;
    const padding = 35;
    
    // Plot variables
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;
    
    // Draw Y grid lines (0%, 25%, 50%, 75%, 100%)
    const gridValues = [0, 25, 50, 75, 100];
    gridValues.forEach(val => {
        const y = padding + chartHeight - (val / 100) * chartHeight;
        
        // Grid Line
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", padding);
        line.setAttribute("y1", y);
        line.setAttribute("x2", width - padding);
        line.setAttribute("y2", y);
        line.setAttribute("class", "svg-grid-line");
        svg.appendChild(line);
        
        // Y label
        const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
        txt.setAttribute("x", padding - 8);
        txt.setAttribute("y", y + 4);
        txt.setAttribute("text-anchor", "end");
        txt.setAttribute("class", "chart-axis-text");
        txt.textContent = `${val}%`;
        svg.appendChild(txt);
    });
    
    const count = sorted.length;
    let points = [];
    let targetPoints = [];
    
    sorted.forEach((item, idx) => {
        // Calculate X coordinate
        const x = count > 1 ? padding + (idx / (count - 1)) * chartWidth : padding + chartWidth / 2;
        // Calculate Y coordinate
        const y = padding + chartHeight - (item.score / 100) * chartHeight;
        const targetY = padding + chartHeight - (item.target / 100) * chartHeight;
        
        points.push(`${x},${y}`);
        targetPoints.push(`${x},${targetY}`);
        
        // X Axis labels
        const txt = document.createElementNS("http://www.w3.org/2000/svg", "text");
        txt.setAttribute("x", x);
        txt.setAttribute("y", height - padding + 15);
        txt.setAttribute("text-anchor", "middle");
        txt.setAttribute("class", "chart-axis-text");
        // Shorten label if long
        const shortName = item.name.length > 8 ? item.name.slice(0, 7) + ".." : item.name;
        txt.textContent = shortName;
        svg.appendChild(txt);
        
        // Tooltip hover circles
        const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        dot.setAttribute("cx", x);
        dot.setAttribute("cy", y);
        dot.setAttribute("r", 4.5);
        dot.setAttribute("class", "svg-data-dot");
        
        // Tooltip element HTML (simple svg title tag for standard browser hover tooltips)
        const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
        title.textContent = `${item.name}: ${item.score}% (Target: ${item.target}%)\nDate: ${item.date}`;
        dot.appendChild(title);
        
        svg.appendChild(dot);
    });
    
    // Draw target line (dashed grey)
    if (count > 1) {
        const targetPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        targetPath.setAttribute("d", `M ${targetPoints.join(" L ")}`);
        targetPath.setAttribute("fill", "none");
        targetPath.setAttribute("stroke", "var(--text-muted)");
        targetPath.setAttribute("stroke-dasharray", "4,4");
        targetPath.setAttribute("stroke-width", "1.5");
        svg.appendChild(targetPath);
        
        // Draw score line (vibrant cyan gradient)
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", `M ${points.join(" L ")}`);
        path.setAttribute("class", "svg-data-line");
        svg.appendChild(path);
    }
}

// --- FORMULAS CHECKLIST HUB ---
function renderFormulaChecklist() {
    const container = document.getElementById("formula-checklist-container");
    container.innerHTML = "";
    
    // Filter standard 10 syllabus subjects
    const subjects = Object.keys(subjectConfig).filter(sub => {
        return sub !== "Self Assessment" && sub !== "Buffer Day";
    });
    
    subjects.forEach((subject) => {
        const config = subjectConfig[subject];
        const isDone = !!appState.formulas[subject];
        
        const card = document.createElement("div");
        card.className = "glass-panel formula-card";
        
        card.innerHTML = `
            <div class="formula-info">
                <span class="formula-subject-name">${config.name}</span>
                <span class="formula-status-label ${isDone ? 'ready' : ''}" id="formula-lbl-${subject.replace(/\s+/g, '-')}">
                    ${isDone ? '✓ Formula Sheet Ready' : 'Pending handwritten copy'}
                </span>
            </div>
            <div class="checkbox-container">
                <input type="checkbox" id="formula-chk-${subject.replace(/\s+/g, '-')}" class="check-input" ${isDone ? 'checked' : ''} onchange="toggleFormulaSheet('${subject}', this.checked)">
                <label for="formula-chk-${subject.replace(/\s+/g, '-')}" class="check-custom">
                    <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </label>
            </div>
        `;
        container.appendChild(card);
    });
}

window.toggleFormulaSheet = function(subject, checked) {
    appState.formulas[subject] = checked;
    saveState();
    
    const label = document.getElementById(`formula-lbl-${subject.replace(/\s+/g, '-')}`);
    if (label) {
        if (checked) {
            label.textContent = "✓ Formula Sheet Ready";
            label.classList.add("ready");
        } else {
            label.textContent = "Pending handwritten copy";
            label.classList.remove("ready");
        }
    }
    
    renderMilestones();
};

// --- RESOURCES DIRECTORY ---
function renderResources() {
    const container = document.getElementById("resources-grid-container");
    container.innerHTML = "";
    
    GATE_SCHEDULE_DATA.resources.forEach((res) => {
        const card = document.createElement("div");
        card.className = "glass-panel resource-card";
        
        card.innerHTML = `
            <h3 class="resource-subject">${res.subject}</h3>
            <div class="resource-detail-item">
                <span class="resource-label">Recommended English</span>
                <span class="resource-val">${res.english}</span>
            </div>
            <div class="resource-detail-item">
                <span class="resource-label">Recommended Hindi</span>
                <span class="resource-val">${res.hindi}</span>
            </div>
            <div class="resource-detail-item">
                <span class="resource-label">Reference Book</span>
                <span class="resource-val"><strong>${res.book}</strong></span>
            </div>
            <div style="margin-top:6px; display:flex; gap:8px;">
                <a href="https://www.youtube.com/results?search_query=gate+computer+science+${encodeURIComponent(res.subject)}" target="_blank" class="btn-secondary" style="padding: 6px 12px; font-size: 0.75rem; text-decoration:none; flex-grow:1; text-align:center;">
                    Search Playlists
                </a>
                <a href="https://books.google.com/books?q=${encodeURIComponent(res.book)}" target="_blank" class="btn-secondary" style="padding: 6px 12px; font-size: 0.75rem; text-decoration:none; flex-grow:1; text-align:center;">
                    View Book
                </a>
            </div>
        `;
        container.appendChild(card);
    });
}

// --- DATA SETTINGS BACKUP & RESTORE ---
function setupBackupHandlers() {
    const exportBtn = document.getElementById("btn-export-backup");
    const importTrigger = document.getElementById("btn-trigger-import");
    const fileInput = document.getElementById("import-file-input");
    const clearBtn = document.getElementById("btn-clear-database");
    
    // Export JSON file
    exportBtn.addEventListener("click", () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(appState, null, 2));
        const downloadAnchor = document.createElement("a");
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `gate_2027_study_tracker_backup_${new Date().toISOString().slice(0,10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });
    
    // Import triggering
    importTrigger.addEventListener("click", () => {
        fileInput.click();
    });
    
    fileInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const parsed = JSON.parse(evt.target.result);
                
                // Simple validation check
                if (typeof parsed !== 'object' || parsed === null) {
                    throw new Error("Invalid format");
                }
                
                if (confirm("Importing this backup will overwrite your current progress, notes, and scores. Do you want to proceed?")) {
                    appState = { ...initialAppState, ...parsed };
                    saveState();
                    
                    // Reload the entire page to rebind views and restore theme
                    window.location.reload();
                }
            } catch (err) {
                alert("Failed to import backup file. Make sure it is a valid GATE Study Tracker JSON file.");
                console.error("Backup import error:", err);
            }
        };
        reader.readAsText(file);
        
        // Reset file input value
        fileInput.value = "";
    });
    
    // Clear Database state
    clearBtn.addEventListener("click", () => {
        if (confirm("WARNING: This will permanently delete all checked tasks, logged mock scores, and formulas. There is no undo.\n\nAre you sure you want to proceed?")) {
            localStorage.removeItem("gate_prep_tracker_state");
            appState = { ...initialAppState };
            window.location.reload();
        }
    });
}

// --- DYNAMIC DATES CALCULATIONS & SYLLABUS LOGIC ---

function initializeDayMapping() {
    uniqueDatesList = [];
    dateToDayMap = {};
    GATE_SCHEDULE_DATA.schedule.forEach(task => {
        if (!uniqueDatesList.includes(task.date)) {
            uniqueDatesList.push(task.date);
        }
    });
    uniqueDatesList.forEach((d, idx) => {
        dateToDayMap[d] = idx + 1;
    });
}

function getFormattedDate(dateStr) {
    const dayNumber = dateToDayMap[dateStr];
    if (!dayNumber) return "";
    
    if (appState.startDate) {
        const start = new Date(appState.startDate + 'T00:00:00');
        start.setDate(start.getDate() + (dayNumber - 1));
        const options = { day: 'numeric', month: 'short', year: 'numeric' };
        return start.toLocaleDateString('en-US', options);
    }
    return `Day ${dayNumber}`;
}

function getCalculatedDayOfWeek(dayNumber) {
    if (!appState.startDate) return "";
    const start = new Date(appState.startDate + 'T00:00:00');
    start.setDate(start.getDate() + (dayNumber - 1));
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[start.getDay()];
}

// Start Date Configuration Settings Handlers
function setupStartDateSettings() {
    const dateInput = document.getElementById("config-start-date");
    const saveBtn = document.getElementById("btn-save-start-date");
    const clearBtn = document.getElementById("btn-clear-start-date");
    
    if (!dateInput || !saveBtn || !clearBtn) return;
    
    if (appState.startDate) {
        dateInput.value = appState.startDate;
    }
    
    saveBtn.addEventListener("click", () => {
        const val = dateInput.value;
        if (!val) {
            alert("Please select a valid date.");
            return;
        }
        appState.startDate = val;
        saveState();
        
        // Re-calculate and refresh
        calculateCountdown();
        updateDashboardStats();
        renderSchedule();
        renderRecommendationCard();
        if (typeof renderCalendar === "function") {
            renderCalendar();
        }
        alert(`Timeline start date set to: ${val}.\nCalculated finish date: ${getFormattedDate(uniqueDatesList[uniqueDatesList.length - 1])}`);
    });
    
    clearBtn.addEventListener("click", () => {
        appState.startDate = "";
        dateInput.value = "";
        saveState();
        
        // Re-calculate and refresh
        calculateCountdown();
        updateDashboardStats();
        renderSchedule();
        renderRecommendationCard();
        if (typeof renderCalendar === "function") {
            renderCalendar();
        }
        alert("Timeline start date cleared. The tracker will now use relative Day offsets.");
    });
}

// Syllabus Database Object
const GATE_SYLLABUS = {
    "Eng. Mathematics": [
        "Linear Algebra: Matrix algebra, systems of linear equations, eigenvalues and eigenvectors",
        "Calculus: Limits, continuity and differentiability, maxima and minima, mean value theorems, integration",
        "Probability: Random variables, cumulative distribution function, probability mass function, probability density function, expectation, variance, conditional probability, Bayes theorem",
        "Distributions: Uniform, Bernoulli, Binomial, Poisson, Exponential, Normal/Gaussian statistics"
    ],
    "Discrete Maths": [
        "Mathematical Logic: Propositional logic, first-order logic, connectives, tautologies, normal forms",
        "Set Theory: Sets, relations, functions, partial orders, Hasse diagrams, lattices, Boolean algebra",
        "Combinatorics: Counting, permutations, combinations, generating functions, recurrence relations, pigeonhole principle",
        "Graph Theory: Connectivity, paths, cycles, Eulerian and Hamiltonian paths, planar graphs, graph coloring, trees, matching"
    ],
    "COA — Digital Logic": [
        "Number Representations: Binary, octal, hexadecimal, signed representations (1s/2s complement), overflow",
        "Computer Arithmetic: Fixed and floating-point addition, subtraction, multiplication, division, IEEE 754 float",
        "Boolean Algebra: Logic gates, Boolean identities, Karnaugh maps, SOP/POS minimization",
        "Combinational Circuits: Adders, subtractors, multiplexers, decoders, encoders, comparators",
        "Sequential Circuits: Latches, flip-flops, registers, shift registers, counters, Mealy/Moore FSMs",
        "Memory Hierarchy: Cache memory (direct, associative, set-associative), mapping, AMAT, write policies",
        "Instruction Set Architecture: Instruction formats, addressing modes, assembly programming, RISC vs CISC",
        "CPU Design: Control unit, datapath, pipelining, hazards (data, structural, control), CPI, instruction-level parallelism",
        "Input/Output Interface: I/O mapped, memory-mapped, programmed I/O, interrupt-driven, DMA, daisy chain"
    ],
    "DS & Algorithms": [
        "C Programming: Pointers, recursion, dynamic memory allocation, structure & union declarations",
        "Linear Data Structures: Arrays (1D/2D addressing), singly/doubly linked lists, stacks, queues, deques",
        "Trees: Binary trees, traversals (pre/in/post/level order), binary search trees (BST), AVL trees, B/B+ trees, Red-black trees",
        "Heaps: Binary heaps, build-heap operation, priority queues, heapsort",
        "Graphs: Representation (adjacency matrix/list), BFS, DFS, connectivity, properties",
        "Hashing: Hash functions, collision resolution (chaining, open addressing, double hashing), load factor",
        "Asymptotic Analysis: Big-O, Omega, Theta, recurrence equations, Master Theorem",
        "Algorithm Design: Greedy method (activity selection, knapsack, Huffman), Divide and conquer (merge/quick sort)",
        "Dynamic Programming: Memoization vs tabulation, LCS, LIS, 0/1 knapsack, matrix chain multiplication",
        "Graph Algorithms: Dijkstra, Bellman-Ford, Floyd-Warshall, Prim's, Kruskal's, Topological sort, SCC"
    ],
    "Operating Systems": [
        "OS Basics: System calls, kernel models, user vs kernel mode execution",
        "Process Management: Process control block (PCB), thread models, IPC models, context switching",
        "CPU Scheduling: FCFS, SJF, SRTF, Round Robin, Priority, Multilevel Feedback Queues, calculations",
        "Process Synchronization: Critical section, race conditions, Peterson's solution, semaphores, monitors, mutexes",
        "Deadlocks: Mutual exclusion, hold-wait, no preemption, circular wait, Bankers algorithm, deadlock recovery",
        "Memory Management: Contiguous partitioning, fragmentation, paging, segmentations, multi-level page tables, TLB",
        "Virtual Memory: Page fault handling, demand paging, thrashing, page replacement (FIFO, LRU, Optimal)",
        "File Systems: Directory structures, allocation methods (indexed, contiguous, linked), UNIX inode, disk scheduling"
    ],
    "DBMS": [
        "ER Model: Entity sets, attributes, key constraints, relationship cardinalities, participation, ER-to-relational",
        "Relational Model: Relational algebra, tuple/domain calculus, keys, referential integrity",
        "SQL: DDL queries, DML queries, joins, aggregations, subqueries, view definitions, triggers",
        "Normalization: Functional dependencies, closure, candidate keys, minimal cover, 1NF, 2NF, 3NF, BCNF",
        "Transactions: ACID properties, transaction states, serializability (conflict and view), serialization testing",
        "Concurrency Control: Lock-based protocols, 2-Phase Locking (2PL), strict 2PL, deadlock prevention/detection",
        "Indexing: Dense vs sparse index, B+ tree index structure, insertion and deletion search times"
    ],
    "Computer Networks": [
        "Network Layer Models: ISO/OSI model, TCP/IP protocol suite, layer duties & PDUs",
        "Data Link Layer: Framing, flow control (sliding window), error detection (CRC, parity), error correction (Hamming)",
        "Access Protocols: Pure/Slotted ALOHA, CSMA, CSMA/CD, CSMA/CA, Ethernet (802.3)",
        "Network Layer Routing: IPv4/IPv6 headers, CIDR subnetting, packet fragmentation, distance vector vs link state routing",
        "Transport Layer Protocols: TCP vs UDP, TCP 3-way handshake, flow control, congestion control (AIMD, Tahoe, Reno)",
        "Application Layer Protocols: DNS, HTTP, SMTP, POP3, IMAP, FTP, SSH, basic SSL/TLS security"
    ],
    "Theory of Computation": [
        "Regular Languages: Finite automata (DFA, NFA, epsilon-NFA), regular expressions, regular grammars",
        "State Minimization: DFA minimization algorithms, equivalence classes, Myhill-Nerode theorem",
        "Pumping Lemma: Proving languages are non-regular, proving languages are non-context-free",
        "Context-Free Languages: Context-free grammars (CFG), parse trees, ambiguity, Chomsky/Greibach normal forms, PDAs",
        "Turing Machines: Recursive & recursively enumerable languages, multi-tape TMs, undecidability, Halting problem, Rice's theorem",
        "Complexity Theory: Polynomial-time reductions, P, NP, NP-hard, NP-complete classes, Cook-Levin theorem"
    ],
    "Compiler Design": [
        "Lexical Analysis: Scanner generator, token patterns, regular expressions, lexical errors",
        "Syntax Analysis: Grammars, top-down parsers (LL1, LL parsing tables), bottom-up parsers (Shift-reduce, LR0, SLR1, CLR1, LALR1)",
        "Semantic Analysis: Syntax-directed definitions (SDD), synthesized vs inherited attributes, S-attributed and L-attributed SDTs",
        "Intermediate Code: Three-address code (quadruples, triples), syntax trees, DAG representations",
        "Code Optimization: Basic blocks, control flow graphs, loop optimization, constant folding, dead code removal",
        "Code Generation: Register allocation by graph coloring, instruction selection, peephole optimization"
    ],
    "General Aptitude": [
        "Verbal Ability: English grammar, sentence completion, verbal analogies, word groups, critical reasoning",
        "Quantitative Aptitude: Numerical computation, ratio & proportion, percentage, powers, logarithms, permutations & combinations",
        "Data Interpretation: Bar charts, pie charts, tables, line graphs, data analytics"
    ]
};

let activeSyllabusSubject = "Eng. Mathematics";
let syllabusSearchQuery = "";

function setupSyllabusExplorer() {
    const tabsContainer = document.getElementById("syllabus-tabs-container");
    const searchInput = document.getElementById("syllabus-search");
    
    if (!tabsContainer || !searchInput) return;
    
    // Check if mastery object is initialized
    if (!appState.syllabusMastery) {
        appState.syllabusMastery = {};
    }
    
    // Render Subject selector tabs
    tabsContainer.innerHTML = "";
    Object.keys(GATE_SYLLABUS).forEach(sub => {
        const config = subjectConfig[sub] || { name: sub };
        const btn = document.createElement("button");
        btn.className = `chip-button ${sub === activeSyllabusSubject ? 'active' : ''}`;
        btn.textContent = config.name;
        btn.addEventListener("click", () => {
            activeSyllabusSubject = sub;
            document.querySelectorAll("#syllabus-tabs-container .chip-button").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            renderSyllabusTopics();
        });
        tabsContainer.appendChild(btn);
    });
    
    // Search listener
    searchInput.addEventListener("input", (e) => {
        syllabusSearchQuery = e.target.value.toLowerCase();
        renderSyllabusTopics();
    });
    
    renderSyllabusTopics();
}

function renderSyllabusTopics() {
    const list = document.getElementById("syllabus-topics-list");
    const titleEl = document.getElementById("syllabus-active-subject-title");
    const progressLabel = document.getElementById("syllabus-subject-progress-label");
    const progressBar = document.getElementById("syllabus-subject-progress-bar");
    
    if (!list || !titleEl || !progressLabel || !progressBar) return;
    
    list.innerHTML = "";
    
    const config = subjectConfig[activeSyllabusSubject] || { name: activeSyllabusSubject };
    titleEl.textContent = `${config.name} Syllabus`;
    
    const topics = GATE_SYLLABUS[activeSyllabusSubject] || [];
    let totalCount = topics.length;
    let masteredCount = 0;
    
    // Filter and render topics
    topics.forEach((topic) => {
        const isMastered = !!appState.syllabusMastery[topic];
        if (isMastered) masteredCount++;
        
        // Apply search query filtering
        if (syllabusSearchQuery && !topic.toLowerCase().includes(syllabusSearchQuery)) {
            return;
        }
        
        const row = document.createElement("div");
        row.className = "subject-summary-item";
        row.style.padding = "12px";
        row.style.background = "rgba(255, 255, 255, 0.02)";
        row.style.display = "flex";
        row.style.alignItems = "center";
        row.style.justifyContent = "space-between";
        row.style.gap = "16px";
        row.style.borderRadius = "8px";
        row.style.border = "1px solid var(--border-color)";
        
        const id = "syllabus-topic-" + hashString(topic);
        
        row.innerHTML = `
            <div style="flex-grow: 1; font-size: 0.9rem; color: var(--text-primary); text-align: left; ${isMastered ? 'text-decoration: line-through; color: var(--text-muted);' : ''}">
                ${topic}
            </div>
            <div class="checkbox-container">
                <input type="checkbox" id="${id}" class="check-input" ${isMastered ? 'checked' : ''} onchange="toggleSyllabusTopicMastery('${activeSyllabusSubject}', '${escapeQuote(topic)}', this.checked)">
                <label for="${id}" class="check-custom">
                    <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </label>
            </div>
        `;
        list.appendChild(row);
    });
    
    // Progress calculation
    progressLabel.textContent = `${masteredCount} / ${totalCount} Mastered`;
    const percent = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;
    progressBar.style.width = `${percent}%`;
}

// Simple string hash helper for IDs
function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash).toString(36);
}

function escapeQuote(str) {
    return str.replace(/'/g, "\\'");
}

window.toggleSyllabusTopicMastery = function(subject, topic, checked) {
    if (!appState.syllabusMastery) {
        appState.syllabusMastery = {};
    }
    appState.syllabusMastery[topic] = checked;
    saveState();
    
    // Dynamic refresh progress
    renderSyllabusTopics();
};
