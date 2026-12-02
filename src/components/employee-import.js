import { clearImport, importEmployees } from "../scheduler.js";

class EmployeeImport extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <section class="panel">
        <h2>Employee Import</h2>
        <p>Copy three columns directly from Excel: Employee Name, Shift Start, Shift End.</p>
        <textarea
          id="excelPaste"
          aria-label="Employee spreadsheet data"
          placeholder="Employee Name    Shift Start    Shift End&#10;John    9:50 AM    6:00 PM&#10;Sarah    10:00 AM    4:00 PM"
        ></textarea>
        <div class="button-row">
          <button class="primary" type="button" data-action="import">Import Employees</button>
          <button type="button" data-action="clear">Clear</button>
        </div>
        <div id="importStatus" class="small-text">No employees imported yet.</div>
      </section>
    `;

    this.querySelector('[data-action="import"]').addEventListener("click", importEmployees);
    this.querySelector('[data-action="clear"]').addEventListener("click", clearImport);
  }
}

customElements.define("employee-import", EmployeeImport);
