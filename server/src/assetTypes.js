/** Asset type catalogue. Asset ID format: {prefix}-{4+ digit sequence}, e.g. COM-DL-0528 */
const ASSET_TYPES = {
  CPU: { prefix: 'COM-DL', name: 'CPU' },
  MONITOR: { prefix: 'COM-MD', name: 'Monitor' },
  KEYBOARD: { prefix: 'COM-KEY', name: 'Keyboard' },
  MOUSE: { prefix: 'COM-MO', name: 'Mouse' },
  HEADSET: { prefix: 'COM-HD', name: 'Headset' },
};

const TYPE_KEYS = Object.keys(ASSET_TYPES);
const STATUSES = ['New', 'Up Running', 'Broken', 'Repaired', 'Replaced'];

const formatAssetCode = (type, seq) =>
  `${ASSET_TYPES[type].prefix}-${String(seq).padStart(4, '0')}`;

/** Parse "COM-KEY-0042" -> { type: 'KEYBOARD', seq: 42 } or null when invalid. */
function parseAssetCode(code) {
  const m = /^(COM-[A-Z]+)-(\d{4,})$/.exec(String(code || '').trim().toUpperCase());
  if (!m) return null;
  const type = TYPE_KEYS.find((k) => ASSET_TYPES[k].prefix === m[1]);
  return type ? { type, seq: parseInt(m[2], 10) } : null;
}

/** Suffix appended to unique codes on soft-delete so the code can be reused. */
const softDeleteSuffix = () => `_DEL_${Date.now()}`;

module.exports = { ASSET_TYPES, TYPE_KEYS, STATUSES, formatAssetCode, parseAssetCode, softDeleteSuffix };
