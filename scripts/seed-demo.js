'use strict';
const fs=require('fs');const path=require('path');const {spawnSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..'),db=path.join(ROOT,'data','pichanga.sqlite'),seed=path.join(ROOT,'examples','demo-data.json');
for(const suffix of ['', '-wal','-shm']){const f=db+suffix;if(fs.existsSync(f)){console.error('Ya existe una base de datos. Para evitar pérdida de información, no se cargó el demo.');process.exit(1)}}
const r=spawnSync(process.execPath,['--no-warnings','-e',"require('./lib/database').db.close()"],{cwd:ROOT,stdio:'inherit',env:{...process.env,SQLITE_FILE:db,LEGACY_DATA_FILE:seed}});
process.exit(r.status??1);
