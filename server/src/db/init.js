const fs = require('fs');
const path = require('path');
const db = require('../db');

async function initSchema() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await db.query(sql);
}

module.exports = { initSchema };

if (require.main === module) {
  initSchema()
    .then(() => {
      console.log('Schema initialised.');
      return db.close();
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
