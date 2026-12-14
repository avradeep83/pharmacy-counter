// The pharmacy counter's page. A demo counter that shows one prescription record.
// The record is published as data/status.json, so the page, the site's own actions and
// the bridge that other agent sites call all read the same facts.
const RECORD_URL = new URL("./data/status.json", import.meta.url).href;

export class Counter {
  static page = {
    state: { loaded: false, as_of: null, pharmacy: null, record: null, error: null },

    // Read the published record. Refuses nothing: this page has one demo record.
    async load() {
      try {
        const response = await fetch(RECORD_URL);
        if (!response.ok) throw new Error(`The record answered ${response.status}.`);
        const data = await response.json();
        Counter.page.state = {
          loaded: true,
          as_of: data.as_of,
          pharmacy: data.pharmacy,
          record: data.record,
          error: null,
        };
        Counter.render();
      } catch (error) {
        Counter.page.state.error = String(error.message || error);
        Counter.render();
      }
      return Counter.page.getState();
    },

    getState() {
      return Counter.page.state;
    },

    // The record for one case reference, or a refusal. Shared with other agent sites.
    async prescriptionStatus(args = {}) {
      const wanted = String(args.case_ref || "").trim().toUpperCase();
      if (!Counter.page.state.loaded) await Counter.page.load();
      const state = Counter.page.state;
      if (state.error) return { ok: false, reason: state.error };
      const actual = String(state.record.case_ref || "").toUpperCase();
      if (wanted && wanted !== actual) {
        return { ok: false, reason: `This counter holds no record for case ${wanted}.` };
      }
      return {
        ok: true,
        case_ref: state.record.case_ref,
        as_of: state.as_of,
        pharmacy: state.pharmacy,
        dispensed: state.record.dispensed,
        labs: state.record.labs,
        counter_notes: state.record.counter_notes,
      };
    },
  };

  static async start() {
    await Counter.page.load();
  }

  static render() {
    if (typeof document === "undefined") return;
    const root = document.querySelector("#record");
    if (!root) return;
    const state = Counter.page.state;
    if (state.error) {
      root.innerHTML = `<p class="error">The record could not be read: ${state.error}</p>`;
      return;
    }
    const rows = state.record.dispensed
      .map(
        (m) => `<tr>
          <td><strong>${m.name}</strong><span class="sub">${m.strength} · ${m.molecule}</span></td>
          <td>${m.directions}<span class="sub">${m.prescriber}</span></td>
          <td class="num">${m.last_filled}<span class="sub">${m.days_supply} days</span></td>
          <td class="num">${m.next_refill}</td>
          <td>${m.in_stock ? "In stock" : '<span class="warn">Out of stock</span>'}</td>
        </tr>`,
      )
      .join("");
    root.innerHTML = `
      <p class="meta">Record ${state.record.case_ref} · as dispensed on ${state.as_of} · ${state.pharmacy.name}</p>
      <table>
        <thead><tr><th>Medicine</th><th>Directions</th><th class="num">Last filled</th><th class="num">Next refill</th><th>Stock</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <ul class="notes">${state.record.counter_notes.map((n) => `<li>${n}</li>`).join("")}</ul>`;
  }
}

if (typeof document !== "undefined") void Counter.start();
