'use strict';
const fs=require('fs');const path=require('path');const crypto=require('crypto');
const target=path.join(__dirname,'..','data','admin.json');
const username=process.argv[2];const password=process.argv[3];
if(!username||!password){console.log('Uso: node scripts/set-admin-password.js <usuario> <contraseña>');process.exit(1)}
if(username.length<3||username.length>60){console.error('El usuario debe tener entre 3 y 60 caracteres.');process.exit(1)}
if(password.length<12){console.error('La contraseña debe tener al menos 12 caracteres.');process.exit(1)}
const salt=crypto.randomBytes(24).toString('hex'),iterations=310000,hash=crypto.pbkdf2Sync(password,salt,iterations,32,'sha256').toString('hex');
fs.writeFileSync(target,JSON.stringify({username,salt,iterations,hash,demo:false,changedAt:new Date().toISOString()},null,2),{mode:0o600});console.log('Credenciales de administrador actualizadas.');
