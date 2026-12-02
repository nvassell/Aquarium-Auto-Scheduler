import "./employee-import.js";
import "./employee-settings.js";
import "./presentations-panel.js";
import "./schedule-controls.js";
import "./schedule-table.js";
import "./readable-schedule.js";
import "./coverage-status.js";
import "./app-navigation.js";

class AquariumApp extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <main>
        <h1>🐧 Aquarium Scheduler</h1>
        <app-navigation></app-navigation>
        <div class="app-pages">
          <section class="app-page" data-page="setup" aria-label="Employee setup">
            <employee-import></employee-import>
            <employee-settings></employee-settings>
          </section>
          <section class="app-page" data-page="presentations" aria-label="Presentations">
            <presentations-panel></presentations-panel>
          </section>
          <section class="app-page" data-page="schedule" aria-label="Schedule">
            <schedule-controls></schedule-controls>
            <schedule-table></schedule-table>
            <readable-schedule></readable-schedule>
            <coverage-status></coverage-status>
          </section>
        </div>
      </main>
    `;
  }
}

customElements.define("aquarium-app", AquariumApp);
