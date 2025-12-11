const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(process.env.APPDATA, 'diario-do-trader', 'diario_dev.db');
const db = new sqlite3.Database(DB_PATH);

db.get("SELECT COUNT(*) as count FROM trades", (err, row) => {
    if(err) console.error(err);
    else console.log(`📊 Total de trades no banco: ${row.count}`);
    db.close();
});
