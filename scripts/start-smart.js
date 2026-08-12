'use strict';
const net=require('net');
const http=require('http');
const {spawn,exec}=require('child_process');
const path=require('path');
const ROOT=path.resolve(__dirname,'..');

function checkExisting(port){return new Promise(resolve=>{const req=http.get({host:'127.0.0.1',port,path:'/api/public-data',timeout:700},res=>{let raw='';res.on('data',c=>raw+=c);res.on('end',()=>{try{const j=JSON.parse(raw);resolve(res.statusCode===200&&j?.settings?.businessName?true:false)}catch{resolve(false)}})});req.on('timeout',()=>{req.destroy();resolve(false)});req.on('error',()=>resolve(false))})}
function free(port){return new Promise(resolve=>{const s=net.createServer();s.once('error',()=>resolve(false));s.once('listening',()=>s.close(()=>resolve(true)));s.listen(port,'127.0.0.1')})}
function openBrowser(url){if(process.platform==='win32')exec(`start "" "${url}"`);else if(process.platform==='darwin')exec(`open "${url}"`);else exec(`xdg-open "${url}" >/dev/null 2>&1 || true`)}
(async()=>{
  if(await checkExisting(4173)){console.log('Pichanga SJL ya está ejecutándose.');console.log('Web: http://127.0.0.1:4173');openBrowser('http://127.0.0.1:4173');return;}
  let port=4173;while(port<=4190 && !(await free(port)))port++;
  if(port>4190){console.error('No se encontró un puerto libre entre 4173 y 4190.');process.exit(1)}
  console.log('Iniciando Pichanga SJL...');console.log(`Web: http://127.0.0.1:${port}`);console.log(`Panel privado: http://127.0.0.1:${port}/gestion-privada`);
  const child=spawn(process.execPath,['--no-warnings','server.js'],{cwd:ROOT,stdio:'inherit',env:{...process.env,PORT:String(port)}});
  setTimeout(()=>openBrowser(`http://127.0.0.1:${port}`),700);
  child.on('exit',code=>process.exitCode=code??0);
})().catch(e=>{console.error(e);process.exit(1)});
