import re
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / 'js' / '3d'
OUT = SRC / 'bundle.js'
ORDER = ['util', 'controls', 'fx', 'world', 'match', 'tancuri', 'curse3d', 'app']

IMPORT_ALL = re.compile(r"^import \* as (\w+) from '([^']+)';\s*$", re.M)
IMPORT_SOME = re.compile(r"^import \{([^}]*)\} from '([^']+)';\s*$", re.M)
EXPORT_FROM = re.compile(r"^export \{[^}]*\} from '[^']+';\s*$", re.M)
EXPORT_LIST = re.compile(r"^export \{([^}]*)\};\s*$", re.M)
EXPORT_DECL = re.compile(r"^export (function|class|const|let) (\w+)", re.M)


def key(spec):
    if spec == 'three':
        return 'three'
    if spec.endswith('three.core.js'):
        return 'core'
    return Path(spec).stem


def names(body):
    pairs = []
    for part in body.split(','):
        part = part.strip()
        if not part:
            continue
        if ' as ' in part:
            a, b = [x.strip() for x in part.split(' as ')]
        else:
            a = b = part
        pairs.append((a, b))
    return pairs


def convert(code):
    exported = []
    code = IMPORT_ALL.sub(lambda m: "const %s = __m['%s'];" % (m.group(1), key(m.group(2))), code)
    code = IMPORT_SOME.sub(lambda m: "const { %s } = __m['%s'];" % (
        ', '.join(a if a == b else a + ': ' + b for a, b in names(m.group(1))), key(m.group(2))), code)
    code = EXPORT_FROM.sub('', code)

    def export_list(m):
        exported.extend(names(m.group(1)))
        return ''

    code = EXPORT_LIST.sub(export_list, code)

    def export_decl(m):
        exported.append((m.group(2), m.group(2)))
        return m.group(1) + ' ' + m.group(2)

    code = EXPORT_DECL.sub(export_decl, code)
    ret = ', '.join(b if a == b else b + ': ' + a for a, b in exported)
    return "(function () {\n'use strict';\n" + code + "\nreturn { " + ret + " };\n})()"


parts = ['/* Fișier generat de build3d.py din js/3d și lib/. Nu îl edita direct. */', '(function () {', 'const __m = {};']
parts.append("__m['core'] = " + convert((ROOT / 'lib' / 'three.core.js').read_text(encoding='utf-8')) + ';')
parts.append("__m['three'] = Object.assign({}, __m['core'], " + convert((ROOT / 'lib' / 'three.module.js').read_text(encoding='utf-8')) + ');')
for name in ORDER:
    parts.append("__m['%s'] = %s;" % (name, convert((SRC / (name + '.js')).read_text(encoding='utf-8'))))
parts.append('})();')
OUT.write_text('\n'.join(parts) + '\n', encoding='utf-8')
print('scris', OUT, round(OUT.stat().st_size / 1024), 'KB')
