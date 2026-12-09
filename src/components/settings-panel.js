import { getSchedulerSettings, saveSchedulerSettings, resetSchedulerSettings, saveCurrentPresentationPreset } from "../scheduler.js";

const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Custom"];

class SettingsPanel extends HTMLElement {
  constructor() {
    super();
    this.handleSettingsChange = () => this.render();
  }
  connectedCallback() {
    this.render();
    document.addEventListener("scheduler-settings-changed", this.handleSettingsChange);
  }
  disconnectedCallback() {
    document.removeEventListener("scheduler-settings-changed", this.handleSettingsChange);
  }
  render() {
    const settings = getSchedulerSettings();
    this.innerHTML = `<section class="panel settings-panel">
      <h2>⚙️ Scheduler Settings</h2>
      <p class="small-text">Manage stations and presentation presets without editing code. Settings save to this browser only; sharing across devices comes in a later update.</p>
      <div class="settings-section"><h3>Bump stations</h3><p class="small-text">Required coverage stations. Opening/closing labels follow the first and last assigned bump stations.</p>
      <div id="bump-settings">${settings.bumpStations.map(name => `<div class="settings-row" data-kind="bump"><input aria-label="Bump station name" class="station-name" value="${escape(name)}"><input aria-label="Opening and closing task" class="station-label" placeholder="Open/close task" value="${escape(settings.labels[name] || '')}"><button type="button" class="remove-row">Remove</button></div>`).join('')}</div><button type="button" id="add-bump">+ Add bump station</button></div>
      <div class="settings-section"><h3>Flex stations</h3><p class="small-text">Add or remove manual assignment options. The auto-scheduler currently supports FEA, Penguin, Learning Station, and Windows only; other flex stations remain manual-only.</p>
      <div id="flex-settings">${settings.flexStations.map(name => `<div class="settings-row" data-kind="flex"><input aria-label="Flex station name" class="station-name" value="${escape(name)}"><button type="button" class="remove-row">Remove</button></div>`).join('')}</div><button type="button" id="add-flex">+ Add flex station</button></div>
      <div class="settings-actions"><button type="button" id="save-stations">Save station changes</button><button type="button" id="reset-settings">Restore default settings</button><span id="settings-message" role="status"></span></div>
      <div class="settings-section"><h3>Auto-scheduler rules</h3>
      <p class="small-text">Durations must be in 15-minute increments. Priority: lower numbers are favored; higher numbers are less preferred. Coverage remains the highest priority.</p>
      <div class="settings-row"><label>Minimum bump rotation (minutes) <input id="bump-min" type="number" min="15" max="240" step="15" value="${settings.rules.bumpMin}"></label>
      <label>Maximum bump rotation (minutes) <input id="bump-max" type="number" min="15" max="240" step="15" value="${settings.rules.bumpMax}"></label></div>
      <h4>Flex activity rules</h4><p class="small-text">Capacity blank = unlimited. Disable Auto to keep an activity available only for manual assignment.</p>
      <div class="rules-scroll"><table class="rules-table"><thead><tr><th>Activity</th><th>Min (min)</th><th>Max (min)</th><th>Max people</th><th>Auto</th><th>Priority (0–100)</th></tr></thead><tbody>
      ${settings.flexStations.map(name => {const r=settings.rules.flex[name] || {min:15,max:60,capacity:null,auto:false,priority:10};return `<tr data-activity="${escape(name)}"><th>${escape(name)}</th><td><input class="rule-min" type="number" min="15" max="240" step="15" value="${r.min}"></td><td><input class="rule-max" type="number" min="15" max="240" step="15" value="${r.max}"></td><td><input class="rule-capacity" type="number" min="1" max="36" placeholder="No limit" value="${r.capacity ?? ''}"></td><td><input class="rule-auto" type="checkbox" ${r.auto?'checked':''}></td><td><input class="rule-priority" type="number" min="0" max="100" step="1" value="${r.priority}"></td></tr>`}).join('')}
      </tbody></table></div><button type="button" id="save-rules">Save scheduling rules</button><span id="rules-message" role="status"></span></div>
      <div class="settings-section"><h3>Presentation presets</h3><p class="small-text">On the Presentations tab, edit the selected day's presentation list, then return here and save it as that day's preset. Presenter assignments are not saved in presets.</p>
      <label for="preset-day">Preset day</label> <select id="preset-day">${days.map(day => `<option>${day}</option>`).join('')}</select>
      <button type="button" id="save-preset">Save current presentation list as preset</button>
      <p class="small-text" id="preset-message" role="status"></p></div>
    </section>`;
    this.querySelectorAll('.remove-row').forEach(button => button.addEventListener('click', () => button.closest('.settings-row').remove()));
    for (const kind of ['bump','flex']) this.querySelector(`#add-${kind}`).addEventListener('click', () => {
      const row = document.createElement('div'); row.className = 'settings-row'; row.dataset.kind = kind;
      row.innerHTML = `<input class="station-name" aria-label="${kind} station name" placeholder="Station name">${kind === 'bump' ? '<input class="station-label" aria-label="Opening and closing task" placeholder="Open/close task">' : ''}<button type="button" class="remove-row">Remove</button>`;
      row.querySelector('button').addEventListener('click', () => row.remove());
      this.querySelector(`#${kind}-settings`).append(row);
    });
    this.querySelector('#save-stations').addEventListener('click', () => {
      const read = kind => [...this.querySelectorAll(`[data-kind="${kind}"]`)].map(row => ({name: row.querySelector('.station-name').value.trim(), label: row.querySelector('.station-label')?.value.trim() || ''}));
      const bump = read('bump'), flex = read('flex');
      const all = [...bump,...flex].map(x => x.name);
      const status = this.querySelector('#settings-message');
      if (all.some(x => !x) || new Set(all.map(x => x.toLowerCase())).size !== all.length || !bump.length) {
        status.textContent = 'Enter unique station names and keep at least one bump station.'; return;
      }
      const reserved = ['Unassigned','Lunch','Break','Presentation','Study Time'];
      if (all.some(x => reserved.some(y => y.toLowerCase() === x.toLowerCase()))) {status.textContent = 'These names are reserved for system assignments.';return;}
      const settings = getSchedulerSettings();
      settings.bumpStations = bump.map(x => x.name);
      settings.flexStations = flex.map(x => x.name);
      settings.labels = Object.fromEntries(bump.map(x => [x.name,x.label]));
      saveSchedulerSettings(settings);
      this.querySelector('#settings-message').textContent = 'Station settings saved in this browser.';
    });
    this.querySelector('#save-rules').addEventListener('click', () => {
      const status = this.querySelector('#rules-message');
      const number = (el, allowEmpty=false) => {
        if(allowEmpty && el.value.trim()==='') return null;
        return el.value.trim()==='' ? NaN : Number(el.value);
      };
      const min = number(this.querySelector('#bump-min')), max = number(this.querySelector('#bump-max'));
      const validDuration = n => Number.isInteger(n) && n>=15 && n<=240 && n%15===0;
      if(!validDuration(min)||!validDuration(max)||max<min){status.textContent='Bump durations must be 15–240 minutes, in 15-minute steps, with max ≥ min.';return;}
      const rules = {bumpMin:min,bumpMax:max,coveragePriority:true,flex:{}};
      for(const tr of this.querySelectorAll('[data-activity]')) {
        const name=tr.dataset.activity, low=number(tr.querySelector('.rule-min')), high=number(tr.querySelector('.rule-max'));
        const capacity=number(tr.querySelector('.rule-capacity'),true), priority=number(tr.querySelector('.rule-priority'));
        if(!validDuration(low)||!validDuration(high)||high<low||
          (capacity!==null && (!Number.isInteger(capacity)||capacity<1||capacity>36)) ||
          !Number.isInteger(priority)||priority<0||priority>100) {
          status.textContent=`Invalid rules for ${name}. Check duration, capacity (1–36 or blank), and priority (0–100).`;return;
        }
        rules.flex[name]={min:low,max:high,capacity,auto:tr.querySelector('.rule-auto').checked,priority};
      }
      const settings=getSchedulerSettings(); settings.rules=rules; saveSchedulerSettings(settings, {rebuildSchedule: false});
      this.querySelector('#rules-message').textContent='Scheduling rules saved. Generate a new preview to use them.';
    });
    this.querySelector('#reset-settings').addEventListener('click', () => {
      if (confirm('Restore default station lists and presentation presets? This cannot be undone.')) resetSchedulerSettings();
    });
    this.querySelector('#save-preset').addEventListener('click', () => {
      const day = this.querySelector('#preset-day').value;
      const currentDay = document.querySelector('#presentationDay')?.value;
      if (day !== currentDay) {this.querySelector('#preset-message').textContent = `Select ${day} on the Presentations tab and edit that list before saving.`;return;}
      const count = saveCurrentPresentationPreset(day);
      this.querySelector('#preset-message').textContent = `Saved ${count} presentations for ${day} in this browser.`;
    });
  }
}
customElements.define('settings-panel', SettingsPanel);
