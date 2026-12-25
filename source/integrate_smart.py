"""Add C.I.P Smart to generated HTML. Fail closed if upstream anchors change."""
from pathlib import Path
import re

def integrate_smart(html):
    src = Path(__file__).parent / 'src'
    js = (src / 'smart.js').read_text(encoding='utf-8')
    css = (src / 'smart.css').read_text(encoding='utf-8')
    assert '</script' not in js.lower()
    def replace_once(a, b):
        nonlocal html
        assert html.count(a) == 1, ('C.I.P Smart: unexpected build anchor', a[:90])
        html = html.replace(a, b, 1)
    replace_once('<section id="v-home" hidden>','<section id="v-smart" hidden aria-label="יועץ עסקי"></section>\n  <section id="v-home" hidden>\n    <button class="btn primary" id="hmSmart" type="button">C.I.P Smart — יועץ עסקי</button>')
    replace_once('<button class="btn sm" id="bAdvisor" type="button">יועץ המערכת</button>','<button class="btn sm" id="bAdvisor" type="button">יועץ המערכת</button>\n          <button class="btn sm" id="bSmart" type="button">C.I.P Smart — יועץ עסקי</button>')
    replace_once("var VIEWS = ['home', 'tasks', 'clients', 'quote', 'debts', 'projects', 'tithe', 'pricelist', 'wk'];","var VIEWS = ['home', 'tasks', 'clients', 'quote', 'debts', 'projects', 'tithe', 'pricelist', 'wk', 'smart'];")
    replace_once("    $('#v-home').hidden = v !== 'home';", "    $('#v-smart').hidden = v !== 'smart';\n    if (v !== 'smart' && typeof SMART !== 'undefined' && SMART) smartClear();\n    $('#v-home').hidden = v !== 'home';")
    replace_once("    if (v === 'wk') { try { wkRender(); } catch (e) {} }","    if (v === 'wk') { try { wkRender(); } catch (e) {} }\n    if (v === 'smart' && typeof SMART !== 'undefined' && SMART) smartSafeRender();")
    replace_once("  function renderAll(){", js+"\n  function renderAll(){")
    replace_once("renderDebts(); renderProjects(); renderTithe(); updBack();\n  }", "renderDebts(); renderProjects(); renderTithe(); updBack();\n    if (UI.view === 'smart' && typeof SMART !== 'undefined' && SMART) smartSafeRender();\n  }")
    replace_once("bAdvisor: { ic: 'list' },","bAdvisor: { ic: 'list' }, bSmart: { ic: 'list' },")
    replace_once("['bAsk', 'bAdvisor', 'bAKey']", "['bAsk', 'bAdvisor', 'bSmart', 'bAKey']")
    # Existing style blocks are kept unchanged; the new styles are scoped.
    html = html.replace('</head>', '<style>\n'+css+'\n</style></head>', 1)
    return html

if __name__ == '__main__':
    import sys
    from datetime import datetime, timezone
    original = Path(sys.argv[1]).read_text(encoding='utf-8')
    result = integrate_smart(original)
    result, n = re.subn(r'(window\.CIP_BUILD=")[^"]+(")', lambda m: m[1]+datetime.now(timezone.utc).strftime('%y%m%d-%H%M')+'-smart'+m[2], result, count=1)
    assert n == 1
    Path(sys.argv[2]).write_text(result, encoding='utf-8')
