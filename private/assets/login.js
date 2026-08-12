'use strict';
const $=s=>document.querySelector(s);
$('#loginForm').addEventListener('submit',async e=>{
  e.preventDefault(); const btn=$('#loginBtn'),alert=$('#loginAlert'); alert.classList.add('hidden'); btn.disabled=true; btn.textContent='Verificando...';
  try{
    const res=await fetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('#username').value.trim(),password:$('#password').value})});
    const body=await res.json().catch(()=>({})); if(!res.ok)throw new Error(body.error||'No se pudo iniciar sesión.');
    location.replace('/gestion-privada/panel');
  }catch(err){alert.textContent=err.message;alert.classList.remove('hidden');}finally{btn.disabled=false;btn.textContent='Ingresar de forma segura';}
});
