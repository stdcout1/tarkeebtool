"""Print a tarkib narrative (Solving Tarkeeb style) for one view of an example.

It only reads labels already stored in the analysis and the registry; it adds no analysis.
Run:  python3 -I tools/narrate.py examples/ex08.json [--reading <label>]
"""
import json
import os
import sys

import yaml

HERE = os.path.dirname(os.path.abspath(__file__))
REG = os.path.join(HERE, '..', 'registry')


def load(name):
    with open(os.path.join(REG, name), encoding='utf-8') as f:
        return yaml.safe_load(f)


roles = {r['id']: r for r in load('roles.yaml')['roles']}
cxs = {c['id']: c for c in load('constructions.yaml')['constructions']}
classes = {c['id']: c for c in load('word_classes.yaml')['classes']}
facets = {f['id']: f for f in load('facets.yaml')['facets']}
quals = {q['id']: q for q in load('qualifiers.yaml')['qualifiers']}
# Particles are labelled but left out of join sentences, as in Solving Tarkeeb; إنّ-type particles stay in.
SILENT = {rid for rid in roles if (rid.startswith('role/harf_') or rid.startswith('role/adat_')) and rid != 'role/harf_nasikh'}


def facet_label(fid, vid):
    def find(vals):
        for v in vals or []:
            if v['id'] == vid:
                return v['ar']
            hit = find(v.get('children'))
            if hit:
                return hit
        return None
    return find(facets[fid]['values']) if fid in facets else None


def tarkib_label(term):
    """Prefer the label the tarkib tradition uses, when the registry records one."""
    for alt in term.get('alt') or []:
        if alt.get('school') == 'school/tarkib':
            return alt['ar']
    return term.get('ar', term.get('id'))


def main(path, reading_label=None):
    doc = json.load(open(path, encoding='utf-8'))
    nodes, segs, text = doc['nodes'], doc['segments'], doc['source']['text']
    pick = {}
    for rd in (doc.get('readings') or {}).values():
        if reading_label in (None, rd['label']):
            pick = rd['select']
            break

    def resolve(nid):
        n = nodes[nid]
        while n['kind'] == 'choice':
            alts = n['alternatives']
            chosen = next((a for a in alts if a['id'] == pick.get(n['id'])), alts[0])
            n = nodes[chosen['nodeId']]
        return n

    def word(n):
        if n['kind'] == 'leaf':
            s = segs[n['segmentId']]
            return text[s['span']['start']:s['span']['end']]
        if n['kind'] == 'implicit':
            return n.get('text', '∅')
        return None

    def pieces(n):
        if n['kind'] == 'leaf':
            return [(segs[n['segmentId']]['wordIndex'], word(n))]
        if n['kind'] == 'implicit':
            return [(None, f'({word(n)})')]
        out = []
        for e in n['children']:
            out += pieces(resolve(e['childId']))
        return out

    def surface(n):
        out, last = '', object()
        for wi, w in pieces(n):
            out += (w if wi is not None and wi == last else (' ' if out else '') + w)
            last = wi
        return out

    lines = []
    edge_quals = {}

    def visit(n, edge_role=None, parent_cx=None):
        if n['kind'] == 'leaf':
            cls = classes.get(n.get('wordClass'), {})
            role = tarkib_label(roles[edge_role]) if edge_role else ''
            if edge_quals.get(id(n)):
                role += ' (' + '، '.join(edge_quals[id(n)]) + ')'
            klass = cls.get('ar', '')
            label = role if not klass or klass == role or role.startswith(klass) else (klass if klass.startswith(role) else f'{role} ({klass})')
            lines.append(f'{word(n)} = {label}.')
            return
        if n['kind'] == 'implicit':
            role = tarkib_label(roles[edge_role]) if edge_role else ''
            if n['implicitKind'] in ('mustatir', 'contained'):
                lines.append(f'The pronoun inside the verb, which is “{word(n)}”, is the {role}.')
            else:
                lines.append(f'“{word(n)}” (implied) = {role}.')
            return
        kids = [(e['role'], resolve(e['childId'])) for e in n['children']]
        for e, (_, k) in zip(n['children'], kids):
            if e.get('qualifiers'):
                edge_quals[id(k)] = [quals[q]['ar'] for q in e['qualifiers'] if q in quals]
        for r, k in kids:
            visit(k, r, n['construction'])
        named = [tarkib_label(roles[r]) for r, _ in kids if r not in SILENT]
        cx = cxs[n['construction']]
        if not named:
            return
        if len(named) == 1 and edge_role:
            lines.append(f'«{surface(n)}» = {tarkib_label(roles[edge_role])}.')
            return
        head = named[0]
        rest = named[1:]
        joined = f'The {head}' + (f' along with its {" and ".join(rest)}' if rest else '')
        if edge_role:
            lines.append(f'{joined} join up to become the {tarkib_label(roles[edge_role])} («{surface(n)}»).')
        else:
            f = n.get('facets') or {}
            parts = [facet_label(k, f[k]) for k in ('facet/structure', 'facet/modality') if k in f]
            name = 'جملة ' + ' '.join(p for p in parts if p) if any(parts) else tarkib_label(cx)
            lines.append(f'{joined} join up to become a {name}.')

    for root in doc['roots']:
        r = resolve(root)
        # the text root only lists its sentences
        for e in r['children'] if r['construction'] == 'cx/nass' else []:
            visit(resolve(e['childId']))
    print('\n'.join(lines))


if __name__ == '__main__':
    args = sys.argv[1:]
    rl = None
    if '--reading' in args:
        i = args.index('--reading')
        rl = args[i + 1]
        del args[i:i + 2]
    main(args[0], rl)
