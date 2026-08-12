import json, os, shutil, socket, subprocess, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
TMP=Path(tempfile.mkdtemp(prefix='pichanga-ui-'))
legacy=TMP/'legacy.json'; db=TMP/'ui.sqlite'; admin=TMP/'admin.json'
shutil.copy(ROOT/'examples'/'demo-data.json',legacy); shutil.copy(ROOT/'data'/'admin.json',admin)
PORT='4291'; BASE=f'http://127.0.0.1:{PORT}'
env=os.environ.copy(); env.update({'PORT':PORT,'SQLITE_FILE':str(db),'LEGACY_DATA_FILE':str(legacy),'ADMIN_FILE':str(admin)})
proc=subprocess.Popen(['node','--no-warnings','server.js'],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)

def wait_server():
    import urllib.request
    for _ in range(60):
        try:
            with urllib.request.urlopen(BASE+'/api/public-data',timeout=.3) as r:
                if r.status==200:return
        except Exception: time.sleep(.1)
    raise RuntimeError('server did not start')

def check(name,cond):
    print(('PASS' if cond else 'FAIL'),name)
    if not cond: raise AssertionError(name)

try:
    wait_server()
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':1440,'height':900})
        errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(BASE,wait_until='networkidle')
        check('UI pública desktop carga',page.locator('#matchGrid .match-card').count()>=3 and page.locator('#rankBody tr').count()>=1)
        check('UI pública sin errores JS',not errors)
        check('UI pública desktop sin overflow horizontal',page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 2'))
        page.locator('#loginBtn').click(); check('Modal login abre',page.locator('#authModal').evaluate("e=>e.classList.contains('open')"))
        page.locator('[data-auth-tab="register"]').click(); page.fill('#accountFullName','UI Test Player'); page.fill('#accountNickname','UITest'); page.fill('#accountPhone','923456781'); page.select_option('#accountPosition','Delantero'); page.fill('#accountPin','ClaveUITest#123'); page.check('#accountTerms'); page.click('#phoneRegisterSubmit'); page.wait_for_timeout(500)
        check('Registro desde UI inicia sesión',page.locator('#loginBtnText').inner_text()=='UITest')
        page.locator('#matchGrid .match-card .reserve').first.click(); check('Modal inscripción abre',page.locator('#registrationModal').evaluate("e=>e.classList.contains('open')")); page.check('#regTerms'); page.click('#regSubmit'); page.wait_for_timeout(500); check('Inscripción UI muestra éxito',page.locator('#successModal').evaluate("e=>e.classList.contains('open')"))
        page.locator('#successModal [data-close="successModal"]').last.click(); page.locator('#loginBtn').click(); check('Perfil muestra historial',page.locator('#profileView .history-row').count()>=1)

        mobile=browser.new_page(viewport={'width':390,'height':844}); mobile.goto(BASE,wait_until='networkidle'); check('UI pública móvil sin overflow horizontal',mobile.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 2')); mobile.click('#menuBtn'); check('Menú móvil abre',mobile.locator('#nav').evaluate("e=>e.classList.contains('open')"))

        adminp=browser.new_page(viewport={'width':1440,'height':900}); admin_errors=[]; adminp.on('pageerror',lambda e:admin_errors.append(str(e))); adminp.goto(BASE+'/gestion-privada',wait_until='networkidle'); adminp.fill('#username','edward'); adminp.fill('#password','EdwardSJL#2026'); adminp.click('button[type=submit]'); adminp.wait_for_url('**/gestion-privada/panel'); adminp.wait_for_load_state('networkidle'); check('Panel admin inicia sesión',adminp.locator('[data-section="dashboard"].active').count()==1); check('Panel admin sin errores JS',not admin_errors); check('Panel desktop sin overflow horizontal',adminp.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 2'))
        adminp.click('#adminNav button[data-view="matches"]'); check('Vista pichangas admin funciona',adminp.locator('[data-section="matches"].active #matchesBody tr').count()>=1); adminp.click('#newMatch'); check('Modal crear pichanga abre',adminp.locator('#editorModal').evaluate("e=>e.classList.contains('open')")); adminp.click('[data-close="editorModal"]')
        adminm=browser.new_page(viewport={'width':390,'height':844}); adminm.goto(BASE+'/gestion-privada',wait_until='networkidle'); adminm.fill('#username','edward'); adminm.fill('#password','EdwardSJL#2026'); adminm.click('button[type=submit]'); adminm.wait_for_url('**/gestion-privada/panel'); adminm.wait_for_load_state('networkidle'); check('Panel móvil sin overflow horizontal',adminm.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 2')); adminm.click('#mobileMenu'); check('Sidebar móvil abre',adminm.locator('#sidebar').evaluate("e=>e.classList.contains('open')"))
        browser.close()
    print('UI TESTS PASS')
finally:
    proc.terminate()
    try: proc.wait(timeout=2)
    except Exception: proc.kill()
    shutil.rmtree(TMP,ignore_errors=True)
