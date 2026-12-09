const pages = [
  { route: "setup", label: "Setup", description: "Employees and shifts" },
  { route: "presentations", label: "Presentations", description: "Programs and presenters" },
  { route: "settings", label: "Settings", description: "Stations and presets" },
  { route: "schedule", label: "Schedule", description: "Coverage and assignments" },
];

class AppNavigation extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <nav class="app-navigation" aria-label="Scheduler pages">
        ${pages
          .map(
            page => `
              <a href="#/${page.route}" data-route="${page.route}">
                <span class="app-navigation-label">${page.label}</span>
                <span class="app-navigation-description">${page.description}</span>
              </a>
            `,
          )
          .join("")}
      </nav>
    `;
  }
}

customElements.define("app-navigation", AppNavigation);
