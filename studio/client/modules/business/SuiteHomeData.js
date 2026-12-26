// IDs double as the contract with each specialist panel. Only labels are translated.
export const groups = [
  {
    id: "leadership", label: "Leadership", note: "Briefings and decisions",
    items: [
      ["ceo", "CEO briefing", "Today’s sales, priorities and follow-ups"],
      ["cmo", "CMO insights", "Compare channels, leads and content"],
      ["chro", "CHRO insights", "Review staffing, hiring and requests"],
      ["cfo", "CFO insights", "Track spending, margins and cash runway"],
      ["voice", "Voice AI", "Dictate a question or listen to a briefing"],
    ],
  },
  {
    id: "sales", label: "Sales & marketing", note: "From first contact to a deal",
    items: [
      ["ads", "Ad planner", "Prepare ads and measure results"],
      ["creatives", "Creative library", "Organise ad copy, images and videos"],
      ["deals", "CRM & deals", "Track opportunities and next steps"],
      ["leads", "Lead forms", "Capture, score and assign enquiries"],
      ["chatbot", "Sales chatbot", "Prepare replies and qualify leads"],
      ["automations", "Follow-ups", "Set rules for customer follow-ups"],
      ["campaigns", "Campaigns", "Plan outreach by customer segment"],
    ],
  },
  {
    id: "people", label: "People & HR", note: "From recruitment to payroll",
    items: [
      ["staff", "Staff directory", "Manage employee records and documents"],
      ["attendance", "Attendance & leave", "Review shifts, time and leave requests"],
      ["payroll", "Payroll", "Prepare pay runs and deductions"],
      ["claims", "Staff claims", "Review expenses and reimbursements"],
      ["recruit", "Recruitment", "Manage openings and candidates"],
      ["assessments", "Assessments", "Evaluate skills and review scores"],
      ["hrchat", "HR assistant", "Ask questions about the team"],
      ["meetings", "Meeting notes", "Capture decisions and action items"],
    ],
  },
  {
    id: "finance", label: "Finance & accounts", note: "From invoices to reports",
    items: [
      ["invoices", "Invoices & quotes", "Prepare documents and track payments"],
      ["einvoice", "LHDN e-Invoice", "Check details for MyInvois"],
      ["bills", "Expenses & bills", "Manage suppliers and due dates"],
      ["banking", "Banking", "Reconcile statement entries"],
      ["receipts", "Receipt inbox", "Organise receipts for review"],
      ["reports", "Reports & SST", "Review financial summaries and SST"],
      ["telegram", "Telegram receipts", "Review receipts from Telegram"],
    ],
  },
];

export const directory = new Map(groups.flatMap(({ id: group, label, items }) =>
  items.map(([id, name, note]) => [id, { id, group, label, name, note }])));

const synonyms = {
  staff: "hris", ads: "marketing meta facebook", deals: "pipeline", chatbot: "whatsapp",
  automations: "automation automasi", campaigns: "email sms whatsapp",
  receipts: "digital shoebox", reports: "profit loss balance sheet", voice: "microphone audio",
};

export function filterTools(query, t) {
  const term = query.trim().toLowerCase();
  const words = term.split(/\s+/);
  // An exact tool name takes priority over substring hits like "voice" in "invoice".
  const exact = [...directory.values()].find(tool =>
    [tool.id, tool.name, t(tool.name)].some(name => name.toLowerCase() === term));
  return groups.map((group) => ({
    ...group,
    items: group.items.filter(([id, label, note]) => {
      if (exact) return id === exact.id;
      const haystack = [id, synonyms[id], group.label, label, note, t(group.label), t(label), t(note)].join(" ").toLowerCase();
      return words.every((word) => haystack.includes(word));
    }),
  })).filter((group) => group.items.length);
}
