const routes = new Set(["setup", "presentations", "schedule", "settings"]);

function currentRoute() {
  const route = window.location.hash.replace(/^#\/?/, "") || "schedule";
  return routes.has(route) ? route : "schedule";
}

export function initializeRouter() {
  const pages = [...document.querySelectorAll("[data-page]")];
  const links = [...document.querySelectorAll(".app-navigation [data-route]")];

  function renderRoute() {
    const route = currentRoute();

    pages.forEach(page => {
      page.hidden = page.dataset.page !== route;
    });
    links.forEach(link => {
      if (link.dataset.route === route) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  window.addEventListener("hashchange", renderRoute);
  renderRoute();
}
