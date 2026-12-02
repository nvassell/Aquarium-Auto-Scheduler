import {
  addEmployee,
  getEmployees,
  removeEmployee,
  updateEmployee,
} from "../scheduler.js";

class EmployeeSettings extends HTMLElement {
  connectedCallback() {
    document.addEventListener("scheduler:employees-changed", () => this.render());
    this.render();
  }

  render() {
    const employees = getEmployees();
    this.innerHTML = `
      <section class="panel">
        <h2>Employee Settings</h2>
        <p>Edit shift details directly. Schedule assignments are preserved where the employee is still available.</p>
        <input id="employeeCount" type="hidden" value="${employees.length || 4}">
        <div class="employee-settings-list">
          ${employees
            .map(
              (employee, index) => `
                <div class="employee-setting-row" data-index="${index}">
                  <label>
                    <span>Employee name</span>
                    <input type="text" data-field="name" value="${this.escape(employee.name)}">
                  </label>
                  <label>
                    <span>Shift start</span>
                    <input type="time" data-field="start" value="${this.timeInput(employee.start)}">
                  </label>
                  <label>
                    <span>Shift end</span>
                    <input type="time" data-field="end" value="${this.timeInput(employee.end)}">
                  </label>
                  <button
                    class="danger employee-remove"
                    type="button"
                    aria-label="Remove ${this.escape(employee.name)}"
                    ${employees.length === 1 ? "disabled" : ""}
                  >Remove</button>
                </div>
              `,
            )
            .join("")}
        </div>
        <button class="primary" type="button" data-action="add">Add Employee</button>
      </section>
    `;

    this.querySelector('[data-action="add"]').addEventListener("click", () => addEmployee());
    this.querySelectorAll(".employee-setting-row").forEach(row => {
      const index = Number(row.dataset.index);
      row.querySelectorAll("input").forEach(input => {
        input.addEventListener("change", () => this.save(index, row));
      });
      row.querySelector(".employee-remove").addEventListener("click", () => {
        const employee = getEmployees()[index];
        const confirmed = window.confirm(
          `Are you sure you would like to remove ${employee?.name || "this employee"}?`,
        );
        if (confirmed) removeEmployee(index);
      });
    });
  }

  save(index, row) {
    const updated = updateEmployee(index, {
      name: row.querySelector('[data-field="name"]').value,
      start: this.minutes(row.querySelector('[data-field="start"]').value),
      end: this.minutes(row.querySelector('[data-field="end"]').value),
    });

    if (!updated) {
      window.alert("Enter an employee name and make sure the shift end is after the shift start.");
      this.render();
    }
  }

  minutes(value) {
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
  }

  timeInput(value) {
    return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  }

  escape(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }
}

customElements.define("employee-settings", EmployeeSettings);
