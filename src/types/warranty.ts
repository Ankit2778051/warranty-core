export type ModuleKey = 'pcr' | 'logsheet' | 'claim' | 'wcrPart' | 'deliveryChalan';

export type ModuleLabel = 'PCR' | 'Logsheet' | 'Claim' | 'WCR Part' | 'Delivery Chalan';

export type StandardStatus = 'Pending' | 'Approved' | 'Rejected';
export type ChalanStatus = 'Pending' | 'Dispatched' | 'Approved' | 'Rejected';
export type AnyStatus = StandardStatus | ChalanStatus;

export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type PartCondition = 'Defective' | 'Replaced' | 'Scrap' | 'Refurbished';
export type EventAction = 'Created' | 'Updated' | 'Dispatched' | 'Approved' | 'Rejected';

export interface BaseAuditFields {
  id: string;
  recordNumber: string;
  status: AnyStatus;
  remarks?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface PcrRecord extends BaseAuditFields {
  status: StandardStatus;
  customerName: string;
  productModel: string;
  serialNumber: string;
  issueSummary: string;
  severity: SeverityLevel;
}

export interface LogsheetRecord extends BaseAuditFields {
  status: StandardStatus;
  technicianName: string;
  equipmentSerial: string;
  pcrRef?: string;
  inspectionNotes: string;
  hoursLogged: number;
}

export interface ClaimRecord extends BaseAuditFields {
  status: StandardStatus;
  claimantName: string;
  productModel: string;
  serialNumber: string;
  pcrRef?: string;
  logsheetRef?: string;
  faultCode: string;
  claimAmount: number;
}

export interface WcrPartRecord extends BaseAuditFields {
  status: StandardStatus;
  partCode: string;
  partName: string;
  quantity: number;
  condition: PartCondition;
  warehouseLocation: string;
  claimRef?: string;
}

export interface DeliveryChalanRecord extends BaseAuditFields {
  status: ChalanStatus;
  recipientName: string;
  destinationCity: string;
  carrierName: string;
  trackingNumber: string;
  dispatchDate: string;
  partSummary: string;
  quantity: number;
  wcrPartRef?: string;
}

export interface StatusEvent {
  id: string;
  moduleType: ModuleLabel;
  targetId: string;
  recordNumber: string;
  action: EventAction;
  fromStatus: string;
  toStatus: string;
  summary: string;
  remarks?: string;
  actorName: string;
  createdBy: string;
  createdAt: string;
}

export type WarrantyRecord =
  | PcrRecord
  | LogsheetRecord
  | ClaimRecord
  | WcrPartRecord
  | DeliveryChalanRecord;

export interface ModuleConfig {
  key: ModuleKey;
  label: ModuleLabel;
  fullTitle: string;
  collectionName: 'pcrs' | 'logsheets' | 'claims' | 'wcrParts' | 'deliveryChalans';
  prefix: 'PCR' | 'LOG' | 'CLM' | 'WCR' | 'DC';
  description: string;
  supportsEdit: boolean;
}

export const MODULE_CONFIGS: Record<ModuleKey, ModuleConfig> = {
  pcr: {
    key: 'pcr',
    label: 'PCR',
    fullTitle: 'Product Complaint Reports',
    collectionName: 'pcrs',
    prefix: 'PCR',
    description: 'Log customer equipment defects, inspect severity, and approve or reject complaint intake.',
    supportsEdit: true,
  },
  logsheet: {
    key: 'logsheet',
    label: 'Logsheet',
    fullTitle: 'Service & Inspection Logsheets',
    collectionName: 'logsheets',
    prefix: 'LOG',
    description: 'Capture technician diagnostics, field hours, and linked PCR verification logs.',
    supportsEdit: true,
  },
  claim: {
    key: 'claim',
    label: 'Claim',
    fullTitle: 'Warranty Claims',
    collectionName: 'claims',
    prefix: 'CLM',
    description: 'Submit reimbursement or replacement claims tied to fault codes, PCRs, and logsheets.',
    supportsEdit: true,
  },
  wcrPart: {
    key: 'wcrPart',
    label: 'WCR Part',
    fullTitle: 'WCR Replacement Parts',
    collectionName: 'wcrParts',
    prefix: 'WCR',
    description: 'Track returned or replacement parts, warehouse bins, condition grades, and approvals.',
    supportsEdit: true,
  },
  deliveryChalan: {
    key: 'deliveryChalan',
    label: 'Delivery Chalan',
    fullTitle: 'Warranty Parts Delivery Chalan',
    collectionName: 'deliveryChalans',
    prefix: 'DC',
    description: 'Create, edit, dispatch, and approve warranty parts delivery chalans in real time.',
    supportsEdit: true,
  },
};

export const BLUEPRINT_LIMITS = {
  recordNumber: { min: 4, max: 32 },
  idRegex: /^[a-zA-Z0-9_-]+$/,
  name: { min: 2, max: 120 },
  serial: { min: 3, max: 64 },
  notes: { min: 5, max: 1000 },
  remarks: { min: 0, max: 500 },
  refCode: { min: 0, max: 32 },
  faultCode: { min: 2, max: 40 },
  partCode: { min: 2, max: 48 },
  partName: { min: 2, max: 140 },
  warehouse: { min: 2, max: 80 },
  city: { min: 2, max: 100 },
  carrier: { min: 2, max: 80 },
  dispatchDate: { min: 8, max: 20 },
  partSummary: { min: 2, max: 200 },
  summary: { min: 2, max: 240 },
} as const;

export function sanitizeCodeToken(input: string, maxLen: number): string {
  return input
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, maxLen);
}

export function clampText(input: string, maxLen: number): string {
  return input.trim().slice(0, maxLen);
}
