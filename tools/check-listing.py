#!/usr/bin/env python3
"""Revisa las descripciones largas de docs/FICHA-CWS.md contra la política de spam
de la Chrome Web Store: sin listas de dominios y ninguna palabra clave 5 veces o más.
   python3 tools/check-listing.py
"""
import re, sys
from pathlib import Path

ficha = (Path(__file__).resolve().parent.parent / 'docs' / 'FICHA-CWS.md').read_text(encoding='utf-8')
KEYWORDS = ['Google', 'IA', 'AI', 'anuncios', 'ads', 'anúncios', 'Chrome', 'extensión', 'extension', 'extensão', 'fuentes', 'sources', 'fontes']
LIMIT = 4
ok = True
for label in ['Descripción larga', 'Long description', 'Descrição longa', 'Descrição longa (Portugal)']:
    m = re.search(r'\*\*' + re.escape(label) + r'\*\*\s*```\n(.*?)```', ficha, re.S)
    if not m:
        print(f'⚠️  No encontré «{label}»'); ok = False; continue
    text = m.group(1)
    problems = []
    domains = re.findall(r'\b[a-z0-9-]+\.(?:com|es|co|cl|pe|br|pt|mx|ar|org|net)(?:\.[a-z]{2})?\b', text.lower())
    domains = [d for d in domains if 'stripe.com' not in d]
    if domains:
        problems.append('dominios: ' + ', '.join(sorted(set(domains))))
    for kw in KEYWORDS:
        n = len(re.findall(r'(?<![\w-])' + re.escape(kw) + r'(?![\w])', text))
        if n > LIMIT:
            problems.append(f'«{kw}» aparece {n} veces (máximo {LIMIT})')
    words = len(text.split())
    if problems:
        ok = False
        print(f'❌ {label} ({words} palabras):'); [print('   -', p) for p in problems]
    else:
        print(f'✅ {label} ({words} palabras): sin dominios y sin palabras repetidas de más')
sys.exit(0 if ok else 1)
