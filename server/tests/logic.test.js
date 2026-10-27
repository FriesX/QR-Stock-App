const { classifyScan } = require('../src/auditLogic');
const { parseAssetCode, formatAssetCode } = require('../src/assetTypes');

describe('classifyScan', () => {
  const asset = { id: 1, location_id: 2 };

  it('returns MATCHED when asset belongs to the session location', () => {
    expect(classifyScan(asset, 2, false)).toBe('MATCHED');
  });
  it('returns UNKNOWN when the asset is not in the database', () => {
    expect(classifyScan(null, 2, false)).toBe('UNKNOWN');
  });
  it('returns MISMATCH_LOC when the asset belongs to another floor', () => {
    expect(classifyScan(asset, 3, false)).toBe('MISMATCH_LOC');
  });
  it('returns DUPLICATE when the code was already scanned', () => {
    expect(classifyScan(asset, 2, true)).toBe('DUPLICATE');
    expect(classifyScan(null, 2, true)).toBe('DUPLICATE');
  });
});

describe('asset code helpers', () => {
  it('formats and parses codes per type', () => {
    expect(formatAssetCode('CPU', 528)).toBe('COM-DL-0528');
    expect(formatAssetCode('MONITOR', 115)).toBe('COM-MD-0115');
    expect(formatAssetCode('KEYBOARD', 7)).toBe('COM-KEY-0007');
    expect(parseAssetCode('com-mo-0042')).toEqual({ type: 'MOUSE', seq: 42 });
    expect(parseAssetCode('COM-HD-12345')).toEqual({ type: 'HEADSET', seq: 12345 });
  });
  it('rejects invalid codes', () => {
    expect(parseAssetCode('COM-XX-0001')).toBeNull();
    expect(parseAssetCode('COM-DL-1')).toBeNull();
    expect(parseAssetCode('COM-DL-0528_DEL_123')).toBeNull();
    expect(parseAssetCode('')).toBeNull();
  });
});
