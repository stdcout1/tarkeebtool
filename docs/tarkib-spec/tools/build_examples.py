"""Build the worked example analyses (examples/*.json) from compact Python specs.

Offsets are computed from the exact source text, so spans are always consistent.
Run:  python3 -I tools/build_examples.py
"""
import json
import os
import sys

OUT = os.path.join(os.path.dirname(__file__), '..', 'examples')
REGISTRY_VERSION = '0.2.0'


class Builder:
    def __init__(self, doc_id, text, segs, title, locator=None, reading=None, schools=None, provenance=None):
        self.doc_id = doc_id
        self.text = text
        self.title = title
        self.nodes, self.segments, self.relations, self.readings = {}, {}, {}, {}
        self.n = 0
        self.seg_ids = []
        pos = 0
        words = text.split(' ')
        word_starts = []
        p = 0
        for w in words:
            word_starts.append(p)
            p += len(w) + 1
        for i, s in enumerate(segs):
            start = text.find(s, pos)
            if start < 0:
                raise ValueError(f'{doc_id}: segment {s!r} not found after {pos}')
            end = start + len(s)
            word_index = max(k for k, ws in enumerate(word_starts) if ws <= start)
            sid = f'{doc_id}:s{i + 1}'
            self.segments[sid] = {
                'id': sid,
                'sourceId': f'{doc_id}:src',
                'span': {'start': start, 'end': end},
                'quote': {'exact': s},
                'wordIndex': word_index,
            }
            self.seg_ids.append(sid)
            pos = end
        self.source = {'id': f'{doc_id}:src', 'text': text, 'revision': 1}
        if locator:
            self.source['locator'] = locator
        if reading:
            self.source['reading'] = reading
        self.meta = {'title': title}
        if schools:
            self.meta['schools'] = schools
        if provenance:
            self.meta['provenance'] = provenance

    def _id(self, prefix='n'):
        self.n += 1
        return f'{self.doc_id}:{prefix}{self.n}'

    def leaf(self, seg_no, cls=None, attrs=None, restored=None, notes=None):
        nid = self._id()
        node = {'id': nid, 'kind': 'leaf', 'segmentId': self.seg_ids[seg_no - 1]}
        if cls:
            node['wordClass'] = cls
        if attrs:
            node['attrs'] = attrs
        if notes:
            node['notes'] = notes
        if restored:
            self.segments[self.seg_ids[seg_no - 1]]['restored'] = restored
        self.nodes[nid] = node
        return nid

    def imp(self, kind, text=None, cls=None, anchor=None, necessity=None, attrs=None, notes=None):
        nid = self._id()
        node = {'id': nid, 'kind': 'implicit', 'implicitKind': kind}
        if necessity:
            node['necessity'] = necessity
        if text:
            node['text'] = text
        if cls:
            node['wordClass'] = cls
        if anchor:
            node['anchor'] = {'segmentId': self.seg_ids[anchor[0] - 1], 'side': anchor[1]}
        if attrs:
            node['attrs'] = attrs
        if notes:
            node['notes'] = notes
        self.nodes[nid] = node
        return nid

    def comp(self, cx, children, facets=None, notes=None):
        """children: list of (role, child_id) or (role, child_id, {qualifiers/position})"""
        nid = self._id()
        edges = []
        for c in children:
            role, child = c[0], c[1]
            extra = c[2] if len(c) > 2 else {}
            e = {'id': self._id('e'), 'childId': child, 'role': role}
            e.update(extra)
            edges.append(e)
        node = {'id': nid, 'kind': 'composition', 'construction': cx, 'children': edges}
        if facets:
            node['facets'] = facets
        if notes:
            node['notes'] = notes
        self.nodes[nid] = node
        return nid

    def choice(self, label, alts):
        """alts: list of dicts {label, nodeId, role?, schools?, provenance?}"""
        nid = self._id('c')
        out = []
        for a in alts:
            a = dict(a)
            a['id'] = self._id('a')
            out.append(a)
        self.nodes[nid] = {'id': nid, 'kind': 'choice', 'label': label, 'alternatives': out}
        return nid

    def alt_id(self, choice_id, index):
        return self.nodes[choice_id]['alternatives'][index]['id']

    def rel(self, rtype, frm, to, attrs=None, alt=None):
        rid = self._id('r')
        r = {'id': rid, 'type': rtype, 'from': frm, 'to': to}
        if attrs:
            r['attrs'] = attrs
        self.relations[rid] = r
        if alt:  # (choice_id, alternative_index): relation holds only under that alternative
            choice_id, idx = alt
            self.nodes[choice_id]['alternatives'][idx].setdefault('relationIds', []).append(rid)
        return rid

    def reading(self, label, select, schools=None, provenance=None):
        rid = self._id('rd')
        r = {'id': rid, 'label': label, 'select': select}
        if schools:
            r['schools'] = schools
        if provenance:
            r['provenance'] = provenance
        self.readings[rid] = r
        return rid

    def doc(self, roots):
        d = {
            'schema': 'tarkib-analysis@0.2',
            'id': self.doc_id,
            'registry': {'name': 'tarkib-registry', 'version': REGISTRY_VERSION},
            'source': self.source,
            'segments': self.segments,
            'nodes': self.nodes,
            'roots': roots,
            'relations': self.relations,
            'meta': self.meta,
        }
        if self.readings:
            d['readings'] = self.readings
        return d


def N(x):
    return {'node': x}


def ex01():
    b = Builder('ex01', 'قَرَأَ الطَّالِبُ كِتَابَ النَّحْوِ',
                ['قَرَأَ', 'الطَّالِبُ', 'كِتَابَ', 'النَّحْوِ'],
                'Basic verbal sentence with an idafa object')
    v = b.leaf(1, 'class/fiil_madi', {'attr/irab_status': 'mabni', 'attr/bina_marker': 'fath'})
    s = b.leaf(2, 'class/ism', {'attr/irab_status': 'murab', 'attr/inflection_state': 'rafa', 'attr/irab_sign': 'damma', 'attr/inflection_kind': 'zahir'})
    k = b.leaf(3, 'class/ism', {'attr/irab_status': 'murab', 'attr/inflection_state': 'nasb', 'attr/irab_sign': 'fatha', 'attr/inflection_kind': 'zahir'})
    nh = b.leaf(4, 'class/ism', {'attr/irab_status': 'murab', 'attr/inflection_state': 'jarr', 'attr/irab_sign': 'kasra', 'attr/inflection_kind': 'zahir'})
    idafa = b.comp('cx/murakkab_idafi', [('role/mudaf', k), ('role/mudaf_ilayh', nh)])
    clause = b.comp('cx/jumla_fiiliyya', [('role/fiil', v), ('role/fail', s), ('role/maful_bih', idafa)],
                    facets={'facet/structure': 'fiiliyya', 'facet/modality': 'khabariyya'})
    root = b.comp('cx/nass', [('role/jumla_ibtidaiyya', clause)])
    return b.doc([root])


def ex02():
    b = Builder('ex02', 'زَيْدٌ قَامَ', ['زَيْدٌ', 'قَامَ'],
                'Same words, two schools: Basran nominal vs Kufan verbal reading',
                provenance=[{'source': 'src/insaf'}, {'source': 'https://shamela.ws/book/11539/494', 'note': 'Kufans allow the fa\'il before its verb'}])
    z = b.leaf(1, 'class/alam', {'attr/inflection_state': 'rafa', 'attr/irab_sign': 'damma'})
    q = b.leaf(2, 'class/fiil_madi', {'attr/irab_status': 'mabni', 'attr/bina_marker': 'fath'})
    # Basran / standard: mubtada' + verbal clause as khabar, hidden pronoun as fa'il and rabit
    huwa = b.imp('mustatir', text='هو', cls='class/damir_mustatir', anchor=(2, 'after'), necessity='jawazan')
    inner = b.comp('cx/jumla_fiiliyya', [('role/fiil', q), ('role/fail', huwa)],
                   facets={'facet/structure': 'fiiliyya', 'facet/modality': 'khabariyya'})
    basri = b.comp('cx/jumla_ismiyya', [('role/mubtada', z), ('role/khabar', inner)],
                   facets={'facet/structure': 'ismiyya', 'facet/modality': 'khabariyya'})
    # Kufan: one verbal clause with the fa'il fronted
    kufi = b.comp('cx/jumla_fiiliyya', [('role/fail', z, {'qualifiers': ['qual/muqaddam']}), ('role/fiil', q)],
                  facets={'facet/structure': 'fiiliyya', 'facet/modality': 'khabariyya'})
    ch = b.choice('بنية الجملة', [
        {'label': 'مبتدأ وخبره جملة فعلية', 'nodeId': basri, 'schools': ['school/basri', 'school/mutaakhkhirun']},
        {'label': 'فاعل مقدم', 'nodeId': kufi, 'schools': ['school/kufi']},
    ])
    b.rel('rel/raabit', N(huwa), N(z), {'kind': 'damir'}, alt=(ch, 0))
    b.rel('rel/marji', N(huwa), N(z), alt=(ch, 0))
    b.reading('Basran', {ch: b.alt_id(ch, 0)}, schools=['school/basri'])
    b.reading('Kufan', {ch: b.alt_id(ch, 1)}, schools=['school/kufi'])
    root = b.comp('cx/nass', [('role/jumla_ibtidaiyya', ch)])
    return b.doc([root])


def ex03():
    text = 'فَلَا أُقْسِمُ بِمَوَاقِعِ النُّجُومِ ۝ وَإِنَّهُ لَقَسَمٌ لَوْ تَعْلَمُونَ عَظِيمٌ ۝ إِنَّهُ لَقُرْآنٌ كَرِيمٌ'
    segs = ['فَ', 'لَا', 'أُقْسِمُ', 'بِ', 'مَوَاقِعِ', 'النُّجُومِ', 'وَ', 'إِنَّ', 'هُ', 'لَ', 'قَسَمٌ', 'لَوْ',
            'تَعْلَمُ', 'ونَ', 'عَظِيمٌ', 'إِنَّ', 'هُ', 'لَ', 'قُرْآنٌ', 'كَرِيمٌ']
    b = Builder('ex03', text, segs,
                "Qur'an 56:75-77: two parentheticals, one inside the other; a discontinuous na't phrase",
                locator={'work': "Qur'an", 'ref': '56:75-77'}, reading="Hafs 'an 'Asim",
                provenance=[{'source': 'src/durr_masun', 'locator': '56:75-77', 'note': 'two i\'tirads; Ibn \'Atiyya disputes the first'}])
    fa = b.leaf(1, 'class/harf_istinaf')
    la = b.leaf(2, 'class/harf_zaid', notes='Also read as a negation of an implied claim; see tafsir literature')
    uqsim = b.leaf(3, 'class/fiil_mudari')
    bi = b.leaf(4, 'class/harf_jarr')
    mawaqi = b.leaf(5, 'class/ism')
    nujum = b.leaf(6, 'class/ism')
    wa = b.leaf(7, 'class/harf_istinaf', notes='waw of i\'tirad')
    inna1 = b.leaf(8, 'class/harf_nasikh')
    hu1 = b.leaf(9, 'class/damir_muttasil')
    la1 = b.leaf(10, 'class/harf_tawkid')
    qasam = b.leaf(11, 'class/masdar')
    law = b.leaf(12, 'class/harf_shart')
    talamu = b.leaf(13, 'class/fiil_mudari')
    una = b.leaf(14, 'class/damir_muttasil')
    azim = b.leaf(15, 'class/sifa_mushabbaha')
    inna2 = b.leaf(16, 'class/harf_nasikh')
    hu2 = b.leaf(17, 'class/damir_muttasil')
    la2 = b.leaf(18, 'class/harf_tawkid')
    quran = b.leaf(19, 'class/ism')
    karim = b.leaf(20, 'class/sifa_mushabbaha')

    ana = b.imp('mustatir', text='أنا', cls='class/damir_mustatir', anchor=(3, 'after'), necessity='wujuban')
    idafa = b.comp('cx/murakkab_idafi', [('role/mudaf', mawaqi), ('role/mudaf_ilayh', nujum)])
    pp = b.comp('cx/jar_majrur', [('role/harf_jarr', bi), ('role/majrur', idafa)])
    oath_clause = b.comp('cx/jumla_fiiliyya', [('role/fiil', uqsim), ('role/fail', ana), ('role/mutaalliq', pp)],
                         facets={'facet/structure': 'fiiliyya', 'facet/modality': 'qasam'})

    # v.76 inner parenthetical: لو تعلمون (jawab of law elided)
    jawab_law = b.imp('mahdhuf', cls=None, anchor=(14, 'after'), notes='jawab of law, elided; a common taqdir is لعظّمتموه')
    shart = b.comp('cx/jumla_fiiliyya', [('role/fiil', talamu), ('role/fail', una)])
    law_clause = b.comp('cx/jumla_shartiyya', [('role/adat_shart', law), ('role/jumlat_shart', shart), ('role/jawab_shart', jawab_law)],
                        facets={'facet/structure': 'shartiyya'})
    # discontinuous noun phrase: قسم ... عظيم
    np76 = b.comp('cx/murakkab_tawsifi', [('role/manut', qasam), ('role/naat', azim)])
    v76 = b.comp('cx/jumla_inna', [('role/harf_istinaf', wa), ('role/harf_nasikh', inna1), ('role/ism_inna', hu1),
                                   ('role/harf_tawkid', la1), ('role/khabar_inna', np76),
                                   ('role/jumla_mutarida', law_clause)],
                 facets={'facet/structure': 'ismiyya', 'facet/modality': 'khabariyya'},
                 notes='The inner parenthetical is attached to the clause it sits in, so np76 is discontinuous.')
    # role alternatives for the v.76 clause inside the oath construction
    ch = b.choice('موقع «وإنه لقسم...»', [
        {'label': 'اعتراض بين القسم وجوابه', 'nodeId': v76, 'role': 'role/jumla_mutarida',
         'provenance': [{'source': 'src/durr_masun'}]},
        {'label': 'ليس اعتراضا بل تأكيد للأمر وتنبيه (ابن عطية)', 'nodeId': v76, 'role': 'role/jumla_istinafiyya',
         'provenance': [{'source': 'src/durr_masun', 'note': 'reports Ibn \'Atiyya\'s view'}]},
    ])
    np77 = b.comp('cx/murakkab_tawsifi', [('role/manut', quran), ('role/naat', karim)])
    v77 = b.comp('cx/jumla_inna', [('role/harf_nasikh', inna2), ('role/ism_inna', hu2), ('role/harf_tawkid', la2),
                                   ('role/khabar_inna', np77)],
                 facets={'facet/structure': 'ismiyya', 'facet/modality': 'khabariyya'},
                 notes='Verse 78 (في كتاب مكنون) continues the description; omitted here.')
    oath = b.comp('cx/jumla_qasamiyya', [('role/harf_istinaf', fa), ('role/harf_zaid', la),
                                         ('role/jumlat_qasam', oath_clause),
                                         ('role/jumla_mutarida', ch), ('role/jawab_qasam', v77)],
                  facets={'facet/modality': 'qasam'})
    b.rel('rel/marji', N(hu1), N(oath_clause), {'note': 'the oath'})
    b.rel('rel/marji', N(hu2), {'context': 'القرآن'})
    b.rel('rel/marji', N(ana), {'context': 'المتكلم'})
    b.rel('rel/dalil', N(jawab_law), N(azim), {'note': 'the jawab is understood from what precedes'})
    b.reading('al-Samin al-Halabi', {ch: b.alt_id(ch, 0)}, provenance=[{'source': 'src/durr_masun'}])
    b.reading("Ibn 'Atiyya (as reported)", {ch: b.alt_id(ch, 1)})
    root = b.comp('cx/nass', [('role/jumla_ibtidaiyya', oath)])
    return b.doc([root])


def ex04():
    text = 'وَإِذْ يَرْفَعُ إِبْرَاهِيمُ الْقَوَاعِدَ مِنَ الْبَيْتِ وَإِسْمَاعِيلُ'
    segs = ['وَ', 'إِذْ', 'يَرْفَعُ', 'إِبْرَاهِيمُ', 'الْقَوَاعِدَ', 'مِنَ', 'الْبَيْتِ', 'وَ', 'إِسْمَاعِيلُ']
    b = Builder('ex04', text, segs,
                "Qur'an 2:127: a coordinated subject split by the object and a PP",
                locator={'work': "Qur'an", 'ref': '2:127'}, reading="Hafs 'an 'Asim",
                provenance=[{'source': 'src/dukes_thesis', 'locator': '§6.7.1', 'note': 'non-projective example'}])
    wa1 = b.leaf(1, 'class/harf_istinaf')
    idh = b.leaf(2, 'class/zarf_zaman', {'attr/irab_status': 'mabni', 'attr/bina_marker': 'sukun', 'attr/inflection_kind': 'mahalli'})
    yarfa = b.leaf(3, 'class/fiil_mudari')
    ibrahim = b.leaf(4, 'class/alam')
    qawaid = b.leaf(5, 'class/ism')
    min_ = b.leaf(6, 'class/harf_jarr')
    bayt = b.leaf(7, 'class/ism')
    wa2 = b.leaf(8, 'class/harf_atf')
    ismail = b.leaf(9, 'class/alam')

    coord = b.comp('cx/murakkab_atfi', [('role/matuf_alayh', ibrahim), ('role/harf_atf', wa2), ('role/matuf', ismail)],
                   notes='Discontinuous: القواعد and من البيت intervene.')
    pp = b.comp('cx/jar_majrur', [('role/harf_jarr', min_), ('role/majrur', bayt)])
    clause = b.comp('cx/jumla_fiiliyya', [('role/fiil', yarfa), ('role/fail', coord), ('role/maful_bih', qawaid),
                                          ('role/mutaalliq', pp)],
                    facets={'facet/structure': 'fiiliyya', 'facet/modality': 'khabariyya'})
    idafa = b.comp('cx/murakkab_idafi', [('role/mudaf', idh), ('role/mudaf_ilayh', clause)])
    udhkur = b.imp('mahdhuf', text='اذكر', cls='class/fiil_amr', anchor=(1, 'after'),
                   notes='A common taqdir: إذ is the object of an elided verb')
    anta = b.imp('mustatir', text='أنت', cls='class/damir_mustatir', anchor=(1, 'after'), necessity='wujuban')
    outer = b.comp('cx/jumla_fiiliyya', [('role/harf_istinaf', wa1), ('role/fiil', udhkur), ('role/fail', anta),
                                         ('role/maful_bih', idafa)],
                   facets={'facet/structure': 'fiiliyya', 'facet/modality': 'amr'})
    b.rel('rel/taalluq', N(pp), N(yarfa))
    b.rel('rel/dalil', N(udhkur), {'context': 'Qur\'anic usage of وإذ'})
    root = b.comp('cx/nass', [('role/jumla_ibtidaiyya', outer)])
    return b.doc([root])


def ex05():
    b = Builder('ex05', 'زَيْدٌ فِي الدَّارِ', ['زَيْدٌ', 'فِي', 'الدَّارِ'],
                'A shibh-jumla khabar under three analyses (one PP node shared by all)',
                provenance=[{'source': 'src/mughni', 'note': 'taqdir of the muta\'allaq: noun or verb'}])
    z = b.leaf(1, 'class/alam')
    fi = b.leaf(2, 'class/harf_jarr')
    dar = b.leaf(3, 'class/ism')
    pp = b.comp('cx/jar_majrur', [('role/harf_jarr', fi), ('role/majrur', dar)])
    # (b) attaches to an elided noun
    kain = b.imp('mahdhuf', text='كائن', cls='class/ism_fail', anchor=(1, 'after'), necessity='wujuban')
    huwa_b = b.imp('mustatir', text='هو', cls='class/damir_mustatir', anchor=(1, 'after'))
    wasf = b.comp('cx/ism_amil', [('role/amil_wasf', kain), ('role/fail', huwa_b), ('role/mutaalliq', pp)])
    # (c) attaches to an elided verb
    istaqarra = b.imp('mahdhuf', text='استقرّ', cls='class/fiil_madi', anchor=(1, 'after'), necessity='wujuban')
    huwa_c = b.imp('mustatir', text='هو', cls='class/damir_mustatir', anchor=(1, 'after'))
    vclause = b.comp('cx/jumla_fiiliyya', [('role/fiil', istaqarra), ('role/fail', huwa_c), ('role/mutaalliq', pp)])
    ch = b.choice('تقدير متعلق الخبر', [
        {'label': 'شبه الجملة هي الخبر', 'nodeId': pp},
        {'label': 'متعلق بمحذوف تقديره كائن (الخبر مفرد)', 'nodeId': wasf},
        {'label': 'متعلق بمحذوف تقديره استقرّ (الخبر جملة)', 'nodeId': vclause},
    ])
    b.rel('rel/taalluq', N(pp), N(kain), alt=(ch, 1))
    b.rel('rel/raabit', N(huwa_b), N(z), {'kind': 'damir'}, alt=(ch, 1))
    b.rel('rel/taalluq', N(pp), N(istaqarra), alt=(ch, 2))
    b.rel('rel/raabit', N(huwa_c), N(z), {'kind': 'damir'}, alt=(ch, 2))
    clause = b.comp('cx/jumla_ismiyya', [('role/mubtada', z), ('role/khabar', ch)],
                    facets={'facet/structure': 'ismiyya', 'facet/modality': 'khabariyya'})
    root = b.comp('cx/nass', [('role/jumla_ibtidaiyya', clause)])
    return b.doc([root])


ST = 'src/solving_tarkeeb'


def ex06():
    """Basmala: tarkib analysis (Solving Tarkeeb p. 6) and the two school readings Qabawa reports (p. 25)."""
    b = Builder('ex06', 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
                ['بِ', 'سْمِ', 'اللَّهِ', 'الرَّحْمَنِ', 'الرَّحِيمِ'],
                'The basmala: what the prepositional phrase attaches to',
                provenance=[{'source': ST, 'note': 'p. 6'}, {'source': 'src/qabawa', 'note': 'p. 25: Kufan verbal vs Basran nominal reading'}])
    bi = b.leaf(1, 'class/harf_jarr')
    ism = b.leaf(2, 'class/ism', restored='اسْمِ', notes='hamzat al-wasl is not written after the ba\'')
    allah = b.leaf(3, 'class/alam')
    rahman = b.leaf(4, 'class/sifa')
    rahim = b.leaf(5, 'class/sifa')
    wasf = b.comp('cx/murakkab_tawsifi', [('role/manut', allah),
                                          ('role/naat', rahman, {'qualifiers': ['qual/awwal']}),
                                          ('role/naat', rahim, {'qualifiers': ['qual/thani']})])
    idafa = b.comp('cx/murakkab_idafi', [('role/mudaf', ism), ('role/mudaf_ilayh', wasf)])
    pp = b.comp('cx/jar_majrur', [('role/harf_jarr', bi), ('role/majrur', idafa)])
    # (a) tarkib: muta'alliq of an implied verb, first person
    v_a = b.imp('muqaddar', text='أَشْرَعُ', cls='class/fiil_mudari', anchor=(1, 'before'),
                attrs={'attr/person': 'mutakallim', 'attr/number': 'mufrad'}, notes='or أَقْرَأُ (Solving Tarkeeb p. 6)')
    ana_a = b.imp('mustatir', text='أَنَا', cls='class/damir_mustatir', anchor=(1, 'before'), necessity='wujuban')
    cl_a = b.comp('cx/jumla_fiiliyya', [('role/fiil', v_a), ('role/fail', ana_a), ('role/mutaalliq', pp)],
                  facets={'facet/structure': 'fiiliyya', 'facet/modality': 'inshaiyya', 'facet/clause_function': 'ibtidaiyya'},
                  notes='جملة فعلية إنشائية ابتدائية (Solving Tarkeeb p. 6)')
    # (b) Kufan, as reported by Qabawa: implied verb أبدأ
    v_b = b.imp('muqaddar', text='أَبْدَأُ', cls='class/fiil_mudari', anchor=(1, 'before'))
    ana_b = b.imp('mustatir', text='أَنَا', cls='class/damir_mustatir', anchor=(1, 'before'), necessity='wujuban')
    cl_b = b.comp('cx/jumla_fiiliyya', [('role/fiil', v_b), ('role/fail', ana_b), ('role/mutaalliq', pp)],
                  facets={'facet/structure': 'fiiliyya'})
    # (c) Basran, as reported by Qabawa: ابتدائي باسم الله; the PP attaches to an elided general kawn
    mub = b.imp('mahdhuf', text='ابْتِدَائِي', cls='class/masdar', anchor=(1, 'before'))
    kain = b.imp('mahdhuf', text='كَائِنٌ', cls='class/ism_fail', anchor=(1, 'before'), necessity='wujuban',
                 attrs={'attr/kawn': 'amm'})
    khabar = b.comp('cx/ism_amil', [('role/amil_wasf', kain), ('role/mutaalliq', pp)])
    cl_c = b.comp('cx/jumla_ismiyya', [('role/mubtada', mub), ('role/khabar', khabar)],
                  facets={'facet/structure': 'ismiyya'})
    ch = b.choice('بم يتعلق الجار والمجرور؟', [
        {'label': 'فعل مقدر: أشرع أو أقرأ (التركيب)', 'nodeId': cl_a, 'schools': ['school/tarkib'],
         'provenance': [{'source': ST, 'note': 'p. 6'}]},
        {'label': 'فعل مقدر: أبدأ (الكوفيون)', 'nodeId': cl_b, 'schools': ['school/kufi'],
         'provenance': [{'source': 'src/qabawa', 'note': 'p. 25'}]},
        {'label': 'مبتدأ محذوف: ابتدائي (البصريون)', 'nodeId': cl_c, 'schools': ['school/basri'],
         'provenance': [{'source': 'src/qabawa', 'note': 'p. 25; elided kawn per p. 9'}]},
    ])
    b.rel('rel/taalluq', N(pp), N(v_a), alt=(ch, 0))
    b.rel('rel/taalluq', N(pp), N(v_b), alt=(ch, 1))
    b.rel('rel/taalluq', N(pp), N(kain), alt=(ch, 2))
    root = b.comp('cx/nass', [('role/jumla_ibtidaiyya', ch)])
    b.reading('التركيب', {ch: b.alt_id(ch, 0)}, schools=['school/tarkib'])
    b.reading('الكوفيون', {ch: b.alt_id(ch, 1)}, schools=['school/kufi'])
    b.reading('البصريون', {ch: b.alt_id(ch, 2)}, schools=['school/basri'])
    return b.doc([root])


def ex07():
    """حامدا ومصليا: three written words, six implied ones (Solving Tarkeeb pp. 7-8)."""
    b = Builder('ex07', 'حَامِدًا وَمُصَلِّيًا', ['حَامِدًا', 'وَ', 'مُصَلِّيًا'],
                'Hal grouped with its owner, under heavy ellipsis (tarkib)',
                provenance=[{'source': ST, 'note': 'pp. 7-8: in reality أحمده حامدا وأصلي مصليا'}])
    hamid = b.leaf(1, 'class/ism_fail', {'attr/inflection_state': 'nasb'})
    wa = b.leaf(2, 'class/harf_atf')
    musalli = b.leaf(3, 'class/ism_fail', {'attr/inflection_state': 'nasb'})
    v1 = b.imp('muqaddar', text='أَحْمَدُ', cls='class/fiil_mudari', anchor=(1, 'before'))
    ana1 = b.imp('mustatir', text='أَنَا', cls='class/damir_mustatir', anchor=(1, 'before'), necessity='wujuban')
    obj = b.imp('muqaddar', text='هُ', cls='class/damir_muttasil', anchor=(1, 'before'))
    hal1 = b.comp('cx/murakkab_hali', [('role/dhu_al_hal', ana1), ('role/hal', hamid)])
    cl1 = b.comp('cx/jumla_fiiliyya', [('role/fiil', v1), ('role/fail', hal1), ('role/maful_bih', obj)],
                 facets={'facet/structure': 'fiiliyya'})
    v2 = b.imp('muqaddar', text='أُصَلِّي', cls='class/fiil_mudari', anchor=(3, 'before'))
    ana2 = b.imp('mustatir', text='أَنَا', cls='class/damir_mustatir', anchor=(3, 'before'), necessity='wujuban')
    hal2 = b.comp('cx/murakkab_hali', [('role/dhu_al_hal', ana2), ('role/hal', musalli)])
    cl2 = b.comp('cx/jumla_fiiliyya', [('role/fiil', v2), ('role/fail', hal2)], facets={'facet/structure': 'fiiliyya'})
    coord = b.comp('cx/murakkab_atfi', [('role/matuf_alayh', cl1), ('role/harf_atf', wa), ('role/matuf', cl2)],
                   notes='جملة معطوفة (Solving Tarkeeb p. 8)')
    b.rel('rel/dalil', N(hamid), N(v1))
    b.rel('rel/dalil', N(musalli), N(v2))
    root = b.comp('cx/nass', [('role/jumla_ibtidaiyya', coord)])
    return b.doc([root])


def ex08():
    """Luqman's advice (Solving Tarkeeb pp. 112-115): quotation, call, explanatory fa' chain, condition."""
    text = 'قَالَ لُقْمَانُ لِابْنِهِ يَا بُنَيَّ إِنَّ الْقُلُوبَ مَزَارِعُ فَازْرَعْ فِيهَا طِيبَ الْكَلَامِ فَإِنْ لَمْ يَنْبُتْ كُلُّهُ يَنْبُتْ بَعْضُهُ'
    segs = ['قَالَ', 'لُقْمَانُ', 'لِ', 'ابْنِ', 'هِ', 'يَا', 'بُنَ', 'يَّ', 'إِنَّ', 'الْقُلُوبَ', 'مَزَارِعُ',
            'فَ', 'ازْرَعْ', 'فِي', 'هَا', 'طِيبَ', 'الْكَلَامِ', 'فَ', 'إِنْ', 'لَمْ', 'يَنْبُتْ', 'كُلُّ', 'هُ',
            'يَنْبُتْ', 'بَعْضُ', 'هُ']
    b = Builder('ex08', text, segs, 'Quoted speech, a vocative, nested explanations and a condition (tarkib)',
                provenance=[{'source': ST, 'note': 'pp. 112-115'}])
    L = {i: None for i in range(1, 27)}
    qala = b.leaf(1, 'class/fiil_madi', {'attr/person': 'ghaib', 'attr/number': 'mufrad', 'attr/gender': 'mudhakkar'})
    luqman = b.leaf(2, 'class/alam')
    li = b.leaf(3, 'class/harf_jarr')
    ibn = b.leaf(4, 'class/ism')
    hi = b.leaf(5, 'class/damir_muttasil')
    ya = b.leaf(6, 'class/harf_nida')
    bunay = b.leaf(7, 'class/ism', restored='بُنَيْ', notes='diminutive ya\' fused with the speaker\'s ya\' by the shadda')
    yaa = b.leaf(8, 'class/damir_muttasil', restored='يَ', notes='ياء المتكلم')
    inna = b.leaf(9, 'class/harf_nasikh')
    qulub = b.leaf(10, 'class/ism')
    mazari = b.leaf(11, 'class/ism')
    fa1 = b.leaf(12, 'class/harf_tafsir', notes='فاء التفسير')
    izra = b.leaf(13, 'class/fiil_amr')
    fi = b.leaf(14, 'class/harf_jarr')
    ha = b.leaf(15, 'class/damir_muttasil')
    tib = b.leaf(16, 'class/ism')
    kalam = b.leaf(17, 'class/ism')
    fa2 = b.leaf(18, 'class/harf_tafsir', notes='فاء التفسير')
    in_ = b.leaf(19, 'class/harf_shart')
    lam = b.leaf(20, 'class/harf_jazim')
    yanbut1 = b.leaf(21, 'class/fiil_mudari')
    kull = b.leaf(22, 'class/ism')
    hu1 = b.leaf(23, 'class/damir_muttasil')
    yanbut2 = b.leaf(24, 'class/fiil_mudari')
    bad = b.leaf(25, 'class/ism')
    hu2 = b.leaf(26, 'class/damir_muttasil')
    # قال لقمان لابنه -> قول
    ibnuh = b.comp('cx/murakkab_idafi', [('role/mudaf', ibn), ('role/mudaf_ilayh', hi)])
    li_ibnih = b.comp('cx/jar_majrur', [('role/harf_jarr', li), ('role/majrur', ibnuh)])
    qawl = b.comp('cx/jumla_fiiliyya', [('role/fiil', qala), ('role/fail', luqman), ('role/mutaalliq', li_ibnih)])
    # يا بني -> نداء (يا stands for أدعو; the addressee is its maf'ul bih)
    adu = b.imp('muqaddar', text='أَدْعُو', cls='class/fiil_mudari', anchor=(6, 'before'))
    ana = b.imp('mustatir', text='أَنَا', cls='class/damir_mustatir', anchor=(6, 'before'), necessity='wujuban')
    bunayya = b.comp('cx/murakkab_idafi', [('role/mudaf', bunay), ('role/mudaf_ilayh', yaa)])
    nida = b.comp('cx/jumla_nida', [('role/fiil', adu), ('role/fail', ana),
                                     ('role/harf_nida', ya, {'qualifiers': ['qual/naib_an_fiil']}),
                                     ('role/maful_bih', bunayya)])
    b.rel('rel/dalil', N(ya), N(adu))
    # إن القلوب مزارع -> مفسَّر 1
    inna_cl = b.comp('cx/jumla_inna', [('role/harf_nasikh', inna), ('role/ism_inna', qulub), ('role/khabar_inna', mazari)])
    # فازرع فيها طيب الكلام -> مفسَّر 2
    anta = b.imp('mustatir', text='أَنْتَ', cls='class/damir_mustatir', anchor=(13, 'inside'), necessity='wujuban')
    fiha = b.comp('cx/jar_majrur', [('role/harf_jarr', fi), ('role/majrur', ha)])
    tib_kalam = b.comp('cx/murakkab_idafi', [('role/mudaf', tib), ('role/mudaf_ilayh', kalam)])
    amr_cl = b.comp('cx/jumla_fiiliyya', [('role/fiil', izra), ('role/fail', anta), ('role/maful_bih', tib_kalam),
                                          ('role/mutaalliq', fiha)], facets={'facet/modality': 'amr'})
    # فإن لم ينبت كله ينبت بعضه -> تفسير 2
    lam_yanbut = b.comp('cx/fiil_murakkab', [('role/harf_jazim', lam), ('role/fiil', yanbut1)])
    kulluh = b.comp('cx/murakkab_idafi', [('role/mudaf', kull), ('role/mudaf_ilayh', hu1)])
    shart = b.comp('cx/jumla_fiiliyya', [('role/fiil', lam_yanbut), ('role/fail', kulluh)])
    baduh = b.comp('cx/murakkab_idafi', [('role/mudaf', bad), ('role/mudaf_ilayh', hu2)])
    jaza = b.comp('cx/jumla_fiiliyya', [('role/fiil', yanbut2), ('role/fail', baduh)])
    cond = b.comp('cx/jumla_shartiyya', [('role/adat_shart', in_), ('role/jumlat_shart', shart), ('role/jawab_shart', jaza)])
    tafsir2 = b.comp('cx/jumla_mufassara', [('role/mufassar', amr_cl), ('role/harf_tafsir', fa2), ('role/tafsir', cond)])
    tafsir1 = b.comp('cx/jumla_mufassara', [('role/mufassar', inna_cl), ('role/harf_tafsir', fa1), ('role/tafsir', tafsir2)])
    call = b.comp('cx/nida_wa_jawab', [('role/nida', nida), ('role/jawab_nida', tafsir1)],
                  notes='Solving Tarkeeb labels the second part منادى (p. 115)')
    sentence = b.comp('cx/jumlat_qawl', [('role/qawl', qawl), ('role/maqula', call)],
                      facets={'facet/structure': 'fiiliyya', 'facet/modality': 'khabariyya'})
    root = b.comp('cx/nass', [('role/jumla_ibtidaiyya', sentence)])
    return b.doc([root])


def main():
    os.makedirs(OUT, exist_ok=True)
    for fn in (ex01, ex02, ex03, ex04, ex05, ex06, ex07, ex08):
        d = fn()
        path = os.path.join(OUT, f'{d["id"]}.json')
        with open(path, 'w', encoding='utf-8') as f:
            json.dump(d, f, ensure_ascii=False, indent=2)
        print('wrote', os.path.relpath(path), len(d['nodes']), 'nodes', len(d['relations']), 'relations')


if __name__ == '__main__':
    sys.exit(main())
