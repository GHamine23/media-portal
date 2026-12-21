#!/usr/bin/env python3
"""يبني muaysha/server/index.html (قالب Apps Script) من muaysha/web، والخطوط مضمّنة فيه.
   ويبني أيضًا نسخة اختبار محلية في /tmp/muaysha-test.html تعمل مع Code.gs داخل المتصفح."""
from pathlib import Path
import base64, sys
R = Path(__file__).resolve().parents[2]
W = R / 'muaysha' / 'web'
css = (W / 'base.css').read_text() + (W / 'extra.css').read_text()
for w, f in [('400', 'hc-400'), ('500', 'hc-500'), ('700', 'hc-700'), ('900', 'hc-900')]:
    b = base64.b64encode((W / 'fonts' / f'{f}.woff2').read_bytes()).decode()
    css = css.replace(f'url(fonts/{f}.woff2)', f'url(data:font/woff2;base64,{b})')
js = (W / 'app.js').read_text()
assert '<?' not in js and '<?' not in css, 'قالب Apps Script لا يقبل هذه العلامة'
html = (W / 'shell.html').read_text().replace('/*CSS*/', css).replace('/*JS*/', js)
(R / 'muaysha' / 'server' / 'index.html').write_text(html.replace('/*KEY*/', '<?= K ?>').replace('/*DO*/', '<?= D ?>'))
print('built server/index.html', len(html) // 1024, 'KB')
