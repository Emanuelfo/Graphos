"""Robô de verificação das fases guiadas (licao.html): resolve cada etapa pela interface e confere a conclusão.
Uso: python3 qa/licoes-check.py [fase ...]   (servidor em http://localhost:8123, ex.: python3 -m http.server 8123)"""
import json, sys, subprocess
from playwright.sync_api import sync_playwright
BASE = "http://localhost:8123"
P = json.loads(subprocess.check_output(["node", "-e", """
const vm=require('vm'),fs=require('fs');const c=vm.createContext({console});c.globalThis=c;vm.runInContext(fs.readFileSync('js/jornada.js','utf8'),c);
console.log(JSON.stringify(c.GraphosJornada.PHASES.map(p=>({id:p.id,page:p.page}))))"""]))
IDS = [p["id"] for p in P]
LIC = [p["id"] for p in P if p["page"] == "licao"]

def seed(t):
    ids = IDS[:IDS.index(t)]
    return json.dumps({"v": 3, "prog": {}, "done": {i: {"at": 1, "legacy": False} for i in ids}, "bonus": {}, "keep": {}, "ach": {}, "reviews": {}, "legacy": False, "mig": False})

JS_STAGE = """() => { const T = Graphos.licaoTest, e = T.E[T.i], c = T.mk(e); const N = Graphos.guarini; const D = (x) => typeof x === 'function' ? x(c) : x;
  const out = { t: e.t, i: T.i, n: T.E.length };
  if (e.t === 'escolha') out.certa = D(e.certa), out.nops = D(e.opcoes).length;
  if (e.t === 'numero') out.valor = D(e.valor);
  if (e.t === 'marcar') out.alvo = D(e.alvo), out.qualquer = !!e.qualquer;
  if (e.t === 'ligar') out.alvo = D(e.alvo).map(x => x.slice().sort().join('|'));
  if (e.t === 'jogar') { out.flags = { livre: e.livre, pontos: e.pontos, diferente: e.diferente, difereDe: e.difereDe, limite: e.limite }; out.cfg = c.cfg; out.moves = c.sol.moves;
     const g = c.g; const leg = N.legalMoves(g, {W: c.cfg.W, B: c.cfg.B}, c.cfg); out.first = leg.map(m => m); }
  if (e.t === 'julgar') { const it = e.itens(c); out.itens = it.map(x => { const p = N.play(c.cfg, x.moves, c.g); return p.bad ? {k:1, err:p.bad.i+1} : {k: p.solved?0:2}; }); }
  if (e.t === 'texto') out.min = e.min || 40;
  return out; }"""

def moves_alt(pg, cfgjs):
    # primeiro movimento diferente da referência e solução a partir dele
    return pg.evaluate("""() => { const T = Graphos.licaoTest, e = T.E[T.i], c = T.mk(e), N = Graphos.guarini; const ref = c.sol.moves[0];
      const st0 = {W: c.cfg.W, B: c.cfg.B};
      for (const m of N.legalMoves(c.g, st0, c.cfg)) { if (m.f === ref.f && m.t === ref.t) continue; const s1 = N.apply(st0, m);
        const r = N.solveFrom(c.cfg, s1); if (r.status === 'ok') return [m, ...r.moves]; } return null; }""")

def click(pg, id):
    pg.locator(f'#bsvg [data-id="{id}"]').first.dispatch_event('click')

def play(pg, moves):
    for m in moves:
        click(pg, m['f']); click(pg, m['t'])

def solve_stage(pg, s, phase):
    t = s['t']
    if t == 'escolha':
        if s['certa'] == 'qualquer': pg.locator('.lic-opts .choice').first.click(); return
        # tenta errado primeiro (se houver), depois o certo
        if s['nops'] > 1:
            wrong = 0 if s['certa'] != 0 else 1
            pg.locator('.lic-opts .choice').nth(wrong).click()
            assert 'Ainda não' in pg.inner_text('#fb'), 'resposta errada deveria ser recusada'
        pg.locator('.lic-opts .choice').nth(s['certa']).click()
    elif t == 'numero':
        pg.fill('#lic-in', str(s['valor'] + 1)); pg.click('#lic-ver'); assert 'Ainda não' in pg.inner_text('#fb')
        pg.fill('#lic-in', str(s['valor'])); pg.click('#lic-ver')
    elif t == 'marcar':
        for v in s['alvo']:
            click(pg, v)
            if s['qualquer']: break
        if not s['qualquer']: pg.click('#lic-ver')
    elif t == 'ligar':
        for k in s['alvo']:
            a, b = k.split('|'); click(pg, a); click(pg, b)
        pg.click('#lic-ver')
    elif t == 'texto':
        pg.fill('#lic-t', 'x' * (s['min'] + 2)); pg.click('#lic-send')
    elif t == 'julgar':
        for k, it in enumerate(s['itens']):
            pg.select_option(f'[data-ans="{k}"]', str(it['k']))
            if it['k'] == 1: pg.fill(f'[data-err="{k}"]', str(it['err']))
        pg.click('#lic-ver')
    elif t == 'jogar':
        f = s['flags']
        if f.get('livre'):
            # alterna cores: movimentos legais quaisquer, 6+ e duas cores
            for _ in range(8):
                m = pg.evaluate("""() => { return null }""")
            mv = pg.evaluate("""() => { const T = Graphos.licaoTest, e = T.E[T.i], c = T.mk(e), N = Graphos.guarini; let st = {W: [...c.cfg.W], B: [...c.cfg.B]}; const out = []; let col = 'W';
                for (let k = 0; k < 8; k++) { const l = N.legalMoves(c.g, st, c.cfg).filter(m => m.c === col); const m = l[0] || N.legalMoves(c.g, st, c.cfg)[0]; out.push(m); st = N.apply(st, m); col = col === 'W' ? 'B' : 'W'; } return out; }""")
            play(pg, mv)
        elif f.get('diferente') or f.get('difereDe') is not None:
            if f.get('difereDe') is not None:
                alt = moves_alt(pg, None)
            else:
                alt = moves_alt(pg, None)
            play(pg, alt)
        else:
            play(pg, s['moves'])
    else:
        raise Exception('tipo sem robô: ' + t)

def montar_stage(pg, phase, si):
    """Etapas de montagem: configuradas pela interface por fase."""
    def cell(x): click(pg, x)
    if phase == '6.8':
        pg.select_option('#lc', '4'); pg.select_option('#lr', '3')
        pg.click('[data-tool="W"]'); [cell(x) for x in ('A1', 'A4')]
        pg.click('[data-tool="B"]'); [cell(x) for x in ('C1', 'C4')]
        pg.click('#lic-calc')
    elif phase == '7.2':
        for k in ('A1|B3', 'A1|C2'): pg.locator(f'[data-edge="{k}"]').first.dispatch_event('click') if False else pg.evaluate("(k)=>document.querySelector('[data-edge=\"'+k+'\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))", k) if False else None
        pg.click('[data-tool="aresta"]')
        for k in ('A1|B3', 'A1|C2'):
            pg.evaluate("(k)=>document.querySelector('[data-edge=\"'+k+'\"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))", k)
        pg.click('#lic-calc')
    elif phase == '7.8':
        pg.check('input[name="pv"][value="ok"]'); pg.click('[data-tool="casa"]'); cell('B2'); pg.click('#lic-calc')
    elif phase == '8.7':
        pg.click('#lic-calc')
    else:
        raise Exception('montar sem robô em ' + phase)

def run(pw, targets):
    b = pw.chromium.launch(); bad = []
    for t in targets:
        ctx = b.new_context(viewport={'width': 390, 'height': 844}); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.add_init_script("localStorage.setItem('graphos.jornada', %s)" % json.dumps(seed(t)))
        try:
            pg.goto(f'{BASE}/licao.html?fase={t}'); pg.wait_for_selector('#lic-next')
            n = pg.evaluate('Graphos.licaoTest.E.length')
            for k in range(n):
                s = pg.evaluate(JS_STAGE)
                assert s['i'] == k
                if s['t'] == 'montar': montar_stage(pg, t, k)
                else: solve_stage(pg, s, t)
                assert pg.evaluate('Graphos.licaoTest.ok[Graphos.licaoTest.i]'), f"etapa {k+1} ({s['t']}) não concluiu: {pg.inner_text('#fb')[:160]}"
                if k < n - 1: pg.click('#lic-next')
            done = pg.evaluate(f"Graphos.jornada.isDone('{t}')")
            assert done, 'fase não concluída na jornada'
            nxt = IDS[IDS.index(t) + 1] if IDS.index(t) + 1 < len(IDS) else None
            if nxt: assert pg.evaluate(f"Graphos.jornada.status('{nxt}')") == 'available', 'a próxima fase não foi liberada'
            assert not errs, errs[:2]
            print('OK ', t, f'({n} etapas)')
        except Exception as ex:
            print('FALHA', t, '->', str(ex)[:300]); bad.append(t)
            try: pg.screenshot(path=f'/tmp/falha-{t}.png')
            except Exception: pass
        ctx.close()
    b.close(); return bad

if __name__ == '__main__':
    targets = sys.argv[1:] or LIC
    with sync_playwright() as pw: bad = run(pw, targets)
    print('\nResultado:', 'todas as fases guiadas passaram' if not bad else 'falharam: ' + ', '.join(bad)); sys.exit(1 if bad else 0)
