/**
 * Pure audit scan classification (no DB access) so it is easy to unit test.
 *
 * @param {object|null} asset            active asset row joined with its location_id, or null if unknown
 * @param {number} sessionLocationId     location the audit session belongs to
 * @param {boolean} alreadyScanned       true when this code was already scanned in the session
 * @returns {'MATCHED'|'UNKNOWN'|'MISMATCH_LOC'|'DUPLICATE'}
 */
function classifyScan(asset, sessionLocationId, alreadyScanned) {
  if (alreadyScanned) return 'DUPLICATE';
  if (!asset) return 'UNKNOWN';
  return asset.location_id === sessionLocationId ? 'MATCHED' : 'MISMATCH_LOC';
}

module.exports = { classifyScan };
