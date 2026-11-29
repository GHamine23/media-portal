#!/usr/bin/env python3
"""يبني docs/muaysha/index.html من muaysha/web، ويضع فيه رابط الخادم من muaysha/api_url.txt."""
from pathlib import Path
R = Path(__file__).resolve().parents[2]
W = R / 'muaysha' / 'web'
api = (R / 'muaysha' / 'api_url.txt')
api = api.read_text().strip() if api.exists() else ''
html = (W / 'shell.html').read_text()
html = html.replace('/*CSS*/', (W / 'base.css').read_text() + (W / 'extra.css').read_text())
html = html.replace('/*JS*/', (W / 'app.js').read_text()).replace('/*API*/', api)
out = R / 'docs' / 'muaysha' / 'index.html'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html)
print('built', out, 'api' if api else 'demo')
