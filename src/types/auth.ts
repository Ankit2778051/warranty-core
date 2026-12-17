export type PersonaId = 'rajkumar' | 'alam' | 'superadmin';

export interface DemoUser {
  id: PersonaId;
  username: string;
  password: string;
  name: string;
  roleTitle: string;
  authoritySummary: string;
  canCreate: boolean;
  canEdit: boolean;
  canApproveReject: boolean;
  canOverrideTerminal: boolean;
  capabilities: string[];
  restrictedNote: string;
}

export const DEMO_USERS: Record<PersonaId, DemoUser> = {
  rajkumar: {
    id: 'rajkumar',
    username: 'rajkumar',
    password: 'raj123',
    name: 'Rajkumar',
    roleTitle: 'Creator & Field Operator',
    authoritySummary: 'Create & Edit Authority',
    canCreate: true,
    canEdit: true,
    canApproveReject: false,
    canOverrideTerminal: false,
    capabilities: [
      'Create PCR, Logsheet, Claim, WCR Part & Delivery Chalan',
      'Edit pending records & update chalan dispatch status',
      'Search, view details & track real-time statuses',
    ],
    restrictedNote: 'Approval and rejection actions are restricted to Alam or Super Admin.',
  },
  alam: {
    id: 'alam',
    username: 'alam',
    password: 'alam123',
    name: 'Alam',
    roleTitle: 'Quality & Claims Approver',
    authoritySummary: 'Approve & Reject Authority',
    canCreate: false,
    canEdit: false,
    canApproveReject: true,
    canOverrideTerminal: false,
    capabilities: [
      'Review pending PCRs, Logsheets, Claims, WCR Parts & Chalans',
      'Approve or reject submissions with audit remarks',
      'Search, view details & track real-time statuses',
    ],
    restrictedNote: 'Creating or editing records is restricted to Rajkumar or Super Admin.',
  },
  superadmin: {
    id: 'superadmin',
    username: 'superadmin',
    password: 'admin123',
    name: 'Super Admin',
    roleTitle: 'Warranty Operations Head',
    authoritySummary: 'Full Create, Edit & Approval Authority',
    canCreate: true,
    canEdit: true,
    canApproveReject: true,
    canOverrideTerminal: true,
    capabilities: [
      'Create and edit records across all 5 warranty sub-modules',
      'Approve or reject any submission with full audit control',
      'Manage pipeline tracking and reset sample demo data',
    ],
    restrictedNote: 'Full operational authority across every workflow stage.',
  },
};

export const USER_LIST: DemoUser[] = [
  DEMO_USERS.rajkumar,
  DEMO_USERS.alam,
  DEMO_USERS.superadmin,
];

const SESSION_STORAGE_KEY = 'warrantycore_logged_in_user';

export function authenticateDemoUser(username: string, password: string): DemoUser | null {
  const cleanUser = username.trim().toLowerCase();
  const cleanPass = password.trim();
  const matched = USER_LIST.find(
    (u) => u.username.toLowerCase() === cleanUser && u.password === cleanPass,
  );
  return matched ?? null;
}

export function loadStoredSession(): DemoUser | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw === 'rajkumar' || raw === 'alam' || raw === 'superadmin') {
      return DEMO_USERS[raw];
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

export function saveStoredSession(userId: PersonaId | null): void {
  try {
    if (!userId) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, userId);
    }
  } catch {
    // Ignore storage access errors
  }
}
