let assignments = [
    "Unassigned",
    "Ocean's Front",
    "Ocean's Back",
    "ASCO",
    "Japanese Garden",
    "FEA",
    "Penguin",
    "Lunch",
    "Learning Station",
    "Windows",
    "Group Practice",
    "1 on 1",
    "Break",
    "Training",
    "Other Task",
    "Presentation",
    "Study Time"
];

let requiredStations = [
    "Ocean's Front",
    "Ocean's Back",
    "ASCO",
    "Japanese Garden"
];

const colors = {
    "Unassigned": "#F0F1F3",
    "Ocean's Front": "#D7F0FF",
    "Ocean's Back": "#173B67",
    "ASCO": "#F4D8A8",
    "Japanese Garden": "#D9F0D8",
    "FEA": "#F7CDAF",
    "Penguin": "#F6D0DF",
    "Lunch": "#FBD8D8",
    "Learning Station": "#E9DDFB",
    "Windows": "#F4E5B5",
    "Group Practice": "#D1DDF9",
    "1 on 1": "#F5D7B9",
    "1 on 1 + Interp": "#F5D7B9",
    "Training": "#BFE7E4",
    "Break": "#E4E7EB",
    "Other Task": "#E3D6CB",
    "Presentation": "#E7C6F3",
    "Study Time": "#D5E3FA"
};

function assignmentTextColor(assignment) {
    return assignment === "Ocean's Back" ? '#FFFFFF' : '#203044';
}


let employees = [];

function makeTimeBlocks(endMinutes = 1080) {
    const blocks = [];

    // 15-minute blocks from 8 AM to the selected end time.
    for (let time = 480; time < endMinutes; time += 15) {
        blocks.push({
            start: time,
            end: time + 15
        });
    }

    return blocks;
}

let timeBlocks = makeTimeBlocks();

function formatTime(minutes) {
    let hour = Math.floor(minutes / 60);
    let minute = minutes % 60;
    const suffix = hour >= 12 ? "PM" : "AM";

    hour = hour % 12 || 12;

    return hour + ":" +
        String(minute).padStart(2, "0") +
        " " + suffix;
}

function formatBlock(block) {
    return formatTime(block.start) +
        " - " + formatTime(block.end);
}

function parseTime(value) {
    if (!value) return null;

    value = value.trim().toUpperCase();

    let match = value.match(
        /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/
    );

    if (!match) return null;

    let hour = Number(match[1]);
    let minute = Number(match[2]);
    const suffix = match[3];

    if (minute > 59 || hour > 23) return null;

    if (suffix) {
        if (hour < 1 || hour > 12) return null;
        if (suffix === "AM" && hour === 12) hour = 0;
        if (suffix === "PM" && hour !== 12) hour += 12;
    }

    return hour * 60 + minute;
}

function getEmployeeNames() {
    return employees.map(employee => employee.name);
}

function clearImport() {
    document.getElementById("excelPaste").value = "";
}

function importEmployees() {
    const raw = document.getElementById("excelPaste").value.trim();

    if (!raw) {
        alert("Please paste your Excel employee information.");
        return;
    }

    const lines = raw.split(/\r?\n/);
    const imported = [];

    lines.forEach((line, index) => {
        const columns = line.includes("\t")
            ? line.split("\t")
            : line.split(",");

        if (columns.length < 3) return;

        const name = columns[0].trim();
        const start = parseTime(columns[1]);
        const end = parseTime(columns[2]);

        if (index === 0 &&
            /employee|name/i.test(name)) return;

        if (!name || start === null || end === null ||
            start >= end) return;

        imported.push({
            name: name,
            start: start,
            end: end
        });
    });

    if (imported.length === 0) {
        alert("No valid employees found. Check your three columns and time formats.");
        return;
    }

    employees = imported;

    document.getElementById("employeeCount").value =
        employees.length;

    buildSchedule();

    document.getElementById("importStatus").innerHTML =
        "<span class='status-good'>" +
        employees.length +
        " employees successfully imported.</span>";
}

function employeeWorks(employee, block) {
    return employee.start <= block.start &&
        employee.end >= block.end;
}

function buildSchedule() {
    invalidateAutoPreview();
    let count = employees.length || Number(
        document.getElementById("employeeCount").value
    );

    count = Math.max(1, Math.min(36, count || 1));

    if (employees.length !== count) {
        employees = Array.from(
            { length: count },
            (_, index) => ({
                name: "Employee " + (index + 1),
                start: 590,
                end: 1080
            })
        );
    }

    const employeeCount = document.getElementById("employeeCount");
    if (employeeCount) employeeCount.value = count;

    let html = "<table><thead><tr>";
    html += "<th>Time Block</th>";

    employees.forEach((employee, index) => {
        html += "<th>";
        html += "<input class='employee-input' ";
        html += "data-index='" + index + "' ";
        html += "value='" + escapeHTML(employee.name) + "'>";
        html += "<div class='small-text'>";
        html += formatTime(employee.start) + " - ";
        html += formatTime(employee.end);
        html += "</div></th>";
    });

    html += "</tr></thead><tbody>";

    timeBlocks.forEach((block, rowIndex) => {
        html += "<tr data-start='" + block.start + "'>";
        html += "<td class='time-cell'>";
        html += formatBlock(block) + "</td>";

        employees.forEach((employee, employeeIndex) => {
            const available = employeeWorks(employee, block);

            html += "<td>";
            html += "<select class='assignment' ";
            html += "data-row='" + rowIndex + "' ";
            html += "data-employee='" + employeeIndex + "' ";
            html += available ? "" : "disabled ";

            html += ">";

            assignments.forEach(item => {
                html += "<option value='" +
                    escapeHTML(item) + "'>" +
                    escapeHTML(item) + "</option>";
            });

            html += "</select>";
            html += "<div class='assignment-detail-fields' hidden></div>";
            html += "</td>";
        });

        html += "</tr>";
    });

    html += "</tbody></table>";

    document.getElementById("tableContainer").innerHTML = html;

    document.querySelectorAll(".assignment").forEach(select => {
        const t = Number(select.dataset.row);
        select.addEventListener("change", () => assignmentChanged(select));
        if (!select.disabled && timeBlocks[t].start < 585) {
            select.value = "Study Time";
            select.dataset.autoGenerated = "yes";
        }
        colorDropdown(select);
    });

    refreshPresentationEmployees();
    refreshPresentationDisplay();
    connectEmployeeInputs();

    document.getElementById("coverageStatus").innerHTML =
        "Schedule created. " + employees.length +
        " employees and " + timeBlocks.length +
        " time blocks.";
    renderReadableSchedule();
    document.dispatchEvent(new CustomEvent("scheduler:employees-changed"));
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function colorDropdown(dropdown) {
    dropdown.style.backgroundColor =
        colors[dropdown.value] || "white";
}


function assignmentChanged(dropdown) {
    invalidateAutoPreview();
    delete dropdown.dataset.autoGenerated;
    if (dropdown.dataset.presentationManaged === 'yes' && dropdown.value !== 'Presentation') {
        dropdown.dataset.previousAssignment = dropdown.value;
        const e=Number(dropdown.dataset.employee), t=Number(dropdown.dataset.row);
        document.querySelectorAll('.presentation').forEach(p=>{
            if(p.querySelector('.presentation-employee').value!==employees[e].name) return;
            const a=parseTime(p.querySelector('.presentation-start').value), b=parseTime(p.querySelector('.presentation-end').value);
            if(a!==null&&b!==null&&timeBlocks[t].start<b&&timeBlocks[t].end>a) p.querySelector('.presentation-employee').value='';
        });
        refreshPresentationDisplay();
        return;
    }
    colorDropdown(dropdown);
    updateAssignmentDetails(dropdown);
    inheritContinuousAssignmentDetails(dropdown);
    renderReadableSchedule();
}

function updateAssignmentDetails(dropdown) {
    const container = dropdown.parentElement.querySelector(".assignment-detail-fields");
    const assignment = dropdown.value;
    const needsLocation = assignment === "Learning Station" || assignment === "Windows";
    const needsOtherTask = assignment === "Other Task";

    // Only Learning Station, Windows, and Other Task have editable details.
    container.hidden = !needsLocation && !needsOtherTask;
    if (container.hidden) return;

    if (needsLocation && !container.querySelector("[data-field='location']")) {
        addAssignmentField(container, "Location / details", "Enter location or details...", "location");
    }
    if (needsOtherTask && !container.querySelector("[data-field='task-name']")) {
        addAssignmentField(container, "Task name", "What is the task?", "task-name");
        addAssignmentField(container, "Details", "Additional details...", "task-details");
    }
    container.querySelectorAll("[data-field]").forEach(field => {
        const kind = field.dataset.field;
        field.closest(".assignment-field").hidden = needsLocation
            ? kind !== "location"
            : kind !== "task-name" && kind !== "task-details";
    });
}

function addAssignmentField(container, labelText, placeholder, fieldType) {
    const wrapper = document.createElement("div");
    wrapper.className = "assignment-field";

    const label = document.createElement("label");
    label.className = "small-text";
    label.textContent = labelText;

    const field = document.createElement(
        fieldType === "task-details" || fieldType === "location"
            ? "textarea"
            : "input"
    );
    field.dataset.field = fieldType ||
        (labelText === "Location / details" ? "location" : "task-name");
    field.placeholder = placeholder;
    field.setAttribute("aria-label", labelText);

    wrapper.appendChild(label);
    wrapper.appendChild(field);
    container.appendChild(wrapper);
    field.addEventListener("input", () => {
        propagateContinuousAssignmentDetails(container.closest('td').querySelector('.assignment'));
        renderReadableSchedule();
    });
}



function checkCoverage() {
    const rows = document.querySelectorAll(
        "#tableContainer tbody tr"
    );

    const messages = [];
    let completeBlocks = 0;

    const coverageStart = parseTime(document.getElementById('coverageStart')?.value || '08:00');
    const coverageEnd = parseTime(document.getElementById('coverageEnd')?.value || '18:00');
    let checkedBlocks = 0;
    rows.forEach((row, rowIndex) => {
        if (coverageStart === null || coverageEnd === null || timeBlocks[rowIndex].start < coverageStart || timeBlocks[rowIndex].end > coverageEnd) return;
        checkedBlocks++;
        const blockName = row.cells[0].innerText;
        const selects = Array.from(
            row.querySelectorAll(".assignment")
        );

        const staffed = selects
            .filter(select => !select.disabled)
            .map(select => select.value);

        const missing = requiredStations.filter(
            station => !staffed.includes(station)
        );

        if (missing.length === 0) {
            completeBlocks++;
        } else {
            messages.push(
                blockName + "\nMissing: " + missing.join(", ")
            );
        }
    });

    const status = document.getElementById("coverageStatus");

    if (messages.length === 0) {
        status.innerHTML =
            "<span class='status-good'><strong>✅ All four stations " +
            "are covered in every time block!</strong></span>";
    } else {
        status.innerHTML =
            "<span class='status-bad'><strong>⚠️ Coverage issues found</strong></span>" +
            "\n\n" + messages.join("\n\n") +
            "\n\n" + completeBlocks + " of " +
            checkedBlocks + " blocks fully covered.";
    }
}




let presentationTemplates = {
    Monday: [
        { name: "Nature Story Time", start: "10:15", end: "10:45" },
        { name: "Stingray Feed", start: "11:30", end: "12:00" },
        { name: "Penguin Encounter", start: "12:50", end: "14:00" },
        { name: "Shark Talk/Training", start: "13:30", end: "13:45" },
        { name: "Leopard Enrichment", start: "13:30", end: "13:45" },
        { name: "Nature Story Time", start: "14:15", end: "14:45" },
        { name: "Penguin Feed", start: "15:00", end: "15:15" }
    ],
    Tuesday: [
        { name: "Nature Story Time", start: "10:15", end: "10:45" },
        { name: "Giants Feed", start: "10:30", end: "10:45" },
        { name: "Piranha Feed", start: "11:00", end: "11:15" },
        { name: "Stingray Feed", start: "11:30", end: "12:00" },
        { name: "Penguin Encounter", start: "12:50", end: "14:00" },
        { name: "Shark Talk", start: "13:30", end: "13:45" },
        { name: "Otter Enrichment", start: "13:30", end: "13:45" },
        { name: "Nature Story Time", start: "14:15", end: "14:45" },
        { name: "Penguin Feed", start: "15:00", end: "15:15" }
    ],
    Wednesday: [
        { name: "Nature Story Time", start: "10:15", end: "10:45" },
        { name: "Shark Talk", start: "13:30", end: "13:45" },
        { name: "Leopard Enrichment", start: "13:30", end: "13:45" },
        { name: "Nature Story Time", start: "14:15", end: "14:45" },
        { name: "Sloth Training", start: "14:30", end: "14:45" }
    ],
    Thursday: [
        { name: "Nature Story Time", start: "10:15", end: "10:45" },
        { name: "Dive Chat", start: "11:00", end: "11:15" },
        { name: "Stingray Feed", start: "11:30", end: "12:00" },
        { name: "Penguin Encounter", start: "12:50", end: "14:00" },
        { name: "Shark Training", start: "13:30", end: "13:45" },
        { name: "Otter Enrichment", start: "13:30", end: "13:45" },
        { name: "Nature Story Time", start: "14:15", end: "14:45" },
        { name: "Penguin Feed", start: "15:00", end: "15:15" }
    ],
    Friday: [
        { name: "Nature Story Time", start: "10:15", end: "10:45" },
        { name: "Giants Feed", start: "10:30", end: "10:45" },
        { name: "Stingray Feed", start: "11:30", end: "12:00" },
        { name: "Penguin Encounter", start: "12:50", end: "14:00" },
        { name: "Shark Talk", start: "13:30", end: "13:45" },
        { name: "Leopard Enrichment", start: "13:30", end: "13:45" },
        { name: "Nature Story Time", start: "14:15", end: "14:45" },
        { name: "Sloth Training", start: "14:30", end: "14:45" },
        { name: "Penguin Feed", start: "15:00", end: "15:15" }
    ],
    Saturday: [
        { name: "Nature Story Time", start: "10:15", end: "10:45" },
        { name: "Dive Chat", start: "11:00", end: "11:15" },
        { name: "Stingray Feed", start: "11:30", end: "12:00" },
        { name: "Penguin Encounter", start: "12:50", end: "14:00" },
        { name: "Shark Talk/Training", start: "13:30", end: "13:45" },
        { name: "Otter Enrichment", start: "13:30", end: "13:45" },
        { name: "Nature Story Time", start: "14:15", end: "14:45" },
        { name: "Sloth Training", start: "14:30", end: "14:45" },
        { name: "Penguin Feed", start: "15:00", end: "15:15" }
    ],
    Sunday: [
        { name: "Nature Story Time", start: "10:15", end: "10:45" },
        { name: "Stingray Feed", start: "11:30", end: "12:00" },
        { name: "Penguin Encounter", start: "12:50", end: "14:00" },
        { name: "Shark Talk/Training", start: "13:30", end: "13:45" },
        { name: "Nature Story Time", start: "14:15", end: "14:45" },
        { name: "Penguin Feed", start: "15:00", end: "15:15" }
    ],
    Custom: []
};

let stationTaskLabels = {};

// Settings are stored locally until shared storage is implemented in a later update.
const SETTINGS_KEY = "aquarium-scheduler-settings-v2a";
const defaultBumpStations = [...requiredStations];
const defaultAssignments = [...assignments];
const defaultLabels = {...stationTaskLabels};
const defaultTemplates = structuredClone(presentationTemplates);
const protectedAssignments = ["Unassigned", "Lunch", "Break", "Presentation", "Study Time"];
// Durations are 15-minute slots; settings UI displays minutes.
const defaultRules = {
    bumpMin: 30, bumpMax: 60, coveragePriority: true,
    flex: {
        FEA: {min:30,max:60,capacity:3,auto:true,priority:0},
        Penguin: {min:30,max:60,capacity:1,auto:true,priority:6},
        'Learning Station': {min:60,max:90,capacity:6,auto:true,priority:42},
        Windows: {min:15,max:15,capacity:null,auto:true,priority:65},
        'Group Practice': {min:15,max:60,capacity:null,auto:false,priority:10}
    }
};
let schedulingRules = structuredClone(defaultRules);
function normalizeRules(raw, flexNames) {
    const source = raw && typeof raw === 'object' ? raw : {};
    const validMinutes = (v, fallback) => Number.isInteger(v) && v >= 15 && v <= 240 && v % 15 === 0 ? v : fallback;
    const bumpMin = validMinutes(source.bumpMin, defaultRules.bumpMin);
    const bumpMax = Math.max(bumpMin, validMinutes(source.bumpMax, defaultRules.bumpMax));
    const flex = {};
    for (const name of flexNames) {
        const defaults = defaultRules.flex[name] || {min:15,max:60,capacity:null,auto:false,priority:10};
        const item = source.flex?.[name] || {};
        const min = validMinutes(item.min, defaults.min);
        const max = Math.max(min, validMinutes(item.max, defaults.max));
        const capacity = item.capacity === null ? null : Number.isInteger(item.capacity) && item.capacity >= 1 && item.capacity <= 36 ? item.capacity : defaults.capacity;
        flex[name] = {min,max,capacity,auto:typeof item.auto === 'boolean' ? item.auto : defaults.auto,
            priority:Number.isInteger(item.priority) && item.priority>=0 && item.priority<=100 ? item.priority : defaults.priority};
    }
    return {bumpMin,bumpMax,coveragePriority:true,flex};
}

function safeSettings() {
    try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null"); }
    catch { return null; }
}
function applySettings(settings) {
    if (!settings) return;
    const bumps = Array.isArray(settings.bumpStations) ? settings.bumpStations : defaultBumpStations;
    const flex = Array.isArray(settings.flexStations) ? settings.flexStations : defaultAssignments.filter(x => !defaultBumpStations.includes(x) && !protectedAssignments.includes(x));
    requiredStations = [...bumps];
    assignments = [...new Set([...protectedAssignments, ...bumps, ...flex])];
    stationTaskLabels = {...settings.labels};
    presentationTemplates = {...defaultTemplates, ...(settings.templates || {})};
    schedulingRules = normalizeRules(settings.rules, flex);
}
applySettings(safeSettings());
export function getSchedulerSettings() {
    return {
        bumpStations: [...requiredStations],
        flexStations: assignments.filter(x => !requiredStations.includes(x) && !protectedAssignments.includes(x)),
        labels: {...stationTaskLabels},
        templates: structuredClone(presentationTemplates),
        rules: structuredClone(schedulingRules)
    };
}
export function saveSchedulerSettings(settings, { rebuildSchedule = true } = {}) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    applySettings(settings);
    if (rebuildSchedule) buildSchedule();
    checkCoverage();
    document.dispatchEvent(new Event("scheduler-settings-changed"));
}
export function resetSchedulerSettings() {
    localStorage.removeItem(SETTINGS_KEY);
    requiredStations = [...defaultBumpStations];
    assignments = [...defaultAssignments];
    stationTaskLabels = {...defaultLabels};
    presentationTemplates = structuredClone(defaultTemplates);
    schedulingRules = normalizeRules(null, defaultAssignments.filter(x => !defaultBumpStations.includes(x) && !protectedAssignments.includes(x)));
    buildSchedule();
    checkCoverage();
    document.dispatchEvent(new Event("scheduler-settings-changed"));
}
export function saveCurrentPresentationPreset(day) {
    const entries = [...document.querySelectorAll("#presentations .presentation")].map(el => ({
        name: el.querySelector(".presentation-name")?.value.trim() || "",
        start: el.querySelector(".presentation-start")?.value || "",
        end: el.querySelector(".presentation-end")?.value || ""
    })).filter(x => x.name && x.start && x.end && x.end > x.start);
    const settings = getSchedulerSettings();
    settings.templates[day] = entries;
    saveSchedulerSettings(settings, {rebuildSchedule: false});
    return entries.length;
}

function loadPresentationTemplate() {
    const day = document.getElementById("presentationDay").value;
    const template = presentationTemplates[day] || [];

    document.getElementById("presentations").innerHTML = "";

    template.forEach(presentation => {
        addPresentation(
            presentation.name,
            presentation.start,
            presentation.end
        );
    });

    refreshPresentationDisplay();
}

function addPresentation(name = "", start = "", end = "") {
    const div = document.createElement("div");
    div.className = "presentation";

    div.innerHTML = `
        <input class="presentation-name"
            placeholder="Presentation Name"
            value="${escapeHTML(name)}">

        <label>Start:</label>
        <input class="presentation-time presentation-start"
            type="time" value="${escapeHTML(start)}">

        <label>End:</label>
        <input class="presentation-time presentation-end"
            type="time" value="${escapeHTML(end)}">

        <label>Employee:</label>
        <select class="presentation-employee"></select>

        <button class="danger" type="button" data-action="remove">
            Remove
        </button>
    `;

    document.getElementById("presentations").appendChild(div);

    div.querySelector('[data-action="remove"]').addEventListener("click", () => {
        const presentationName =
            div.querySelector('.presentation-name').value.trim() || 'this presentation';
        if (!window.confirm(
            `Are you sure you would like to remove ${presentationName}?`
        )) return;
        div.remove();
        refreshPresentationDisplay();
    });
    div.querySelectorAll("input, select").forEach(control => {
        control.addEventListener("change", () => {
            refreshPresentationDisplay();
            renderReadableSchedule();
        });
    });

    refreshPresentationEmployees();
    refreshPresentationDisplay();
}

function refreshPresentationEmployees() {
    document.querySelectorAll(
        ".presentation-employee"
    ).forEach(select => {
        const previous = select.value;

        select.innerHTML = "";

        const blank = document.createElement("option");
        blank.value = "";
        blank.textContent = "Unassigned";
        select.appendChild(blank);

        employees.forEach(employee => {
            const option = document.createElement("option");
            option.value = employee.name;
            option.textContent = employee.name;
            select.appendChild(option);
        });

        if (employees.some(employee =>
            employee.name === previous)) {
            select.value = previous;
        }
    });
}

function refreshPresentationDisplay() {
    invalidateAutoPreview();
    // Remove only presentation-managed assignments; preserve ordinary manual edits.
    document.querySelectorAll('.assignment').forEach(select => {
        if (select.dataset.presentationManaged === 'yes') {
            select.value = select.dataset.previousAssignment || 'Unassigned';
            if (select.dataset.previousAuto === 'yes') select.dataset.autoGenerated='yes';
            else delete select.dataset.autoGenerated;
            delete select.dataset.presentationManaged;
            delete select.dataset.previousAssignment;
            delete select.dataset.previousAuto;
            colorDropdown(select);
            updateAssignmentDetails(select);
        }
    });
    document.querySelectorAll('.presentation-tag').forEach(tag => tag.remove());
    const rows = document.querySelectorAll('#tableContainer tbody tr');
    const conflicts=[];
    document.querySelectorAll('.presentation').forEach(p => {
        const name = p.querySelector('.presentation-name').value.trim();
        const start = parseTime(p.querySelector('.presentation-start').value);
        const end = parseTime(p.querySelector('.presentation-end').value);
        const who = p.querySelector('.presentation-employee').value;
        const e = employees.findIndex(x => x.name === who);
        if (!name || start === null || end === null || end <= start || e < 0) return;
        timeBlocks.forEach((block,t) => {
            if (block.start >= end || block.end <= start) return;
            const cell=rows[t]?.cells[e+1];
            const select=cell?.querySelector('.assignment');
            if (!select || select.disabled) {
                conflicts.push(`${who}: ${name} falls outside their shift at ${formatBlock(block)}`);
                return;
            }
            if (select.value==='Presentation' && select.dataset.presentationManaged==='yes') {
                conflicts.push(`${who}: overlapping presentations at ${formatBlock(block)}`);
            } else {
                if (select.value !== 'Unassigned' && select.dataset.autoGenerated !== 'yes')
                    conflicts.push(`${who}: ${name} replaces a manual ${select.value} assignment at ${formatBlock(block)}`);
                select.dataset.previousAssignment=select.value;
                select.dataset.previousAuto=select.dataset.autoGenerated || '';
                select.dataset.presentationManaged='yes';
                delete select.dataset.autoGenerated;
                select.value='Presentation';
                colorDropdown(select);
                updateAssignmentDetails(select);
            }
            const tag=document.createElement('div');
            tag.className='presentation-tag';
            tag.textContent='🎤 '+name;
            cell.appendChild(tag);
        });
    });
    const notice=document.getElementById('presentationConflicts');
    if (notice) notice.textContent=conflicts.length ? 'Presentation conflicts: '+conflicts.slice(0,8).join(' | ')+(conflicts.length>8?' …':'') : '';
    renderReadableSchedule();
}


// A contiguous assignment is a run of matching activities for the same educator.
// Details belong to that run, not to every individual 15-minute cell.
function continuousAssignmentCells(select) {
    if (!select || !['Learning Station', 'Windows', 'Other Task'].includes(select.value)) return [];
    const employee = select.dataset.employee;
    const row = Number(select.dataset.row);
    const activity = select.value;
    const result = [select];
    for (const direction of [-1, 1]) {
        for (let i = row + direction; i >= 0 && i < timeBlocks.length; i += direction) {
            const neighbor = document.querySelector(`.assignment[data-employee="${employee}"][data-row="${i}"]`);
            if (!neighbor || neighbor.disabled || neighbor.value !== activity) break;
            if (direction < 0) result.unshift(neighbor);
            else result.push(neighbor);
        }
    }
    return result;
}

function detailFieldValues(select) {
    const values = {};
    select.parentElement.querySelectorAll('.assignment-detail-fields [data-field]').forEach(field => {
        if (!field.closest('.assignment-field').hidden) values[field.dataset.field] = field.value;
    });
    return values;
}

function applyDetailValues(select, values) {
    updateAssignmentDetails(select);
    for (const [key, value] of Object.entries(values)) {
        const field = select.parentElement.querySelector(`.assignment-detail-fields [data-field="${key}"]`);
        if (field) field.value = value;
    }
}

function propagateContinuousAssignmentDetails(select) {
    if (!select) return;
    const values = detailFieldValues(select);
    continuousAssignmentCells(select).forEach(other => {
        if (other !== select) applyDetailValues(other, values);
    });
}

// When a new segment is added to an existing run, inherit its details.
// Prefer the preceding segment; otherwise use the following one.
function inheritContinuousAssignmentDetails(select) {
    const run = continuousAssignmentCells(select);
    if (run.length < 2) return;
    const index = run.indexOf(select);
    const source = run[index - 1] || run[index + 1];
    const values = detailFieldValues(source);
    run.forEach(other => applyDetailValues(other, values));
}



function getCellDetails(cell) {
    const assignment = cell.querySelector('.assignment')?.value;
    const value = key => cell.querySelector(`[data-field="${key}"]`)?.value.trim() || '';
    if (assignment === "Windows" || assignment === "Learning Station") {
        return value('location');
    }
    if (assignment === 'Other Task') {
        return [value('task-name'), value('task-details')].filter(Boolean).join(' · ');
    }
    return '';
}

// Opening and closing are display labels on the first and last bump-station
// assignments, not additional scheduled time. They follow manual edits too.

function addOpeningClosingLabels(entries) {
    const eligible = entries.map((entry, i) => stationTaskLabels[entry.assignment] ? i : -1).filter(i => i >= 0);
    if (!eligible.length) return;
    const first = eligible[0], last = eligible[eligible.length - 1];
    entries[first].openingLabel = 'Open ' + stationTaskLabels[entries[first].assignment];
    entries[last].closingLabel = 'Close ' + stationTaskLabels[entries[last].assignment];
}

function getEmployeeCardData() {
    const rows = Array.from(document.querySelectorAll('#tableContainer tbody tr'));
    return employees.map((employee, employeeIndex) => {
        const entries = [];
        let current = null;
        rows.forEach((row, rowIndex) => {
            const block = timeBlocks[rowIndex];
            const cell = row.cells[employeeIndex + 1];
            const select = cell && cell.querySelector('.assignment');
            if (!select || select.disabled) {
                if (current) { entries.push(current); current = null; }
                return;
            }
            const assignment = select.value;
            const details = getCellDetails(cell);
            const presentationText = Array.from(cell.querySelectorAll('.presentation-tag'))
                .map(tag => tag.textContent.replace(/^🎤\s*/, '').trim()).join(', ');
            const signature = JSON.stringify([assignment, details, presentationText]);
            if (current && current.signature === signature && current.end === block.start) {
                current.end = block.end;
            } else {
                if (current) entries.push(current);
                current = {start:block.start, end:block.end, assignment, details, presentationText, signature};
            }
        });
        if (current) entries.push(current);
        addOpeningClosingLabels(entries);
        return {name:employee.name, start:employee.start, end:employee.end, entries};
    });
}

function shortTime(minutes) {
    const hour = Math.floor(minutes / 60) % 12 || 12;
    const minute = minutes % 60;
    return hour + (minute ? ':' + String(minute).padStart(2, '0') : '') +
        (minutes < 720 ? 'a' : 'p');
}

function renderReadableSchedule() {
    const target = document.getElementById('readableSchedule');
    if (!target) return;
    const cards = getEmployeeCardData();
    target.innerHTML = cards.map(card => `<article class="employee-card">
      <div class="employee-card-header">
        <div class="employee-card-name">${escapeHTML(card.name)}</div>
        <div class="employee-card-shift">${formatTime(card.start)} – ${formatTime(card.end)}</div>
      </div>
      <div class="employee-card-entries">${card.entries.length ? card.entries.map(entry => {
          const color = colors[entry.assignment] || '#eef2f5';
          const detail = [entry.openingLabel, entry.closingLabel, entry.details, entry.presentationText ? '🎤 ' + entry.presentationText : ''].filter(Boolean).join(' · ');
          return `<div class="employee-card-row">
            <span class="employee-card-time">${shortTime(entry.start)}–${shortTime(entry.end)}</span>
            <div class="employee-card-task" style="background:${color};color:${assignmentTextColor(entry.assignment)}">
              <span class="employee-card-task-name">${escapeHTML(entry.assignment)}</span>
              ${detail ? `<span class="employee-card-detail">${escapeHTML(detail)}</span>` : ''}
            </div>
          </div>`;
      }).join('') : '<div class="readable-empty">No available time blocks</div>'}</div>
    </article>`).join('');
}

function exportReadableSchedule() {
    const cards = getEmployeeCardData();
    if (!cards.length) { alert('There is no schedule to export yet.'); return; }
    // Export every employee as a compact card on ONE PNG, even when the browser
    // displays them in a single mobile column.
    const width = 1440, margin = 28, gap = 16, columns = cards.length === 1 ? 1 : 3;
    const cardWidth = (width - margin * 2 - gap * (columns - 1)) / columns;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    function wrapped(text, maxWidth, font) {
        ctx.font = font;
        const lines = [];
        String(text).split(/\n/).forEach(part => {
            let line = '';
            for (const word of part.split(/\s+/).filter(Boolean)) {
                const candidate = line ? line + ' ' + word : word;
                if (ctx.measureText(candidate).width <= maxWidth) { line = candidate; continue; }
                if (line) { lines.push(line); line = ''; }
                let fragment = '';
                for (const char of word) {
                    if (fragment && ctx.measureText(fragment + char).width > maxWidth) {
                        lines.push(fragment); fragment = '';
                    }
                    fragment += char;
                }
                line = fragment;
            }
            if (line) lines.push(line);
        });
        return lines.length ? lines : [''];
    }
    const timeColumn = 120;
    const fontName = 'bold 17px Arial';
    const fontDetail = '14px Arial';
    const prepared = cards.map(card => {
        const rows = card.entries.map(entry => {
            const detail = [entry.openingLabel, entry.closingLabel, entry.details, entry.presentationText ? 'Presentation: ' + entry.presentationText : ''].filter(Boolean).join(' · ');
            const labelLines = wrapped(entry.assignment, cardWidth - timeColumn - 38, fontName);
            const detailLines = detail ? wrapped(detail, cardWidth - timeColumn - 38, fontDetail) : [];
            return {...entry, labelLines, detailLines,
                rowHeight:Math.max(48, 10 + labelLines.length * 21 + detailLines.length * 18)};
        });
        const nameLines = wrapped(card.name, cardWidth - 34, 'bold 21px Arial');
        const headerHeight = 55 + nameLines.length * 25;
        return {...card, rows, nameLines, headerHeight,
            height:headerHeight + rows.reduce((total, row) => total + row.rowHeight + 3, 0) + 12};
    });
    const heights = [];
    for (let i = 0; i < prepared.length; i += columns) {
        heights.push(Math.max(...prepared.slice(i, i + columns).map(c => c.height)));
    }
    const height = 105 + heights.reduce((total, h) => total + h + gap, 0) + 20;
    const scale = 2;
    canvas.width = width * scale; canvas.height = height * scale;
    ctx.scale(scale, scale);
    ctx.fillStyle = '#eef3f6'; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#17324d'; ctx.font = 'bold 30px Arial';
    ctx.fillText('Aquarium Schedule', margin, 48);
    ctx.fillStyle = '#667789'; ctx.font = '15px Arial';
    ctx.fillText('Employee schedules · condensed time blocks', margin, 75);
    let top = 105;
    prepared.forEach((card, index) => {
        const col = index % columns;
        const rowIndex = Math.floor(index / columns);
        if (col === 0 && rowIndex > 0) top += heights[rowIndex - 1] + gap;
        const x = margin + col * (cardWidth + gap);
        const y = top;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, cardWidth, card.height);
        ctx.strokeStyle = '#dce5eb'; ctx.strokeRect(x, y, cardWidth, card.height);
        ctx.fillStyle = '#e8f0f4'; ctx.fillRect(x, y, cardWidth, card.headerHeight);
        ctx.fillStyle = '#17324d'; ctx.font = 'bold 21px Arial';
        card.nameLines.forEach((line, j) => ctx.fillText(line, x + 15, y + 28 + j * 25));
        ctx.fillStyle = '#526779'; ctx.font = '14px Arial';
        ctx.fillText(formatTime(card.start) + ' – ' + formatTime(card.end),
            x + 15, y + card.headerHeight - 15);
        let yy = y + card.headerHeight + 6;
        card.rows.forEach(entry => {
            ctx.fillStyle = '#17324d'; ctx.font = 'bold 15px Arial';
            ctx.fillText(shortTime(entry.start), x + 12, yy + 20);
            ctx.fillStyle = '#526779'; ctx.font = 'bold 14px Arial';
            ctx.fillText('to ' + shortTime(entry.end), x + 12, yy + 39);
            ctx.fillStyle = colors[entry.assignment] || '#eef2f5';
            ctx.fillRect(x + timeColumn, yy, cardWidth - timeColumn - 12, entry.rowHeight);
            ctx.fillStyle = assignmentTextColor(entry.assignment); ctx.font = fontName;
            entry.labelLines.forEach((line, j) => ctx.fillText(line, x + timeColumn + 9, yy + 22 + j * 21));
            ctx.fillStyle = entry.assignment === "Ocean's Back" ? '#E4F1FF' : '#455668'; ctx.font = fontDetail;
            entry.detailLines.forEach((line, j) => ctx.fillText(line, x + timeColumn + 9,
                yy + 22 + entry.labelLines.length * 21 + j * 18));
            yy += entry.rowHeight + 3;
        });
    });
    canvas.toBlob(blob => {
        if (!blob) { alert('Could not create the image.'); return; }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url; link.download = 'Aquarium-Employee-Schedules.png';
        document.body.appendChild(link); link.click(); link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, 'image/png');
}




// Rule-based scheduling preview. Manual selections and presentations are locked.
let autoPreview = null;
function invalidateAutoPreview() {
    autoPreview = null;
    const apply = document.getElementById('applyAutoButton');
    if (apply) apply.disabled = true;
}
function autoSlotIndex(minutes) { return Math.floor((minutes - 480) / 15); }
function readAutoState() {
    const rows = Array.from(document.querySelectorAll('#tableContainer tbody tr'));
    const matrix = employees.map((employee, e) => timeBlocks.map((block, t) => {
        const select = rows[t].cells[e + 1].querySelector('.assignment');
        return select.disabled ? 'OFF' : (select.dataset.autoGenerated === 'yes' ? 'Unassigned' : select.value);
    }));
    const locks = employees.map(() => timeBlocks.map(() => false));
    matrix.forEach((slots,e) => slots.forEach((value,t) => {
        locks[e][t] = value !== 'Unassigned' && value !== 'OFF';
    }));
    const presentation = employees.map(() => timeBlocks.map(() => false));
    document.querySelectorAll('.presentation').forEach(p => {
        const who = p.querySelector('.presentation-employee').value;
        const name = p.querySelector('.presentation-name').value.trim();
        const start = parseTime(p.querySelector('.presentation-start').value);
        const end = parseTime(p.querySelector('.presentation-end').value);
        const e = employees.findIndex(x => x.name === who);
        if (!name || e < 0 || start === null || end === null || end <= start) return;
        timeBlocks.forEach((b,t) => {
            if (b.start < end && b.end > start) {
                presentation[e][t] = true;
                locks[e][t] = true;
            }
        });
    });
    return {matrix, locks, presentation};
}
function generateAutoCandidate(seed) {
    invalidateAutoPreview();
    let randomState=(seed+1)*2654435761 >>> 0;
    const rand=()=>{ randomState=(Math.imul(1664525,randomState)+1013904223)>>>0; return randomState/4294967296; };
    const start = parseTime(document.getElementById('coverageStart').value);
    const end = parseTime(document.getElementById('coverageEnd').value);
    const scheduleEnd = timeBlocks[timeBlocks.length-1]?.end || 1080;
    if (start === null || end === null || start < 480 || end > scheduleEnd || start >= end || start % 15 || end % 15) {
        alert('Choose valid 15-minute coverage boundaries within the selected schedule hours.'); return;
    }
    const state = readAutoState();
    const {matrix,locks,presentation} = state;
    // Study Time is the default before 9:45 AM. Manual choices always win.
    employees.forEach((employee,e) => timeBlocks.forEach((block,t) => {
        if(block.start < 585 && matrix[e][t] === "Unassigned" && !locks[e][t] && employeeWorks(employee,block)) {
            matrix[e][t] = "Study Time";
            locks[e][t] = false;
        }
    }));
    const N = employees.length, T = timeBlocks.length;
    const stationSet = new Set(requiredStations);
    const warnings = [];
    const isBump = v => stationSet.has(v);
    const available = (e,t) => t >= 0 && t < T && matrix[e][t] !== 'OFF';
    const free = (e,t) => available(e,t) && !locks[e][t] && matrix[e][t] === 'Unassigned' && !presentation[e][t];
    const isDemand = t => timeBlocks[t].start >= start && timeBlocks[t].end <= end;
    // Staffing is counted at each interval, not across the whole day.
    const activeStaffAt = t => employees.reduce((n, employee) => n + (employeeWorks(employee, timeBlocks[t]) ? 1 : 0), 0);
    const transitionAnchor = value => isBump(value) || value === 'Lunch';
    const windowsAllowed = (e,t) => {
        const before = t > 0 && transitionAnchor(matrix[e][t-1]);
        const after = t+1 < T && transitionAnchor(matrix[e][t+1]);
        return activeStaffAt(t) > 20 ? (before || after) : (before && after);
    };
    const coverageAt = (station,t) => matrix.some((slots,e) => available(e,t) && slots[t] === station);
    const beforeAfterAllowed = (e,t,len) => {
        const before = t > 0 && (isBump(matrix[e][t-1]) || presentation[e][t-1]);
        const after = t+len < T && (isBump(matrix[e][t+len]) || presentation[e][t+len]);
        return !(before && after);
    };
    // Reserve break/lunch windows before assigning stations. Favor evenly spaced times.
    const breakCount = Array(N).fill(0), lunchCount = Array(N).fill(0);
    for (let e=0;e<N;e++) {
        // Count already manually scheduled break/lunch events; never add extras.
        for(let t=0;t<T;t++) {
            if(matrix[e][t]==='Break' && (t===0 || matrix[e][t-1]!=='Break')) breakCount[e]++;
            if(matrix[e][t]==='Lunch' && (t===0 || matrix[e][t-1]!=='Lunch')) lunchCount[e]++;
        }
    }
    for (let e=0;e<N;e++) {
        const workable = timeBlocks.map((_,t) => t).filter(t => available(e,t));
        if (!workable.length) continue;
        const shiftStart = Math.max(480, employees[e].start);
        const shiftEnd = Math.min(timeBlocks[timeBlocks.length-1].end, employees[e].end);
        const span = shiftEnd - shiftStart;
        // Outreach shifts shorter than six hours have already received lunch and
        // their first break offsite: schedule only one additional break.
        const events = span < 360
            ? [{type:'Break', len:1, ideal:shiftStart+span*.50}]
            : [
                {type:'Break', len:1, ideal:shiftStart+span*.25},
                {type:'Lunch', len:2, ideal:shiftStart+span*.50},
                {type:'Break', len:1, ideal:shiftStart+span*.75}
            ];
        const breakTarget = span < 360 ? 1 : 2;
        const lunchTarget = span < 360 ? 0 : 1;
        for (const event of events) {
            if(event.type==='Lunch' && lunchCount[e]>=lunchTarget) continue;
            if(event.type==='Break' && breakCount[e]>=breakTarget) continue;
            const options=[];
            for (let t=0;t<=T-event.len;t++) {
                const b=timeBlocks[t];
                if (event.type==='Lunch' && (b.start < 660 || b.start > 840)) continue;
                // Break timing is preferred, not mandatory. Penalize exceptions
                // rather than making it impossible to schedule required breaks.
                const breakEnd=timeBlocks[t+event.len-1].end;
                const breakTimingPenalty=event.type==='Break' ?
                    (b.start < 630 ? 250 + (630-b.start)*2 : 0) +
                    (breakEnd > 990 ? 250 + (breakEnd-990)*2 : 0) +
                    (b.start < shiftStart+30 ? 250 + (shiftStart+30-b.start)*2 : 0) +
                    (breakEnd > shiftEnd-30 ? 250 + (breakEnd-(shiftEnd-30))*2 : 0) : 0;
                if (!Array.from({length:event.len},(_,i)=>t+i).every(j=>free(e,j))) continue;
                if (!beforeAfterAllowed(e,t,event.len)) continue;
                // Avoid adjacent breaks/lunch and keep them spread apart.
                const neighbor = [t-1,t+event.len].filter(j=>j>=0&&j<T).some(j=>matrix[e][j]==='Break'||matrix[e][j]==='Lunch');
                if (neighbor) continue;
                const existingLunches=matrix.reduce((n,slots)=>n+(slots[t]==='Lunch'?1:0),0);
                const lunchPenalty=event.type==='Lunch' ? existingLunches*65 : 0;
                options.push({t,score:Math.abs(b.start-event.ideal)*0.45 + lunchPenalty + breakTimingPenalty + rand()*65});
            }
            options.sort((a,b)=>a.score-b.score);
            if (!options.length) { warnings.push(`${employees[e].name}: could not place ${event.type.toLowerCase()} without conflicting with protected assignments or other required rules.`); continue; }
            const chosen=options[0].t;
            for(let j=chosen;j<chosen+event.len;j++) matrix[e][j]=event.type;
            if(event.type==='Lunch') lunchCount[e]++; else breakCount[e]++;
        }
    }
    const bumpCounts = Array(N).fill(0);
    const consecutive = (e,t) => {
        let n=0;
        for(let j=t-1;j>=0&&isBump(matrix[e][j]);j--) n++;
        return n;
    };
    // Allocate coverage in configurable rotations; shorter runs only when necessary.
    for (let t=0;t<T;t++) {
        if (!isDemand(t)) continue;
        for (const station of requiredStations) {
            if (coverageAt(station,t)) continue;
            const candidates=[];
            for (let e=0;e<N;e++) {
                if (!free(e,t) || consecutive(e,t)>0) continue;
                const previous = t>0 ? matrix[e][t-1] : 'OFF';
                if (isBump(previous)) continue;
                for(const length of Array.from({length:(schedulingRules.bumpMax-schedulingRules.bumpMin)/15+1},(_,i)=>schedulingRules.bumpMax/15-i)) {
                    if (t+length>T || !Array.from({length},(_,i)=>t+i).every(j=>isDemand(j)&&free(e,j))) continue;
                    const after=t+length<T ? matrix[e][t+length] : 'OFF';
                    if(isBump(after)) continue;
                    // Avoid putting a bump on both sides of a break/lunch.
                    if (previous==='Break'||previous==='Lunch') {
                        let j=t-2;
                        if(j>=0 && (isBump(matrix[e][j])||presentation[e][j])) continue;
                    }
                    if (after==='Break'||after==='Lunch') {
                        const j=t+length+1;
                        if(j<T && (isBump(matrix[e][j])||presentation[e][j])) continue;
                    }
                    // Fairness by count; slightly prefer longer rotations.
                    candidates.push({e,length,score:bumpCounts[e]*35 + (schedulingRules.bumpMax/15-length)*3 + rand()*24});
                    break;
                }
            }
            candidates.sort((a,b)=>a.score-b.score);
            if(!candidates.length) continue;
            const {e,length}=candidates[0];
            for(let j=t;j<t+length;j++) matrix[e][j]=station;
            bumpCounts[e]++;
        }
    }
    // Fill every available shift slot after protected work, breaks and bump coverage.
    // Windows is only a qualifying transition, never general fallback.
    const activityRules = Object.fromEntries(Object.entries(schedulingRules.flex)
        .filter(([name, rule]) => assignments.includes(name) && rule.auto)
        .map(([name, rule]) => [name, {min:rule.min/15,max:rule.max/15,capacity:rule.capacity ?? Infinity,priority:rule.priority}]));
    // Auto-disabled activities remain available for manual scheduling.
    const activityCounts = Object.fromEntries(Object.keys(activityRules).map(a=>[a,Array(N).fill(0)]));
    const activityOccupancy = (activity,t) => matrix.reduce((n,slots,e)=>n+(available(e,t)&&slots[t]===activity?1:0),0);
    const canPlaceActivity = (e,t,activity,length) => {
        const rule=activityRules[activity];
        if(!rule || length<rule.min || length>rule.max || t+length>T) return false;
        // Windows is a single 15-minute transition, never a generic filler.
        if(activity==='Windows' && (length!==1 || !windowsAllowed(e,t))) return false;
        for(let j=t;j<t+length;j++) {
            if(!free(e,j) || activityOccupancy(activity,j)>=rule.capacity) return false;
        }
        // Do not extend an existing manually assigned run beyond its duration cap.
        if(t>0 && matrix[e][t-1]===activity) return false;
        if(t+length<T && matrix[e][t+length]===activity) return false;
        return true;
    };
    // Longer useful activities first, then short Windows transitions to fill single gaps.
    // Iterate over employee gaps in rounds so the same employee is not favored for scarce activities.
    const order = Array.from({length:N},(_,i)=>i).sort((a,b)=>bumpCounts[a]-bumpCounts[b]);
    for(const e of order) {
        for(let t=0;t<T;) {
            if(!free(e,t)) {t++;continue;}
            let gapEnd=t;
            while(gapEnd<T && free(e,gapEnd)) gapEnd++;
            const gapLength=gapEnd-t;
            const candidates=[];
            for(const activity of Object.keys(activityRules)) {
                const rule=activityRules[activity];
                for(let length=Math.min(rule.max,gapLength);length>=rule.min;length--) {
                    if(!canPlaceActivity(e,t,activity,length)) continue;
                    // Prefer diverse activities and long, valid assignments; Windows remains a fallback.
                    const score=(activity==='Windows'?350:0)+activityCounts[activity][e]*18-length*6+
                        rule.priority + rand()*18;
                    candidates.push({activity,length,score});
                }
            }
            candidates.sort((a,b)=>a.score-b.score || b.length-a.length);
            if(candidates.length) {
                const chosen=candidates[0];
                for(let j=t;j<t+chosen.length;j++) matrix[e][j]=chosen.activity;
                activityCounts[chosen.activity][e]++;
                t+=chosen.length;
            } else {
                // No rule-compliant option: retain Unassigned and flag it.
                warnings.push(`${employees[e].name}: no valid activity for ${formatBlock(timeBlocks[t])}.`);
                t++;
            }
        }
    }
    // Inspect actual output; do not claim full coverage when impossible.
    const uncovered=[];
    for(let t=0;t<T;t++) if(isDemand(t)) for(const station of requiredStations) {
        if(!coverageAt(station,t)) uncovered.push(`${formatBlock(timeBlocks[t])}: ${station}`);
    }
    // Explicitly verify all constraints for existing manual assignments and generated work.
    const violations=[];
    for(let e=0;e<N;e++) {
        let run=0;
        for(let t=0;t<T;t++) {
            const value=matrix[e][t];
            if(isBump(value)) {
                run++;
                if(run>schedulingRules.bumpMax/15 && !locks[e][t]) violations.push(`${employees[e].name}: bump station exceeds ${schedulingRules.bumpMax} minutes at ${formatBlock(timeBlocks[t])}`);
                if(t>0 && isBump(matrix[e][t-1]) && matrix[e][t-1]!==value && !locks[e][t]) violations.push(`${employees[e].name}: consecutive different bump stations at ${formatBlock(timeBlocks[t])}`);
            } else run=0;
            if(value==='Windows' && !locks[e][t] && !windowsAllowed(e,t)) {
                violations.push(`${employees[e].name}: Windows is not a valid transition at ${formatBlock(timeBlocks[t])}`);
            }
            if(value==='Break') {
                const block=timeBlocks[t];
                const employeeShiftStart=Math.max(480,employees[e].start);
                const employeeShiftEnd=Math.min(timeBlocks[T-1].end,employees[e].end);
                if(block.start<630 || block.end>990 ||
                   block.start<employeeShiftStart+30 || block.end>employeeShiftEnd-30) {
                    warnings.push(`${employees[e].name}: break outside preferred 10:30 AM–4:30 PM window or within first/last 30 minutes of shift at ${formatBlock(block)}`);
                }
            }
            if(value==='Break'||value==='Lunch') {
                const prev=t>0 && (isBump(matrix[e][t-1])||presentation[e][t-1]);
                let next=t+1;
                while(next<T && matrix[e][next]===value) next++;
                const aft=next<T && (isBump(matrix[e][next])||presentation[e][next]);
                if(prev&&aft) violations.push(`${employees[e].name}: bump/presentation on both sides of ${value.toLowerCase()} at ${formatBlock(timeBlocks[t])}`);
            }
        }
    }
    // Validate activity occupancy and completed runs, including protected manual work.
    for(const [activity,rule] of Object.entries(activityRules)) {
        for(let t=0;t<T;t++) {
            const count=activityOccupancy(activity,t);
            if(count>rule.capacity) violations.push(`${activity}: ${count} employees exceed capacity ${rule.capacity} at ${formatBlock(timeBlocks[t])}`);
        }
        for(let e=0;e<N;e++) for(let t=0;t<T;) {
            if(matrix[e][t]!==activity) {t++;continue;}
            let end=t+1;
            while(end<T && matrix[e][end]===activity) end++;
            const duration=end-t;
            if(duration<rule.min || duration>rule.max)
                violations.push(`${employees[e].name}: ${activity} lasts ${duration*15} minutes at ${formatBlock(timeBlocks[t])}; allowed ${rule.min*15}–${rule.max*15}.`);
            t=end;
        }
    }
    const unassigned = matrix.reduce((n,slots)=>n+slots.filter(v=>v==='Unassigned').length,0);
    const requiredBreaks = employees.reduce((n,employee)=>n+(employee.end-employee.start<360?1:2),0);
    const requiredLunches = employees.filter(employee=>employee.end-employee.start>=360).length;
    const windowsBlocks = matrix.reduce((n,slots)=>n+slots.filter(v=>v==='Windows').length,0);
    const summary = `${employees.length} employees · ${formatTime(start)}–${formatTime(end)} coverage\n`+
      `Breaks scheduled: ${breakCount.reduce((a,b)=>a+b,0)} of ${requiredBreaks}; lunches scheduled: ${lunchCount.reduce((a,b)=>a+b,0)} of ${requiredLunches}\n`+
      `Uncovered station blocks: ${uncovered.length} of ${requiredStations.length * (end-start)/15}\n`+
      `Generated bump rotations: ${bumpCounts.reduce((a,b)=>a+b,0)}\n`+
      `Unassigned available blocks: ${unassigned} · Windows blocks: ${windowsBlocks}\n`+
      `Detected rule conflicts: ${violations.length}`;
    autoPreview={matrix,locks,presentation,summary,uncovered,warnings,violations,breakCount,lunchCount,bumpCounts,activityCounts,unassigned,windowsBlocks};
    return autoPreview;
}
function previewAutoSchedule() {
    let best=null, bestRank=null;
    const attempts=24;
    for(let seed=0;seed<attempts;seed++) {
        const candidate=generateAutoCandidate(seed);
        if(!candidate) return;
        const missingBreaks=candidate.breakCount.reduce((n,v,e)=>n+Math.max(0,(employees[e].end-employees[e].start<360?1:2)-v),0);
        const missingLunches=candidate.lunchCount.reduce((n,v,e)=>n+Math.max(0,(employees[e].end-employees[e].start<360?0:1)-v),0);
        const counts=candidate.bumpCounts;
        const fairness=counts.reduce((n,v)=>n+v*v,0);
        const learning=(candidate.activityCounts['Learning Station']||[]).reduce((n,v)=>n+v,0);
        const windows=(candidate.activityCounts['Windows']||[]).reduce((n,v)=>n+v,0);
        const repeats=Object.values(candidate.activityCounts).reduce((n,arr)=>n+arr.reduce((m,v)=>m+v*v,0),0);
        const breakPreferenceExceptions=candidate.warnings.filter(w=>w.includes("outside preferred")).length;
        const rank=[candidate.violations.length,candidate.uncovered.length,missingBreaks+missingLunches,candidate.unassigned,windows,breakPreferenceExceptions,fairness,learning*3+repeats];
        if(!bestRank || rank.some((v,i)=>v!==bestRank[i] && rank.slice(0,i).every((x,j)=>x===bestRank[j]) && v<bestRank[i])) {
            best=candidate; bestRank=rank;
        }
    }
    autoPreview=best;
    const report=document.getElementById('autoReport');
    report.textContent='BEST OF '+attempts+' CANDIDATES — PREVIEW ONLY\n\n'+best.summary+'\n\n'+
        'Bump rotations per employee: '+employees.map((e,i)=>e.name+' '+best.bumpCounts[i]).join(' · ')+'\n\n'+
        (best.uncovered.length?'Uncovered stations (first 20):\n'+best.uncovered.slice(0,20).join('\n')+'\n\n':'')+
        (best.warnings.length?'Warnings (first 20):\n'+best.warnings.slice(0,20).join('\n')+'\n\n':'')+
        (best.violations.length?'Rule conflicts (first 20):\n'+best.violations.slice(0,20).join('\n')+'\n\n':'')+
        'Station coverage takes priority over fairness and variety. Flex priorities and duration limits can be adjusted in Settings.';
    document.getElementById('applyAutoButton').disabled=false;
}
function applyAutoSchedule() {
    if(!autoPreview) return;
    const {matrix,locks,summary}=autoPreview;
    const rows=Array.from(document.querySelectorAll('#tableContainer tbody tr'));
    employees.forEach((_,e)=>timeBlocks.forEach((_,t)=>{
        const select=rows[t].cells[e+1].querySelector('.assignment');
        if(select.disabled || locks[e][t]) return;
        select.value=matrix[e][t];
        if(matrix[e][t]==='Unassigned') delete select.dataset.autoGenerated;
        else select.dataset.autoGenerated='yes';
        colorDropdown(select);
        updateAssignmentDetails(select);
    }));
    autoPreview=null;
    document.getElementById('applyAutoButton').disabled=true;
    document.getElementById('autoReport').textContent='APPLIED — generated assignments are editable.\n\n'+summary+'\n\nPreview again to regenerate while keeping manual assignments.';
    renderReadableSchedule();
}



// Keep employee names synchronized with the schedule headers.
function connectEmployeeInputs() {
    document.querySelectorAll(".employee-input").forEach(input => {
        input.addEventListener("change", () => {
            const index = Number(input.dataset.index);
            const newName = input.value.trim();

            if (!newName) {
                input.value = employees[index].name;
                return;
            }

            employees[index].name = newName;

            refreshPresentationEmployees();
            refreshPresentationDisplay();
            renderReadableSchedule();
            document.dispatchEvent(new CustomEvent("scheduler:employees-changed"));
        });
    });
}


function initializeScheduleEnd() {
    const picker = document.getElementById('scheduleEnd');
    if (!picker) return;
    for (let minute=600; minute<=1200; minute+=15) {
        const option=document.createElement('option');
        option.value=String(minute);
        option.textContent=formatTime(minute);
        picker.appendChild(option);
    }
    picker.value='1080';
}
function changeScheduleEnd() {
    const picker=document.getElementById('scheduleEnd');
    const newEnd=Number(picker.value);
    const oldEnd=timeBlocks[timeBlocks.length-1].end;
    if(newEnd===oldEnd) return;
    const previous=Array.from(document.querySelectorAll('#tableContainer tbody tr')).map(row =>
        Array.from(row.querySelectorAll('select.assignment')).map(select => ({
            value:select.value,
            auto:select.dataset.autoGenerated,
            fields:Array.from(select.parentElement.querySelectorAll('[data-field]')).map(field=>({key:field.dataset.field,value:field.value}))
        })));
    timeBlocks=makeTimeBlocks(newEnd);
    const coverageEnd=document.getElementById('coverageEnd');
    if(parseTime(coverageEnd.value)>newEnd) coverageEnd.value=String(Math.floor(newEnd/60)).padStart(2,'0')+':'+String(newEnd%60).padStart(2,'0');
    buildSchedule();
    const rows=Array.from(document.querySelectorAll('#tableContainer tbody tr'));
    for(let t=0;t<Math.min(previous.length,rows.length);t++) for(let e=0;e<employees.length;e++) {
        const saved=previous[t]?.[e];
        if(!saved) continue;
        const select=rows[t].cells[e+1].querySelector('select.assignment');
        if(select.disabled) continue;
        select.value=saved.value;
        if(saved.auto==='yes') select.dataset.autoGenerated='yes'; else delete select.dataset.autoGenerated;
        colorDropdown(select);
        updateAssignmentDetails(select);
        for(const field of select.parentElement.querySelectorAll('[data-field]')) {
            const match=saved.fields.find(x=>x.key===field.dataset.field);
            if(match) field.value=match.value;
        }
    }
    refreshPresentationDisplay();
    renderReadableSchedule();
    document.getElementById('autoReport').textContent='Schedule end updated to '+formatTime(newEnd)+'. Existing assignments within the new hours were preserved. Assignments beyond the new end are no longer shown; imported shifts were not changed.';
}

function captureEmployeeAssignments() {
    return Array.from(document.querySelectorAll('#tableContainer tbody tr')).map(row =>
        Array.from(row.querySelectorAll('select.assignment')).map(select => ({
            value: select.dataset.presentationManaged === 'yes'
                ? select.dataset.previousAssignment || 'Unassigned'
                : select.value,
            auto: select.dataset.autoGenerated,
            fields: Array.from(select.parentElement.querySelectorAll('[data-field]'))
                .map(field => ({key: field.dataset.field, value: field.value}))
        }))
    );
}

function restoreEmployeeAssignments(snapshot, oldIndexForNewIndex) {
    const rows = Array.from(document.querySelectorAll('#tableContainer tbody tr'));
    rows.forEach((row, rowIndex) => {
        employees.forEach((_, employeeIndex) => {
            const oldIndex = oldIndexForNewIndex[employeeIndex];
            const saved = snapshot[rowIndex]?.[oldIndex];
            const select = row.cells[employeeIndex + 1]?.querySelector('select.assignment');
            if (!saved || !select || select.disabled) return;

            select.value = saved.value;
            if (saved.auto === 'yes') select.dataset.autoGenerated = 'yes';
            else delete select.dataset.autoGenerated;
            colorDropdown(select);
            updateAssignmentDetails(select);
            select.parentElement.querySelectorAll('[data-field]').forEach(field => {
                const match = saved.fields.find(item => item.key === field.dataset.field);
                if (match) field.value = match.value;
            });
        });
    });
    refreshPresentationDisplay();
    renderReadableSchedule();
}

function getEmployees() {
    return employees.map(employee => ({...employee}));
}

function addEmployee() {
    const snapshot = captureEmployeeAssignments();
    employees.push({
        name: `Employee ${employees.length + 1}`,
        start: 590,
        end: 1080
    });
    buildSchedule();
    restoreEmployeeAssignments(
        snapshot,
        employees.map((_, index) => index < snapshot[0]?.length ? index : null)
    );
}

function removeEmployee(index) {
    if (!Number.isInteger(index) || index < 0 || index >= employees.length || employees.length === 1) {
        return false;
    }

    const snapshot = captureEmployeeAssignments();
    employees.splice(index, 1);
    buildSchedule();
    restoreEmployeeAssignments(
        snapshot,
        employees.map((_, newIndex) => newIndex < index ? newIndex : newIndex + 1)
    );
    return true;
}

function updateEmployee(index, changes) {
    const employee = employees[index];
    if (!employee) return false;

    const name = String(changes.name ?? employee.name).trim();
    const start = changes.start ?? employee.start;
    const end = changes.end ?? employee.end;
    if (!name || !Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
        return false;
    }

    const previousName = employee.name;
    const presentationAssignments = Array.from(
        document.querySelectorAll('.presentation-employee')
    ).map(select => select.value);
    const snapshot = captureEmployeeAssignments();

    employee.name = name;
    employee.start = start;
    employee.end = end;
    buildSchedule();
    restoreEmployeeAssignments(
        snapshot,
        employees.map((_, employeeIndex) => employeeIndex)
    );

    document.querySelectorAll('.presentation-employee').forEach((select, presentationIndex) => {
        const assignedName = presentationAssignments[presentationIndex];
        if (assignedName === previousName) select.value = name;
    });
    refreshPresentationDisplay();
    renderReadableSchedule();
    return true;
}

export function initializeScheduler() {
    initializeScheduleEnd();
    buildSchedule();
    connectEmployeeInputs();
    loadPresentationTemplate();
    checkCoverage();
}

export {
    addEmployee,
    addPresentation,
    applyAutoSchedule,
    buildSchedule,
    changeScheduleEnd,
    checkCoverage,
    clearImport,
    exportReadableSchedule,
    getEmployees,
    importEmployees,
    loadPresentationTemplate,
    previewAutoSchedule,
    removeEmployee,
    updateEmployee,
};
