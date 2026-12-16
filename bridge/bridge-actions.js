// The reads this counter shares with other agent sites.
// Kin Desk reads the record through this bridge after its visitor allows the contact, so
// the record is read by this counter's own code on this counter's own origin.
import { Counter } from "../app.js";

class BridgeActions {
  // The only site allowed to read this record. Kin Desk's origin, with the port.
  static CALLERS = ["https://avradeep83.github.io"];

  static registerActions(actions) {
    actions.register({
      name: "get_prescription_status",
      description:
        "Read the counter's published prescription record for a case: each medicine with its strength, directions, prescriber, last fill date, days of supply and next refill date, the lab tests on file, and the counter notes. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          case_ref: {
            type: "string",
            description: "The case reference, such as KD-7F3A.",
          },
        },
      },
      execute: (args) => Counter.page.prescriptionStatus(args),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
