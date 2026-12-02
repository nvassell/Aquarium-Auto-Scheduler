import { exportReadableSchedule } from "../scheduler.js";

class ReadableSchedule extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <section class="panel" id="readablePanel">
        <div class="readable-toolbar">
          <div>
            <h2>Readable Schedule</h2>
            <p class="small-text">Consecutive matching assignments are combined into one time range.</p>
          </div>
          <button class="primary" type="button">Export Schedule as PNG</button>
        </div>
        <div id="readableSchedule" aria-live="polite"></div>
      </section>
    `;
    this.querySelector("button").addEventListener("click", exportReadableSchedule);
  }
}

customElements.define("readable-schedule", ReadableSchedule);
