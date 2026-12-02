import { addPresentation, loadPresentationTemplate } from "../scheduler.js";

class PresentationsPanel extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <section class="panel">
        <h2>Presentations</h2>
        <label for="presentationDay">Select Day:</label>
        <select id="presentationDay">
          ${["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Custom"]
            .map(day => `<option value="${day}">${day}</option>`)
            .join("")}
        </select>
        <button type="button" data-action="load">Load Day</button>
        <button type="button" data-action="add">Add Presentation</button>
        <p class="small-text">Assigned presentations occupy schedule slots like other tasks. Times not aligned to 15 minutes reserve every overlapping slot.</p>
        <div id="presentations"></div>
        <div id="presentationConflicts" class="small-text"></div>
      </section>
    `;

    this.querySelector("#presentationDay").addEventListener("change", loadPresentationTemplate);
    this.querySelector('[data-action="load"]').addEventListener("click", loadPresentationTemplate);
    this.querySelector('[data-action="add"]').addEventListener("click", () => addPresentation());
  }
}

customElements.define("presentations-panel", PresentationsPanel);
