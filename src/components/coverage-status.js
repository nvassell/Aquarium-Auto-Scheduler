class CoverageStatus extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <section aria-labelledby="coverage-heading">
        <h3 id="coverage-heading">Coverage Status</h3>
        <div id="coverageStatus">Ready.</div>
      </section>
    `;
  }
}

customElements.define("coverage-status", CoverageStatus);
