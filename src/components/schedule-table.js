class ScheduleTable extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<div id="tableContainer" class="table-wrapper"></div>`;
  }
}

customElements.define("schedule-table", ScheduleTable);
