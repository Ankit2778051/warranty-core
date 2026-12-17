import type { DemoUser } from '../types/auth';
import {
  BLUEPRINT_LIMITS,
  clampText,
  MODULE_CONFIGS,
  sanitizeCodeToken,
  type AnyStatus,
  type ClaimRecord,
  type DeliveryChalanRecord,
  type EventAction,
  type LogsheetRecord,
  type ModuleKey,
  type PartCondition,
  type PcrRecord,
  type SeverityLevel,
  type StatusEvent,
  type WarrantyRecord,
  type WcrPartRecord,
} from '../types/warranty';

export interface WarrantyDatabaseSnapshot {
  pcrs: PcrRecord[];
  logsheets: LogsheetRecord[];
  claims: ClaimRecord[];
  wcrParts: WcrPartRecord[];
  deliveryChalans: DeliveryChalanRecord[];
  statusEvents: StatusEvent[];
}

const DB_NAME = 'warrantycore_local_db';
const DB_VERSION = 1;
const STORE_NAME = 'snapshots';
const SNAPSHOT_KEY = 'warranty_state_v1';
const LS_FALLBACK_KEY = 'warrantycore_local_db_v1';
const CHANNEL_NAME = 'warrantycore_realtime_sync';

type Listener = (snapshot: WarrantyDatabaseSnapshot) => void;

export type PcrInput = {
  customerName: string;
  productModel: string;
  serialNumber: string;
  issueSummary: string;
  severity: SeverityLevel;
};

export type LogsheetInput = {
  technicianName: string;
  equipmentSerial: string;
  pcrRef?: string;
  inspectionNotes: string;
  hoursLogged: number;
};

export type ClaimInput = {
  claimantName: string;
  productModel: string;
  serialNumber: string;
  pcrRef?: string;
  logsheetRef?: string;
  faultCode: string;
  claimAmount: number;
};

export type WcrPartInput = {
  partCode: string;
  partName: string;
  quantity: number;
  condition: PartCondition;
  warehouseLocation: string;
  claimRef?: string;
};

export type DeliveryChalanInput = {
  recipientName: string;
  destinationCity: string;
  carrierName: string;
  trackingNumber: string;
  dispatchDate: string;
  partSummary: string;
  quantity: number;
  wcrPartRef?: string;
  status?: 'Pending' | 'Dispatched';
};

export type ModuleInputMap = {
  pcr: PcrInput;
  logsheet: LogsheetInput;
  claim: ClaimInput;
  wcrPart: WcrPartInput;
  deliveryChalan: DeliveryChalanInput;
};

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix.toLowerCase()}_${Date.now()}_${rand}`;
}

function generateRecordNumber(prefix: 'PCR' | 'LOG' | 'CLM' | 'WCR' | 'DC'): string {
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const tag = Date.now().toString().slice(-4);
  return `${prefix}-${tag}-${suffix}`;
}

function buildInitialDemoSnapshot(): WarrantyDatabaseSnapshot {
  const now = Date.now();
  const iso = (offsetMins: number) => new Date(now - offsetMins * 60_000).toISOString();

  const pcrs: PcrRecord[] = [
    {
      id: 'pcr_seed_1',
      recordNumber: 'PCR-2612-101',
      customerName: 'Apex Precision Manufacturing',
      productModel: 'HX-4800 Servo Drive',
      serialNumber: 'SN-HX48-9021A',
      issueSummary: 'Intermittent thermal overload fault E-42 during continuous spindle torque load.',
      severity: 'High',
      status: 'Pending',
      createdBy: 'rajkumar',
      createdByName: 'Rajkumar',
      createdAt: iso(45),
      updatedAt: iso(45),
    },
    {
      id: 'pcr_seed_2',
      recordNumber: 'PCR-2612-102',
      customerName: 'Kaveri CNC Systems',
      productModel: 'VX-2100 Spindle Controller',
      serialNumber: 'SN-VX21-4410B',
      issueSummary: 'Encoder feedback loss on Z-axis homing cycle.',
      severity: 'Medium',
      status: 'Approved',
      remarks: 'Verified under 24-month OEM warranty coverage.',
      reviewedBy: 'Alam',
      reviewedAt: iso(25),
      createdBy: 'rajkumar',
      createdByName: 'Rajkumar',
      createdAt: iso(90),
      updatedAt: iso(25),
    },
  ];

  const logsheets: LogsheetRecord[] = [
    {
      id: 'log_seed_1',
      recordNumber: 'LOG-2612-201',
      technicianName: 'Rajkumar',
      equipmentSerial: 'SN-HX48-9021A',
      pcrRef: 'PCR-2612-101',
      inspectionNotes: 'IGBT phase B driver board exhibits voltage ripple above 14% threshold on bench test.',
      hoursLogged: 3.5,
      status: 'Pending',
      createdBy: 'rajkumar',
      createdByName: 'Rajkumar',
      createdAt: iso(40),
      updatedAt: iso(40),
    },
  ];

  const claims: ClaimRecord[] = [
    {
      id: 'clm_seed_1',
      recordNumber: 'CLM-2612-301',
      claimantName: 'Apex Precision Manufacturing',
      productModel: 'HX-4800 Servo Drive',
      serialNumber: 'SN-HX48-9021A',
      pcrRef: 'PCR-2612-101',
      logsheetRef: 'LOG-2612-201',
      faultCode: 'FLT-IGBT-042',
      claimAmount: 1480,
      status: 'Pending',
      createdBy: 'rajkumar',
      createdByName: 'Rajkumar',
      createdAt: iso(35),
      updatedAt: iso(35),
    },
  ];

  const wcrParts: WcrPartRecord[] = [
    {
      id: 'wcr_seed_1',
      recordNumber: 'WCR-2612-401',
      partCode: 'PRT-IGBT-480',
      partName: 'IGBT Power Driver Assembly Rev-C',
      quantity: 2,
      condition: 'Defective',
      warehouseLocation: 'WH-B2-RACK04',
      claimRef: 'CLM-2612-301',
      status: 'Pending',
      createdBy: 'rajkumar',
      createdByName: 'Rajkumar',
      createdAt: iso(30),
      updatedAt: iso(30),
    },
  ];

  const deliveryChalans: DeliveryChalanRecord[] = [
    {
      id: 'dc_seed_1',
      recordNumber: 'DC-2612-501',
      recipientName: 'Apex Precision Service Hub',
      destinationCity: 'Pune',
      carrierName: 'BlueDart Industrial',
      trackingNumber: 'BDX-482910',
      dispatchDate: new Date().toISOString().slice(0, 10),
      partSummary: '2x IGBT Power Driver Assembly Rev-C (Warranty Replacement)',
      quantity: 2,
      wcrPartRef: 'WCR-2612-401',
      status: 'Dispatched',
      createdBy: 'rajkumar',
      createdByName: 'Rajkumar',
      createdAt: iso(20),
      updatedAt: iso(15),
    },
  ];

  const statusEvents: StatusEvent[] = [
    {
      id: 'evt_seed_6',
      moduleType: 'Delivery Chalan',
      targetId: 'dc_seed_1',
      recordNumber: 'DC-2612-501',
      action: 'Dispatched',
      fromStatus: 'Pending',
      toStatus: 'Dispatched',
      summary: 'Delivery Chalan DC-2612-501 dispatched to Pune via BlueDart Industrial',
      actorName: 'Rajkumar',
      createdBy: 'rajkumar',
      createdAt: iso(15),
    },
    {
      id: 'evt_seed_5',
      moduleType: 'PCR',
      targetId: 'pcr_seed_2',
      recordNumber: 'PCR-2612-102',
      action: 'Approved',
      fromStatus: 'Pending',
      toStatus: 'Approved',
      summary: 'PCR PCR-2612-102 approved by Alam',
      remarks: 'Verified under 24-month OEM warranty coverage.',
      actorName: 'Alam',
      createdBy: 'alam',
      createdAt: iso(25),
    },
    {
      id: 'evt_seed_4',
      moduleType: 'WCR Part',
      targetId: 'wcr_seed_1',
      recordNumber: 'WCR-2612-401',
      action: 'Created',
      fromStatus: 'New',
      toStatus: 'Pending',
      summary: 'WCR Part WCR-2612-401 registered at WH-B2-RACK04 by Rajkumar',
      actorName: 'Rajkumar',
      createdBy: 'rajkumar',
      createdAt: iso(30),
    },
    {
      id: 'evt_seed_3',
      moduleType: 'Claim',
      targetId: 'clm_seed_1',
      recordNumber: 'CLM-2612-301',
      action: 'Created',
      fromStatus: 'New',
      toStatus: 'Pending',
      summary: 'Claim CLM-2612-301 submitted for fault FLT-IGBT-042 by Rajkumar',
      actorName: 'Rajkumar',
      createdBy: 'rajkumar',
      createdAt: iso(35),
    },
    {
      id: 'evt_seed_2',
      moduleType: 'Logsheet',
      targetId: 'log_seed_1',
      recordNumber: 'LOG-2612-201',
      action: 'Created',
      fromStatus: 'New',
      toStatus: 'Pending',
      summary: 'Logsheet LOG-2612-201 linked to PCR-2612-101 by Rajkumar',
      actorName: 'Rajkumar',
      createdBy: 'rajkumar',
      createdAt: iso(40),
    },
    {
      id: 'evt_seed_1',
      moduleType: 'PCR',
      targetId: 'pcr_seed_1',
      recordNumber: 'PCR-2612-101',
      action: 'Created',
      fromStatus: 'New',
      toStatus: 'Pending',
      summary: 'PCR PCR-2612-101 created by Rajkumar',
      actorName: 'Rajkumar',
      createdBy: 'rajkumar',
      createdAt: iso(45),
    },
  ];

  return {
    pcrs,
    logsheets,
    claims,
    wcrParts,
    deliveryChalans,
    statusEvents,
  };
}

function readLocalFallback(): WarrantyDatabaseSnapshot | null {
  try {
    const raw = window.localStorage.getItem(LS_FALLBACK_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WarrantyDatabaseSnapshot;
  } catch {
    return null;
  }
}

function writeLocalFallback(snapshot: WarrantyDatabaseSnapshot): void {
  try {
    window.localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota issues
  }
}

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

async function readSnapshotFromDb(): Promise<WarrantyDatabaseSnapshot> {
  try {
    const db = await openIndexedDb();
    const result = await new Promise<WarrantyDatabaseSnapshot | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => resolve((req.result as WarrantyDatabaseSnapshot) || null);
      req.onerror = () => reject(req.error);
    });
    if (result) {
      writeLocalFallback(result);
      return result;
    }
  } catch {
    // Fall back to localStorage below
  }

  const fallback = readLocalFallback();
  if (fallback) return fallback;

  const seeded = buildInitialDemoSnapshot();
  await writeSnapshotToDb(seeded);
  return seeded;
}

async function writeSnapshotToDb(snapshot: WarrantyDatabaseSnapshot): Promise<void> {
  writeLocalFallback(snapshot);
  try {
    const db = await openIndexedDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(snapshot, SNAPSHOT_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // localStorage fallback already persisted
  }
}

class LocalWarrantyDbStore {
  private snapshot: WarrantyDatabaseSnapshot | null = null;
  private listeners = new Set<Listener>();
  private channel: BroadcastChannel | null = null;
  private initPromise: Promise<WarrantyDatabaseSnapshot> | null = null;

  constructor() {
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (event) => {
        if (event.data && typeof event.data === 'object') {
          this.snapshot = event.data as WarrantyDatabaseSnapshot;
          this.emit();
        }
      };
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === LS_FALLBACK_KEY && event.newValue) {
          try {
            this.snapshot = JSON.parse(event.newValue) as WarrantyDatabaseSnapshot;
            this.emit();
          } catch {
            // Ignore malformed storage payload
          }
        }
      });
    }
  }

  async ensureLoaded(): Promise<WarrantyDatabaseSnapshot> {
    if (this.snapshot) return this.snapshot;
    if (!this.initPromise) {
      this.initPromise = readSnapshotFromDb().then((snap) => {
        this.snapshot = snap;
        this.emit();
        return snap;
      });
    }
    return this.initPromise;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    if (this.snapshot) {
      listener(this.snapshot);
    } else {
      void this.ensureLoaded();
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    if (!this.snapshot) return;
    for (const listener of this.listeners) {
      listener(this.snapshot);
    }
  }

  async mutate(
    updater: (current: WarrantyDatabaseSnapshot) => WarrantyDatabaseSnapshot,
  ): Promise<void> {
    const current = await this.ensureLoaded();
    const next = updater(current);
    this.snapshot = next;
    await writeSnapshotToDb(next);
    this.emit();
    this.channel?.postMessage(next);
  }
}

export const localWarrantyDb = new LocalWarrantyDbStore();

function assertMinMax(label: string, val: string, min: number, max: number): string {
  const cleaned = clampText(val, max);
  if (cleaned.length < min) {
    throw new Error(`${label} must be at least ${min} characters.`);
  }
  return cleaned;
}

function assertCodeToken(label: string, val: string, min: number, max: number): string {
  const cleaned = sanitizeCodeToken(val, max);
  if (cleaned.length < min || !BLUEPRINT_LIMITS.idRegex.test(cleaned)) {
    throw new Error(
      `${label} must be ${min}-${max} alphanumeric, hyphen, or underscore characters.`,
    );
  }
  return cleaned;
}

function buildValidatedPayload<K extends ModuleKey>(
  moduleKey: K,
  raw: ModuleInputMap[K],
): Record<string, unknown> {
  if (moduleKey === 'pcr') {
    const data = raw as PcrInput;
    return {
      customerName: assertMinMax(
        'Customer name',
        data.customerName,
        BLUEPRINT_LIMITS.name.min,
        BLUEPRINT_LIMITS.name.max,
      ),
      productModel: assertMinMax(
        'Product model',
        data.productModel,
        BLUEPRINT_LIMITS.name.min,
        BLUEPRINT_LIMITS.name.max,
      ),
      serialNumber: assertCodeToken(
        'Serial number',
        data.serialNumber,
        BLUEPRINT_LIMITS.serial.min,
        BLUEPRINT_LIMITS.serial.max,
      ),
      issueSummary: assertMinMax(
        'Issue summary',
        data.issueSummary,
        BLUEPRINT_LIMITS.notes.min,
        BLUEPRINT_LIMITS.notes.max,
      ),
      severity: data.severity,
    };
  }
  if (moduleKey === 'logsheet') {
    const data = raw as LogsheetInput;
    const hours = Number(data.hoursLogged);
    if (!Number.isFinite(hours) || hours < 0 || hours > 100000) {
      throw new Error('Hours logged must be between 0 and 100,000.');
    }
    return {
      technicianName: assertMinMax(
        'Technician name',
        data.technicianName,
        BLUEPRINT_LIMITS.name.min,
        BLUEPRINT_LIMITS.name.max,
      ),
      equipmentSerial: assertCodeToken(
        'Equipment serial',
        data.equipmentSerial,
        BLUEPRINT_LIMITS.serial.min,
        BLUEPRINT_LIMITS.serial.max,
      ),
      inspectionNotes: assertMinMax(
        'Inspection notes',
        data.inspectionNotes,
        BLUEPRINT_LIMITS.notes.min,
        BLUEPRINT_LIMITS.notes.max,
      ),
      hoursLogged: hours,
      pcrRef: clampText(data.pcrRef || '', BLUEPRINT_LIMITS.refCode.max) || undefined,
    };
  }
  if (moduleKey === 'claim') {
    const data = raw as ClaimInput;
    const amount = Number(data.claimAmount);
    if (!Number.isFinite(amount) || amount < 0 || amount > 10000000) {
      throw new Error('Claim amount must be between 0 and 10,000,000.');
    }
    return {
      claimantName: assertMinMax(
        'Claimant name',
        data.claimantName,
        BLUEPRINT_LIMITS.name.min,
        BLUEPRINT_LIMITS.name.max,
      ),
      productModel: assertMinMax(
        'Product model',
        data.productModel,
        BLUEPRINT_LIMITS.name.min,
        BLUEPRINT_LIMITS.name.max,
      ),
      serialNumber: assertCodeToken(
        'Serial number',
        data.serialNumber,
        BLUEPRINT_LIMITS.serial.min,
        BLUEPRINT_LIMITS.serial.max,
      ),
      faultCode: assertMinMax(
        'Fault code',
        data.faultCode,
        BLUEPRINT_LIMITS.faultCode.min,
        BLUEPRINT_LIMITS.faultCode.max,
      ),
      claimAmount: amount,
      pcrRef: clampText(data.pcrRef || '', BLUEPRINT_LIMITS.refCode.max) || undefined,
      logsheetRef: clampText(data.logsheetRef || '', BLUEPRINT_LIMITS.refCode.max) || undefined,
    };
  }
  if (moduleKey === 'wcrPart') {
    const data = raw as WcrPartInput;
    const qty = Number(data.quantity);
    if (!Number.isFinite(qty) || qty < 1 || qty > 100000) {
      throw new Error('Quantity must be between 1 and 100,000.');
    }
    return {
      partCode: assertCodeToken(
        'Part code',
        data.partCode,
        BLUEPRINT_LIMITS.partCode.min,
        BLUEPRINT_LIMITS.partCode.max,
      ),
      partName: assertMinMax(
        'Part name',
        data.partName,
        BLUEPRINT_LIMITS.partName.min,
        BLUEPRINT_LIMITS.partName.max,
      ),
      quantity: Math.round(qty),
      condition: data.condition,
      warehouseLocation: assertMinMax(
        'Warehouse location',
        data.warehouseLocation,
        BLUEPRINT_LIMITS.warehouse.min,
        BLUEPRINT_LIMITS.warehouse.max,
      ),
      claimRef: clampText(data.claimRef || '', BLUEPRINT_LIMITS.refCode.max) || undefined,
    };
  }

  const data = raw as DeliveryChalanInput;
  const qty = Number(data.quantity);
  if (!Number.isFinite(qty) || qty < 1 || qty > 100000) {
    throw new Error('Quantity must be between 1 and 100,000.');
  }
  return {
    recipientName: assertMinMax(
      'Recipient name',
      data.recipientName,
      BLUEPRINT_LIMITS.name.min,
      BLUEPRINT_LIMITS.name.max,
    ),
    destinationCity: assertMinMax(
      'Destination city',
      data.destinationCity,
      BLUEPRINT_LIMITS.city.min,
      BLUEPRINT_LIMITS.city.max,
    ),
    carrierName: assertMinMax(
      'Carrier name',
      data.carrierName,
      BLUEPRINT_LIMITS.carrier.min,
      BLUEPRINT_LIMITS.carrier.max,
    ),
    trackingNumber: assertCodeToken(
      'Tracking number',
      data.trackingNumber,
      BLUEPRINT_LIMITS.serial.min,
      BLUEPRINT_LIMITS.serial.max,
    ),
    dispatchDate: assertMinMax(
      'Dispatch date',
      data.dispatchDate,
      BLUEPRINT_LIMITS.dispatchDate.min,
      BLUEPRINT_LIMITS.dispatchDate.max,
    ),
    partSummary: assertMinMax(
      'Part summary',
      data.partSummary,
      BLUEPRINT_LIMITS.partSummary.min,
      BLUEPRINT_LIMITS.partSummary.max,
    ),
    quantity: Math.round(qty),
    wcrPartRef: clampText(data.wcrPartRef || '', BLUEPRINT_LIMITS.refCode.max) || undefined,
  };
}

export async function createWarrantyRecord<K extends ModuleKey>(
  moduleKey: K,
  input: ModuleInputMap[K],
  actor: DemoUser,
): Promise<string> {
  if (!actor.canCreate) {
    throw new Error(`${actor.name} does not have permission to create records.`);
  }
  const config = MODULE_CONFIGS[moduleKey];
  const validated = buildValidatedPayload(moduleKey, input);
  const recordId = generateId(config.prefix);
  const recordNumber = generateRecordNumber(config.prefix);
  const nowIso = new Date().toISOString();

  const newRecord = {
    ...validated,
    id: recordId,
    recordNumber,
    status: 'Pending',
    createdBy: actor.id,
    createdByName: actor.name,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const event: StatusEvent = {
    id: generateId('evt'),
    moduleType: config.label,
    targetId: recordId,
    recordNumber,
    action: 'Created',
    fromStatus: 'New',
    toStatus: 'Pending',
    summary: clampText(`${config.label} ${recordNumber} created by ${actor.name}`, 240),
    actorName: actor.name,
    createdBy: actor.id,
    createdAt: nowIso,
  };

  await localWarrantyDb.mutate((snap) => ({
    ...snap,
    [config.collectionName]: [newRecord, ...snap[config.collectionName]],
    statusEvents: [event, ...snap.statusEvents].slice(0, 120),
  }));

  return recordNumber;
}

export async function updateWarrantyRecord<K extends ModuleKey>(
  moduleKey: K,
  record: WarrantyRecord,
  input: ModuleInputMap[K],
  actor: DemoUser,
): Promise<void> {
  if (!actor.canEdit) {
    throw new Error(`${actor.name} does not have permission to edit records.`);
  }
  const config = MODULE_CONFIGS[moduleKey];
  const validated = buildValidatedPayload(moduleKey, input);
  const nowIso = new Date().toISOString();

  let nextStatus: AnyStatus = record.status;
  let action: EventAction = 'Updated';

  if (moduleKey === 'deliveryChalan') {
    const requestedStatus = (input as DeliveryChalanInput).status;
    if (requestedStatus === 'Dispatched' || requestedStatus === 'Pending') {
      nextStatus = requestedStatus;
      if (requestedStatus === 'Dispatched' && record.status !== 'Dispatched') {
        action = 'Dispatched';
      }
    }
  }

  const event: StatusEvent = {
    id: generateId('evt'),
    moduleType: config.label,
    targetId: record.id,
    recordNumber: record.recordNumber,
    action,
    fromStatus: record.status,
    toStatus: nextStatus,
    summary: clampText(
      `${config.label} ${record.recordNumber} ${action.toLowerCase()} by ${actor.name}`,
      240,
    ),
    actorName: actor.name,
    createdBy: actor.id,
    createdAt: nowIso,
  };

  await localWarrantyDb.mutate((snap) => {
    const list = snap[config.collectionName] as WarrantyRecord[];
    const updatedList = list.map((item) =>
      item.id === record.id
        ? {
            ...item,
            ...validated,
            status: nextStatus,
            updatedAt: nowIso,
          }
        : item,
    );
    return {
      ...snap,
      [config.collectionName]: updatedList,
      statusEvents: [event, ...snap.statusEvents].slice(0, 120),
    };
  });
}

export async function reviewWarrantyRecord(
  moduleKey: ModuleKey,
  record: WarrantyRecord,
  decision: 'Approved' | 'Rejected',
  remarksInput: string,
  actor: DemoUser,
): Promise<void> {
  if (!actor.canApproveReject) {
    throw new Error(`${actor.name} does not have permission to approve or reject records.`);
  }
  const config = MODULE_CONFIGS[moduleKey];
  const remarks = clampText(remarksInput, BLUEPRINT_LIMITS.remarks.max);
  if (decision === 'Rejected' && remarks.length < 3) {
    throw new Error('Please provide a brief rejection reason (at least 3 characters).');
  }
  const nowIso = new Date().toISOString();

  const event: StatusEvent = {
    id: generateId('evt'),
    moduleType: config.label,
    targetId: record.id,
    recordNumber: record.recordNumber,
    action: decision,
    fromStatus: record.status,
    toStatus: decision,
    summary: clampText(
      `${config.label} ${record.recordNumber} ${decision.toLowerCase()} by ${actor.name}`,
      240,
    ),
    ...(remarks ? { remarks } : {}),
    actorName: actor.name,
    createdBy: actor.id,
    createdAt: nowIso,
  };

  await localWarrantyDb.mutate((snap) => {
    const list = snap[config.collectionName] as WarrantyRecord[];
    const updatedList = list.map((item) =>
      item.id === record.id
        ? {
            ...item,
            status: decision,
            remarks,
            reviewedBy: actor.name,
            reviewedAt: nowIso,
            updatedAt: nowIso,
          }
        : item,
    );
    return {
      ...snap,
      [config.collectionName]: updatedList,
      statusEvents: [event, ...snap.statusEvents].slice(0, 120),
    };
  });
}

export async function resetDemoDatabase(): Promise<void> {
  const fresh = buildInitialDemoSnapshot();
  await localWarrantyDb.mutate(() => fresh);
}

export function getRecordTitle(moduleKey: ModuleKey, record: WarrantyRecord): string {
  switch (moduleKey) {
    case 'pcr':
      return (record as PcrRecord).customerName;
    case 'logsheet':
      return (record as LogsheetRecord).technicianName;
    case 'claim':
      return (record as ClaimRecord).claimantName;
    case 'wcrPart':
      return (record as WcrPartRecord).partName;
    case 'deliveryChalan':
      return (record as DeliveryChalanRecord).recipientName;
  }
}

export function getRecordSubtitle(moduleKey: ModuleKey, record: WarrantyRecord): string {
  switch (moduleKey) {
    case 'pcr': {
      const r = record as PcrRecord;
      return `${r.productModel} · ${r.serialNumber}`;
    }
    case 'logsheet': {
      const r = record as LogsheetRecord;
      return `${r.equipmentSerial} · ${r.hoursLogged} hrs`;
    }
    case 'claim': {
      const r = record as ClaimRecord;
      return `${r.faultCode} · $${r.claimAmount.toLocaleString()}`;
    }
    case 'wcrPart': {
      const r = record as WcrPartRecord;
      return `${r.partCode} · Qty ${r.quantity} · ${r.condition}`;
    }
    case 'deliveryChalan': {
      const r = record as DeliveryChalanRecord;
      return `${r.destinationCity} · ${r.carrierName} (${r.trackingNumber})`;
    }
  }
}

export function formatTimestamp(iso?: string): string {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Just now';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isRecordTerminal(status: AnyStatus): boolean {
  return status === 'Approved' || status === 'Rejected';
}
