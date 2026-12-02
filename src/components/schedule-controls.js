import {
  applyAutoSchedule,
  buildSchedule,
  changeScheduleEnd,
  checkCoverage,
  previewAutoSchedule,
} from "../scheduler.js";

class ScheduleControls extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <section class="panel">
        <h2>Schedule Controls</h2>
        <div class="auto-controls">
          <label>Coverage starts <input id="coverageStart" type="time" value="09:45" step="900"></label>
          <label>Coverage ends <input id="coverageEnd" type="time" value="18:00" step="900"></label>
          <label>Schedule ends <select id="scheduleEnd"></select></label>
          <span class="small-text">Study Time defaults to 8:00–9:45 AM. Change individual assignments manually if needed.</span>
          <button class="primary" type="button" data-action="preview">Preview Optimized Schedule</button>
          <button id="applyAutoButton" type="button" data-action="apply" disabled>Apply Preview</button>
        </div>
        <div id="autoReport" class="auto-report" aria-live="polite">
          Set coverage hours, then preview the optimized auto schedule. Existing manual assignments will be protected.
        </div>
        <button type="button" data-action="coverage">Check Coverage</button>
        <button type="button" data-action="reset">Reset Schedule</button>
      </section>
    `;

    this.querySelector("#scheduleEnd").addEventListener("change", changeScheduleEnd);
    this.querySelector('[data-action="preview"]').addEventListener("click", previewAutoSchedule);
    this.querySelector('[data-action="apply"]').addEventListener("click", applyAutoSchedule);
    this.querySelector('[data-action="coverage"]').addEventListener("click", checkCoverage);
    this.querySelector('[data-action="reset"]').addEventListener("click", buildSchedule);
  }
}

customElements.define("schedule-controls", ScheduleControls);
