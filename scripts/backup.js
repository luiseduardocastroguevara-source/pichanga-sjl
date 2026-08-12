'use strict';
const fs=require('fs');const path=require('path');const {db,DB_FILE}=require('../lib/database');
const dir=path.join(__dirname,'..','backups');fs.mkdirSync(dir,{recursive:true});db.exec('PRAGMA wal_checkpoint(FULL)');const name=`pichanga-backup-${new Date().toISOString().replace(/[:.]/g,'-')}.sqlite`;const target=path.join(dir,name);fs.copyFileSync(DB_FILE,target);try{fs.chmodSync(target,0o600)}catch{}console.log(`Backup creado: ${target}`);
