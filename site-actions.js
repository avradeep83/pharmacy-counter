// The pharmacy counter's own action, offered to the page's assistant as
// website_get_prescription_status. The bridge shares the same action with the sites the
// owner allows, so a partner's agent reads exactly what this page reads.
import { Counter } from "./app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_prescription_status",
      description:
        "Read this counter's published prescription record: each medicine with its strength, directions, prescriber, last fill date, days of supply and next refill date, the lab tests on file, and the counter notes. Changes nothing. Call it before answering anything about the medicines or the refills.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          case_ref: {
            type: "string",
            description: "The case reference the visitor asked about, such as KD-7F3A. Leave it out to read the only record this counter holds.",
          },
        },
      },
      execute: (args) => Counter.page.prescriptionStatus(args),
    });
  }
}

export const registerActions = SiteActions.registerActions;
