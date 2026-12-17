import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  createWarrantyRecord,
  updateWarrantyRecord,
  type ClaimInput,
  type DeliveryChalanInput,
  type LogsheetInput,
  type ModuleInputMap,
  type PcrInput,
  type WcrPartInput,
} from '../db/localWarrantyDb';
import type { DemoUser } from '../types/auth';
import {
  MODULE_CONFIGS,
  type ClaimRecord,
  type DeliveryChalanRecord,
  type LogsheetRecord,
  type ModuleKey,
  type PartCondition,
  type PcrRecord,
  type SeverityLevel,
  type WarrantyRecord,
  type WcrPartRecord,
} from '../types/warranty';

interface RecordFormModalProps {
  isOpen: boolean;
  moduleKey: ModuleKey;
  editingRecord: WarrantyRecord | null;
  currentUser: DemoUser;
  pcrs: PcrRecord[];
  logsheets: LogsheetRecord[];
  claims: ClaimRecord[];
  wcrParts: WcrPartRecord[];
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function RecordFormModal({
  isOpen,
  moduleKey,
  editingRecord,
  currentUser,
  pcrs,
  logsheets,
  claims,
  wcrParts,
  onClose,
  onSuccess,
}: RecordFormModalProps) {
  const config = MODULE_CONFIGS[moduleKey];
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // PCR fields
  const [customerName, setCustomerName] = useState('');
  const [productModel, setProductModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [issueSummary, setIssueSummary] = useState('');
  const [severity, setSeverity] = useState<SeverityLevel>('Medium');

  // Logsheet fields
  const [technicianName, setTechnicianName] = useState('');
  const [equipmentSerial, setEquipmentSerial] = useState('');
  const [pcrRef, setPcrRef] = useState('');
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [hoursLogged, setHoursLogged] = useState('1.5');

  // Claim fields
  const [claimantName, setClaimantName] = useState('');
  const [logsheetRef, setLogsheetRef] = useState('');
  const [faultCode, setFaultCode] = useState('');
  const [claimAmount, setClaimAmount] = useState('0');

  // WCR Part fields
  const [partCode, setPartCode] = useState('');
  const [partName, setPartName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [condition, setCondition] = useState<PartCondition>('Defective');
  const [warehouseLocation, setWarehouseLocation] = useState('');
  const [claimRef, setClaimRef] = useState('');

  // Delivery Chalan fields
  const [recipientName, setRecipientName] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [carrierName, setCarrierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [dispatchDate, setDispatchDate] = useState(new Date().toISOString().slice(0, 10));
  const [partSummary, setPartSummary] = useState('');
  const [wcrPartRef, setWcrPartRef] = useState('');
  const [chalanStatus, setChalanStatus] = useState<'Pending' | 'Dispatched'>('Pending');

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (!editingRecord) {
      setCustomerName('');
      setProductModel('');
      setSerialNumber('');
      setIssueSummary('');
      setSeverity('Medium');
      setTechnicianName(currentUser.name);
      setEquipmentSerial('');
      setPcrRef('');
      setInspectionNotes('');
      setHoursLogged('1.5');
      setClaimantName('');
      setLogsheetRef('');
      setFaultCode('');
      setClaimAmount('250');
      setPartCode('');
      setPartName('');
      setQuantity('1');
      setCondition('Defective');
      setWarehouseLocation('WH-MAIN-A1');
      setClaimRef('');
      setRecipientName('');
      setDestinationCity('');
      setCarrierName('');
      setTrackingNumber('');
      setDispatchDate(new Date().toISOString().slice(0, 10));
      setPartSummary('');
      setWcrPartRef('');
      setChalanStatus('Pending');
      return;
    }

    if (moduleKey === 'pcr') {
      const r = editingRecord as PcrRecord;
      setCustomerName(r.customerName);
      setProductModel(r.productModel);
      setSerialNumber(r.serialNumber);
      setIssueSummary(r.issueSummary);
      setSeverity(r.severity);
    } else if (moduleKey === 'logsheet') {
      const r = editingRecord as LogsheetRecord;
      setTechnicianName(r.technicianName);
      setEquipmentSerial(r.equipmentSerial);
      setPcrRef(r.pcrRef || '');
      setInspectionNotes(r.inspectionNotes);
      setHoursLogged(String(r.hoursLogged));
    } else if (moduleKey === 'claim') {
      const r = editingRecord as ClaimRecord;
      setClaimantName(r.claimantName);
      setProductModel(r.productModel);
      setSerialNumber(r.serialNumber);
      setPcrRef(r.pcrRef || '');
      setLogsheetRef(r.logsheetRef || '');
      setFaultCode(r.faultCode);
      setClaimAmount(String(r.claimAmount));
    } else if (moduleKey === 'wcrPart') {
      const r = editingRecord as WcrPartRecord;
      setPartCode(r.partCode);
      setPartName(r.partName);
      setQuantity(String(r.quantity));
      setCondition(r.condition);
      setWarehouseLocation(r.warehouseLocation);
      setClaimRef(r.claimRef || '');
    } else if (moduleKey === 'deliveryChalan') {
      const r = editingRecord as DeliveryChalanRecord;
      setRecipientName(r.recipientName);
      setDestinationCity(r.destinationCity);
      setCarrierName(r.carrierName);
      setTrackingNumber(r.trackingNumber);
      setDispatchDate(r.dispatchDate);
      setPartSummary(r.partSummary);
      setQuantity(String(r.quantity));
      setWcrPartRef(r.wcrPartRef || '');
      setChalanStatus(r.status === 'Dispatched' ? 'Dispatched' : 'Pending');
    }
  }, [isOpen, moduleKey, editingRecord, currentUser.name]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      let input: ModuleInputMap[typeof moduleKey];
      if (moduleKey === 'pcr') {
        input = {
          customerName,
          productModel,
          serialNumber,
          issueSummary,
          severity,
        } satisfies PcrInput;
      } else if (moduleKey === 'logsheet') {
        input = {
          technicianName,
          equipmentSerial,
          pcrRef,
          inspectionNotes,
          hoursLogged: Number(hoursLogged),
        } satisfies LogsheetInput;
      } else if (moduleKey === 'claim') {
        input = {
          claimantName,
          productModel,
          serialNumber,
          pcrRef,
          logsheetRef,
          faultCode,
          claimAmount: Number(claimAmount),
        } satisfies ClaimInput;
      } else if (moduleKey === 'wcrPart') {
        input = {
          partCode,
          partName,
          quantity: Number(quantity),
          condition,
          warehouseLocation,
          claimRef,
        } satisfies WcrPartInput;
      } else {
        input = {
          recipientName,
          destinationCity,
          carrierName,
          trackingNumber,
          dispatchDate,
          partSummary,
          quantity: Number(quantity),
          wcrPartRef,
          status: chalanStatus,
        } satisfies DeliveryChalanInput;
      }

      if (editingRecord) {
        await updateWarrantyRecord(moduleKey, editingRecord, input, currentUser);
        onSuccess(`${config.label} ${editingRecord.recordNumber} updated by ${currentUser.name}.`);
      } else {
        const createdNum = await createWarrantyRecord(moduleKey, input, currentUser);
        onSuccess(`${config.label} ${createdNum} created by ${currentUser.name}.`);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="record-modal-title"
        className="w-full max-w-xl bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-emerald-50/50">
          <div>
            <h2 id="record-modal-title" className="text-base font-semibold text-slate-900">
              {editingRecord
                ? `Edit ${config.label} (${editingRecord.recordNumber})`
                : `New ${config.label}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{config.fullTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {moduleKey === 'pcr' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Customer Name" required>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Apex Manufacturing"
                    className={inputCls}
                  />
                </Field>
                <Field label="Product Model" required>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={productModel}
                    onChange={(e) => setProductModel(e.target.value)}
                    placeholder="e.g. HX-4800 Servo Drive"
                    className={inputCls}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Serial Number (Alphanumeric / - / _)" required>
                  <input
                    type="text"
                    required
                    maxLength={64}
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="e.g. SN-HX48-9021"
                    className={`${inputCls} font-mono`}
                  />
                </Field>
                <Field label="Severity" required>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                    className={inputCls}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </Field>
              </div>
              <Field label="Issue Summary" required>
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={issueSummary}
                  onChange={(e) => setIssueSummary(e.target.value)}
                  placeholder="Describe the reported failure symptoms, operating conditions, and error codes..."
                  className={inputCls}
                />
              </Field>
            </>
          )}

          {moduleKey === 'logsheet' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Technician Name" required>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={technicianName}
                    onChange={(e) => setTechnicianName(e.target.value)}
                    placeholder="e.g. Rajkumar"
                    className={inputCls}
                  />
                </Field>
                <Field label="Equipment Serial" required>
                  <input
                    type="text"
                    required
                    maxLength={64}
                    value={equipmentSerial}
                    onChange={(e) => setEquipmentSerial(e.target.value)}
                    placeholder="e.g. SN-HX48-9021"
                    className={`${inputCls} font-mono`}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Linked PCR Reference (Optional)">
                  <input
                    type="text"
                    list="pcr-ref-list"
                    maxLength={32}
                    value={pcrRef}
                    onChange={(e) => setPcrRef(e.target.value)}
                    placeholder="e.g. PCR-2612-101"
                    className={`${inputCls} font-mono`}
                  />
                  <datalist id="pcr-ref-list">
                    {pcrs.map((p) => (
                      <option key={p.id} value={p.recordNumber}>
                        {p.customerName}
                      </option>
                    ))}
                  </datalist>
                </Field>
                <Field label="Hours Logged" required>
                  <input
                    type="number"
                    required
                    step="0.5"
                    min="0"
                    max="100000"
                    value={hoursLogged}
                    onChange={(e) => setHoursLogged(e.target.value)}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </Field>
              </div>
              <Field label="Inspection & Diagnostic Notes" required>
                <textarea
                  required
                  rows={3}
                  maxLength={1000}
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder="Record bench diagnostics, test measurements, and findings..."
                  className={inputCls}
                />
              </Field>
            </>
          )}

          {moduleKey === 'claim' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Claimant / Account Name" required>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={claimantName}
                    onChange={(e) => setClaimantName(e.target.value)}
                    placeholder="e.g. Apex Precision Manufacturing"
                    className={inputCls}
                  />
                </Field>
                <Field label="Product Model" required>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={productModel}
                    onChange={(e) => setProductModel(e.target.value)}
                    placeholder="e.g. HX-4800 Servo Drive"
                    className={inputCls}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Serial Number" required>
                  <input
                    type="text"
                    required
                    maxLength={64}
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="SN-HX48-9021"
                    className={`${inputCls} font-mono`}
                  />
                </Field>
                <Field label="Fault Code" required>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={faultCode}
                    onChange={(e) => setFaultCode(e.target.value)}
                    placeholder="FLT-IGBT-042"
                    className={`${inputCls} font-mono`}
                  />
                </Field>
                <Field label="Claim Amount (USD)" required>
                  <input
                    type="number"
                    required
                    step="0.01"
                    min="0"
                    max="10000000"
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(e.target.value)}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Linked PCR Reference (Optional)">
                  <input
                    type="text"
                    list="claim-pcr-list"
                    maxLength={32}
                    value={pcrRef}
                    onChange={(e) => setPcrRef(e.target.value)}
                    placeholder="e.g. PCR-2612-101"
                    className={`${inputCls} font-mono`}
                  />
                  <datalist id="claim-pcr-list">
                    {pcrs.map((p) => (
                      <option key={p.id} value={p.recordNumber}>
                        {p.customerName}
                      </option>
                    ))}
                  </datalist>
                </Field>
                <Field label="Linked Logsheet Reference (Optional)">
                  <input
                    type="text"
                    list="claim-log-list"
                    maxLength={32}
                    value={logsheetRef}
                    onChange={(e) => setLogsheetRef(e.target.value)}
                    placeholder="e.g. LOG-2612-201"
                    className={`${inputCls} font-mono`}
                  />
                  <datalist id="claim-log-list">
                    {logsheets.map((l) => (
                      <option key={l.id} value={l.recordNumber}>
                        {l.technicianName}
                      </option>
                    ))}
                  </datalist>
                </Field>
              </div>
            </>
          )}

          {moduleKey === 'wcrPart' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Part Code" required>
                  <input
                    type="text"
                    required
                    maxLength={48}
                    value={partCode}
                    onChange={(e) => setPartCode(e.target.value)}
                    placeholder="e.g. PRT-IGBT-480"
                    className={`${inputCls} font-mono`}
                  />
                </Field>
                <Field label="Part Name" required>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={partName}
                    onChange={(e) => setPartName(e.target.value)}
                    placeholder="e.g. IGBT Power Driver Assembly"
                    className={inputCls}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Quantity" required>
                  <input
                    type="number"
                    required
                    min="1"
                    max="100000"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </Field>
                <Field label="Condition" required>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as PartCondition)}
                    className={inputCls}
                  >
                    <option value="Defective">Defective</option>
                    <option value="Replaced">Replaced</option>
                    <option value="Refurbished">Refurbished</option>
                    <option value="Scrap">Scrap</option>
                  </select>
                </Field>
                <Field label="Warehouse Bin" required>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={warehouseLocation}
                    onChange={(e) => setWarehouseLocation(e.target.value)}
                    placeholder="WH-B2-RACK04"
                    className={`${inputCls} font-mono`}
                  />
                </Field>
              </div>
              <Field label="Linked Claim Reference (Optional)">
                <input
                  type="text"
                  list="wcr-claim-list"
                  maxLength={32}
                  value={claimRef}
                  onChange={(e) => setClaimRef(e.target.value)}
                  placeholder="e.g. CLM-2612-301"
                  className={`${inputCls} font-mono`}
                />
                <datalist id="wcr-claim-list">
                  {claims.map((c) => (
                    <option key={c.id} value={c.recordNumber}>
                      {c.claimantName}
                    </option>
                  ))}
                </datalist>
              </Field>
            </>
          )}

          {moduleKey === 'deliveryChalan' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Recipient / Service Center" required>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Apex Service Hub"
                    className={inputCls}
                  />
                </Field>
                <Field label="Destination City" required>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={destinationCity}
                    onChange={(e) => setDestinationCity(e.target.value)}
                    placeholder="e.g. Pune"
                    className={inputCls}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Carrier Name" required>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={carrierName}
                    onChange={(e) => setCarrierName(e.target.value)}
                    placeholder="e.g. BlueDart Industrial"
                    className={inputCls}
                  />
                </Field>
                <Field label="Tracking Number" required>
                  <input
                    type="text"
                    required
                    maxLength={64}
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. BDX-482910"
                    className={`${inputCls} font-mono`}
                  />
                </Field>
                <Field label="Dispatch Date" required>
                  <input
                    type="date"
                    required
                    value={dispatchDate}
                    onChange={(e) => setDispatchDate(e.target.value)}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <Field label="Parts Description / Summary" required>
                    <input
                      type="text"
                      required
                      maxLength={200}
                      value={partSummary}
                      onChange={(e) => setPartSummary(e.target.value)}
                      placeholder="e.g. 2x IGBT Power Driver Assembly Rev-C"
                      className={inputCls}
                    />
                  </Field>
                </div>
                <Field label="Quantity" required>
                  <input
                    type="number"
                    required
                    min="1"
                    max="100000"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Linked WCR Part Reference (Optional)">
                  <input
                    type="text"
                    list="dc-wcr-list"
                    maxLength={32}
                    value={wcrPartRef}
                    onChange={(e) => setWcrPartRef(e.target.value)}
                    placeholder="e.g. WCR-2612-401"
                    className={`${inputCls} font-mono`}
                  />
                  <datalist id="dc-wcr-list">
                    {wcrParts.map((w) => (
                      <option key={w.id} value={w.recordNumber}>
                        {w.partName}
                      </option>
                    ))}
                  </datalist>
                </Field>
                {editingRecord && (
                  <Field label="Logistics Status">
                    <select
                      value={chalanStatus}
                      onChange={(e) =>
                        setChalanStatus(e.target.value as 'Pending' | 'Dispatched')
                      }
                      className={inputCls}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Dispatched">Dispatched</option>
                    </select>
                  </Field>
                )}
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Saving...'
                : editingRecord
                  ? 'Save Changes'
                  : `Create ${config.label}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors';

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-slate-700 mb-1.5">
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
      </span>
      {children}
    </label>
  );
}
