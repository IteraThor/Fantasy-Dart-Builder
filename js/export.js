/* Writes the dart as a Bambu Studio project (3MF): real size, one filament per colour, named plates.
   The file layout and the settings template come from Paint3MF (github.com/IteraThor/Paint3mf). */
window.bambuFile = (() => {
  const esc = (s) =>
    String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const bytes = (b) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));
  const load = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw Error(r.status + ' ' + url);
    return r.json();
  };
  const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n';
  const NS =
    'unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" xmlns:p="http://schemas.microsoft.com/3dmanufacturing/production/2015/06" requiredextensions="p"';
  const REL = 'http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel';
  const uuid = (n, tail) => n.toString(16).padStart(8, '0') + tail;

  /* filament number painted on a triangle, as Bambu Studio stores it */
  const paint = (n) => (n < 3 ? String(n * 4) : (n - 3).toString(16).toUpperCase() + 'C');

  /* Part of a model as a closed mesh: corners in the same place become one again.
     Triangles from "from" on are painted with "code". */
  const mesh = (m, a, b, scale, move, from, code) => {
    const P = new Int16Array(bytes(m.p).buffer),
      raw = bytes(m.i).buffer,
      I = m.w === 2 ? new Uint16Array(raw) : new Uint32Array(raw);
    const seen = new Map(),
      to = new Int32Array(P.length / 3).fill(-1),
      v = [],
      t = [];
    const num = (n, k) => (n * m.q * scale + move[k]).toFixed(4);
    const id = (n) => {
      if (to[n] >= 0) return to[n];
      const x = P[3 * n],
        y = P[3 * n + 1],
        z = P[3 * n + 2],
        key = (x + 32768) * 4294967296 + (y + 32768) * 65536 + (z + 32768);
      let q = seen.get(key);
      if (q === undefined) {
        q = v.length;
        seen.set(key, q);
        v.push(`<vertex x="${num(x, 0)}" y="${num(y, 1)}" z="${num(z, 2)}"/>\n`);
      }
      return (to[n] = q);
    };
    for (let j = a; j < b; j += 3) {
      const x = id(I[j]),
        y = id(I[j + 1]),
        z = id(I[j + 2]);
      if (x !== y && y !== z && z !== x)
        t.push(`<triangle v1="${x}" v2="${y}" v3="${z}"${j >= from ? ` paint_color="${code}"` : ''}/>\n`);
    }
    return {
      count: t.length,
      text: ['<mesh><vertices>\n', v.join(''), '</vertices><triangles>\n', t.join(''), '</triangles></mesh>'],
    };
  };
  /* what moves a model to the middle, standing on the bed */
  const centre = (m, scale) => {
    const P = new Int16Array(bytes(m.p).buffer),
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < P.length; i++) {
      lo[i % 3] = Math.min(lo[i % 3], P[i]);
      hi[i % 3] = Math.max(hi[i % 3], P[i]);
    }
    const s = m.q * scale;
    return [(-(lo[0] + hi[0]) / 2) * s, (-(lo[1] + hi[1]) / 2) * s, -lo[2] * s];
  };

  const settingsFor = (tpl, colours) => {
    const n = colours.length,
      s = JSON.parse(JSON.stringify(tpl.settings));
    for (const k of tpl.perFilament) if (Array.isArray(s[k])) s[k] = Array.from({ length: n }, () => s[k]).flat();
    s.filament_colour = colours.map((c) => c.toUpperCase());
    s.filament_self_index = Array.from({ length: n * tpl.variants }, (_, i) =>
      String(Math.floor(i / tpl.variants) + 1),
    );
    for (const k of ['different_settings_to_system', 'inherits_group'])
      s[k] = [s[k][0], ...Array(n).fill(''), s[k][s[k].length - 1]];
    s.flush_volumes_matrix = Array.from({ length: n * n }, (_, i) => (i % (n + 1) === 0 ? '0' : '280'));
    s.flush_volumes_vector = Array(2 * n).fill('140');
    return s;
  };

  const crcTable = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc = (b) => {
    let c = ~0;
    for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  };
  const zip = async (files) => {
    const out = [],
      dir = [];
    let at = 0;
    for (const [name, text] of files) {
      const raw = new Uint8Array(await new Blob(text).arrayBuffer());
      let data = raw,
        method = 0;
      if (self.CompressionStream)
        try {
          const st = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));
          data = new Uint8Array(await new Response(st).arrayBuffer());
          method = 8;
        } catch (e) {
          data = raw;
        }
      const n = new TextEncoder().encode(name),
        sum = crc(raw),
        h = new DataView(new ArrayBuffer(30)),
        c = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true);
      c.setUint32(0, 0x02014b50, true);
      c.setUint16(4, 20, true);
      for (const [v, o] of [
        [h, 4],
        [c, 6],
      ]) {
        v.setUint16(o, 20, true);
        v.setUint16(o + 4, method, true);
        v.setUint16(o + 8, 0x21, true);
        v.setUint32(o + 10, sum, true);
        v.setUint32(o + 14, data.length, true);
        v.setUint32(o + 18, raw.length, true);
        v.setUint16(o + 22, n.length, true);
      }
      c.setUint32(42, at, true);
      out.push(h, n, data);
      dir.push(c, n);
      at += 30 + n.length + data.length;
    }
    const size = dir.reduce((s, b) => s + b.byteLength, 0),
      e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, files.length, true);
    e.setUint16(10, files.length, true);
    e.setUint32(12, size, true);
    e.setUint32(16, at, true);
    return new Blob([...out, ...dir, e], { type: 'model/3mf' });
  };

  /* items: {name, code, file, colour, detail, swap: [from, to] | null, panes, small, brim, turn: half a turn on the bed} */
  return async (title, items, scale) => {
    const tpl = await load('bambu-p1s.json');
    const colours = [...new Set(items.flatMap((i) => [i.colour, i.detail || i.colour]))],
      nr = (c) => colours.indexOf(c) + 1;
    /* small parts in one plain colour share a plate, everything else gets its own */
    const plates = [];
    for (const it of items) {
      const p = it.small && !it.detail && plates.find((p) => p.share === it.colour && p.items.length < 6);
      if (p) p.items.push(it);
      else plates.push({ share: it.small && !it.detail ? it.colour : null, items: [it] });
    }
    const cols = Math.ceil(Math.sqrt(plates.length)),
      bed = 256,
      step = bed * 1.2;
    const files = [],
      rels = [],
      objects = [],
      build = [],
      info = [],
      plateInfo = [],
      ranges = [];
    let id = 0,
      order = 0;
    for (const [pi, plate] of plates.entries()) {
      const n = plate.items.length,
        pc = n > 4 ? 3 : n > 1 ? 2 : 1,
        pr = Math.ceil(n / pc),
        gap = 65 * scale,
        inst = [];
      for (const [k, it] of plate.items.entries()) {
        const m = await load(it.file),
          total = bytes(m.i).length / m.w,
          split = m.s === undefined ? total : m.s;
        const move = centre(m, scale),
          bodies = [];
        if (it.panes && split < total) {
          bodies.push([mesh(m, 0, split, scale, move, total, ''), nr(it.colour), it.name]);
          if (it.detail)
            bodies.push([mesh(m, split, total, scale, move, total, ''), nr(it.detail), it.name + ' panes']);
        } else {
          const painted = it.detail && !it.swap;
          bodies.push([
            mesh(m, 0, total, scale, move, painted ? split : total, painted ? paint(nr(it.detail)) : ''),
            nr(it.colour),
            it.name,
          ]);
        }
        order++;
        const path = `/3D/Objects/object_${order}.model`,
          ids = bodies.map(() => ++id),
          main = ++id,
          label = `${it.code} ${it.name}`;
        files.push([
          path.slice(1),
          [
            `${HEAD}<model ${NS}>\n<metadata name="BambuStudio:3mfVersion">1</metadata>\n<resources>\n`,
            ...bodies.flatMap((b, i) => [
              `<object id="${ids[i]}" p:UUID="${uuid(ids[i], '-81cb-4c03-9d28-80fed5dfa1dc')}" type="model">`,
              ...b[0].text,
              '</object>\n',
            ]),
            '</resources>\n<build/>\n</model>\n',
          ],
        ]);
        rels.push(`<Relationship Target="${path}" Id="rel-${order}" Type="${REL}"/>\n`);
        const one = '1 0 0 0 1 0 0 0 1 0 0 0';
        objects.push(
          `<object id="${main}" p:UUID="${uuid(main, '-61cb-4c03-9d28-80fed5dfa1dc')}" type="model"><components>\n` +
            ids
              .map(
                (i) =>
                  `<component p:path="${path}" objectid="${i}" p:UUID="${uuid(i, '-b206-40ff-9872-83e8017abed1')}" transform="${one}"/>\n`,
              )
              .join('') +
            '</components></object>\n',
        );
        const x = (pi % cols) * step + bed / 2 + ((k % pc) - (pc - 1) / 2) * gap,
          y = -Math.floor(pi / cols) * step + bed / 2 - (Math.floor(k / pc) - (pr - 1) / 2) * gap;
        build.push(
          `<item objectid="${main}" p:UUID="${uuid(main, '-b1ec-4553-aec9-835e5b724bb4')}" transform="${it.turn ? '-1 0 0 0 -1 0 0 0 1' : '1 0 0 0 1 0 0 0 1'} ${x.toFixed(3)} ${y.toFixed(3)} 0" printable="1"/>\n`,
        );
        info.push(
          `<object id="${main}">\n<metadata key="name" value="${esc(label)}"/>\n<metadata key="extruder" value="${nr(it.colour)}"/>\n` +
            (it.brim
              ? '<metadata key="brim_type" value="outer_only"/>\n<metadata key="brim_width" value="5"/>\n'
              : '') +
            bodies
              .map(
                (b, i) =>
                  `<part id="${ids[i]}" subtype="normal_part">\n<metadata key="name" value="${esc(b[2])}"/>\n<metadata key="matrix" value="1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1"/>\n<metadata key="extruder" value="${b[1]}"/>\n<mesh_stat face_count="${b[0].count}" edges_fixed="0" degenerate_facets="0" facets_removed="0" facets_reversed="0" backwards_edges="0"/>\n</part>\n`,
              )
              .join('') +
            '</object>\n',
        );
        inst.push(
          `<model_instance>\n<metadata key="object_id" value="${main}"/>\n<metadata key="instance_id" value="0"/>\n<metadata key="identify_id" value="${order}"/>\n</model_instance>\n`,
        );
        if (it.detail && it.swap)
          ranges.push(
            `<object id="${order}"><range min_z="${(it.swap[0] * scale).toFixed(3)}" max_z="${(it.swap[1] * scale).toFixed(3)}"><option opt_key="extruder">${nr(it.detail)}</option><option opt_key="layer_height">0.2</option></range></object>\n`,
          );
      }
      const name = n === 1 ? `${plate.items[0].code} ${plate.items[0].name}` : plate.items.map((i) => i.code).join(' ');
      plateInfo.push(
        `<plate>\n<metadata key="plater_id" value="${pi + 1}"/>\n<metadata key="plater_name" value="${esc(name)}"/>\n<metadata key="locked" value="false"/>\n${inst.join('')}</plate>\n`,
      );
    }
    const s = settingsFor(tpl, colours),
      day = new Date().toISOString().slice(0, 10);
    return zip([
      [
        '[Content_Types].xml',
        [
          HEAD +
            '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="text/xml"/><Default Extension="xml" ContentType="text/xml"/></Types>',
        ],
      ],
      [
        '_rels/.rels',
        [
          `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="${REL}"/></Relationships>`,
        ],
      ],
      [
        '3D/3dmodel.model',
        [
          `${HEAD}<model ${NS}>\n<metadata name="Application">BambuStudio-${s.version}</metadata>\n<metadata name="BambuStudio:3mfVersion">1</metadata>\n<metadata name="CreationDate">${day}</metadata>\n<metadata name="ModificationDate">${day}</metadata>\n<metadata name="Title">${esc(title)}</metadata>\n<resources>\n`,
          ...objects,
          '</resources>\n<build p:UUID="2c7c17d8-22b5-4d84-8835-1976022ea369">\n',
          ...build,
          '</build>\n</model>\n',
        ],
      ],
      [
        '3D/_rels/3dmodel.model.rels',
        [
          `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">\n${rels.join('')}</Relationships>`,
        ],
      ],
      ...files,
      [
        'Metadata/model_settings.config',
        [`${HEAD}<config>\n${info.join('')}${plateInfo.join('')}<assemble>\n</assemble>\n</config>\n`],
      ],
      ...(ranges.length
        ? [['Metadata/layer_config_ranges.xml', [`${HEAD}<objects>\n${ranges.join('')}</objects>\n`]]]
        : []),
      ['Metadata/project_settings.config', [JSON.stringify(s, null, 4)]],
    ]);
  };
})();
