// Simulador mínimo de Mongoose en memoria, solo para pruebas.
// Implementa el subconjunto que usa Ágora (consultas, $set/$inc/$push/$setOnInsert,
// upsert, índices únicos, timestamps y valores por defecto). No es una base de datos real.
'use strict';
const crypto = require('crypto');

const nuevoId = () => crypto.randomBytes(12).toString('hex');
const clon = x => (x === undefined ? undefined : structuredClone(x));
const igual = (a, b) => {
  if (a instanceof Date || b instanceof Date) return new Date(a).getTime() === new Date(b).getTime();
  if (a == null || b == null) return a == b; // eslint-disable-line eqeqeq
  return String(a) === String(b);
};
const valor = (doc, ruta) => ruta.split('.').reduce((o, k) => (o == null ? undefined : o[k]), doc);
function asignar(doc, ruta, v) {
  const ks = ruta.split('.'); let o = doc;
  for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
  o[ks[ks.length - 1]] = v;
}
const num = x => (x instanceof Date ? x.getTime() : typeof x === 'string' && !isNaN(Date.parse(x)) && /\d{4}-\d\d/.test(x) ? Date.parse(x) : x);

function cumpleCond(v, cond) {
  if (cond instanceof RegExp) return typeof v === 'string' && cond.test(v);
  if (cond && typeof cond === 'object' && !(cond instanceof Date) && Object.keys(cond).some(k => k[0] === '$')) {
    return Object.entries(cond).every(([op, c]) => {
      if (op === '$ne') return Array.isArray(v) ? !v.some(x => igual(x, c)) : !igual(v, c);
      if (op === '$in') return c.some(x => Array.isArray(v) ? v.some(y => igual(y, x)) : igual(v, x));
      if (op === '$lt') return v != null && num(v) < num(c);
      if (op === '$gt') return v != null && num(v) > num(c);
      if (op === '$gte') return v != null && num(v) >= num(c);
      if (op === '$lte') return v != null && num(v) <= num(c);
      if (op === '$nin') return !c.some(x => Array.isArray(v) ? v.some(y => igual(y, x)) : igual(v, x));
      if (op === '$exists') return c ? v !== undefined : v === undefined;
      throw new Error('operador no simulado: ' + op);
    });
  }
  if (Array.isArray(v)) return v.some(x => igual(x, cond));
  return igual(v, cond);
}
function cumple(doc, filtro) {
  return Object.entries(filtro || {}).every(([k, c]) => {
    if (k === '$or') return c.some(f => cumple(doc, f));
    return cumpleCond(valor(doc, k), c);
  });
}

class Schema {
  constructor(def, opts) { this.def = def || {}; this.opts = opts || {}; this.indices = []; this.methods = {}; }
  index(campos, o) { if (o && o.unique) this.indices.push(Object.keys(campos)); }
}
Schema.Types = { ObjectId: 'ObjectId', Mixed: 'Mixed' };

function defaults(def, destino) {
  for (const [k, d] of Object.entries(def)) {
    if (Array.isArray(d)) { if (destino[k] === undefined) destino[k] = []; continue; }
    if (d instanceof Schema) continue;
    if (d && typeof d === 'object' && ('type' in d || 'default' in d || 'required' in d || 'enum' in d)) {
      if (destino[k] === undefined && 'default' in d) destino[k] = typeof d.default === 'function' ? d.default() : clon(d.default);
      if (Array.isArray(d.type) && destino[k] === undefined) destino[k] = [];
      if (d.type instanceof Schema && destino[k] && typeof destino[k] === 'object') defaults(d.type.def, destino[k]);
      continue;
    }
    if (d && typeof d === 'object') { destino[k] = destino[k] || {}; defaults(d, destino[k]); }
  }
}
function unicos(schema) {
  const u = schema.indices.slice();
  for (const [k, d] of Object.entries(schema.def)) if (d && d.unique) u.push([k]);
  return u;
}

function crearModelo(nombre, schema) {
  const datos = [];
  const ts = !!schema.opts.timestamps;
  const indices = unicos(schema);

  function revisarUnicos(doc, ignorarId) {
    for (const campos of indices) {
      if (datos.some(d => !igual(d._id, ignorarId) && campos.every(c => igual(valor(d, c), valor(doc, c))))) {
        throw Object.assign(new Error('E11000 duplicate key ' + nombre + ' ' + campos.join(',')), { code: 11000 });
      }
    }
  }
  function insertar(obj) {
    const d = clon(obj);
    if (d._id === undefined) d._id = schema.def._id && schema.def._id.default ? schema.def._id.default() : nuevoId();
    defaults(schema.def, d);
    if (ts) { const t = new Date(); d.createdAt = d.createdAt || t; d.updatedAt = t; }
    revisarUnicos(d, null);
    datos.push(d);
    return d;
  }
  function aplicar(d, upd, esNuevo) {
    const tieneOps = Object.keys(upd).some(k => k[0] === '$');
    const set = tieneOps ? (upd.$set || {}) : upd;
    for (const [k, v] of Object.entries(set)) asignar(d, k, clon(v));
    for (const [k, v] of Object.entries(upd.$inc || {})) asignar(d, k, (valor(d, k) || 0) + v);
    for (const [k, v] of Object.entries(upd.$push || {})) { let a = valor(d, k) || []; if (v && v.$each) { a = a.concat(clon(v.$each)); if (v.$slice) a = a.slice(v.$slice); } else a.push(clon(v)); asignar(d, k, a); }
    if (esNuevo) for (const [k, v] of Object.entries(upd.$setOnInsert || {})) asignar(d, k, clon(v));
    if (ts) d.updatedAt = new Date();
  }
  function docDe(d) { return d ? new Modelo(clon(d)) : null; }

  class Consulta {
    constructor(res, uno) { this.res = res; this.uno = uno; this._lean = false; }
    sort(s) {
      const ks = Object.entries(s);
      this.res = this.res.slice().sort((a, b) => {
        for (const [k, dir] of ks) { const x = num(valor(a, k)), y = num(valor(b, k)); if (x < y) return -dir; if (x > y) return dir; }
        return 0;
      });
      return this;
    }
    limit(n) { this.res = this.res.slice(0, n); return this; }
    select() { return this; }
    lean() { this._lean = true; return this; }
    then(ok, mal) {
      const r = this.uno ? (this.res[0] || null) : this.res;
      const out = this.uno ? (r ? (this._lean ? clon(r) : docDe(r)) : null) : r.map(x => (this._lean ? clon(x) : docDe(x)));
      return Promise.resolve(out).then(ok, mal);
    }
  }

  class Modelo {
    constructor(obj) { Object.assign(this, obj); }
    toObject() { return clon(Object.assign({}, this)); }
    markModified() {}
    async save() {
      const plano = clon(Object.assign({}, this));
      if (ts) plano.updatedAt = this.updatedAt = new Date();
      const i = datos.findIndex(d => igual(d._id, plano._id));
      revisarUnicos(plano, plano._id);
      if (i >= 0) datos[i] = plano; else datos.push(plano);
      return this;
    }
    static find(f) { return new Consulta(datos.filter(d => cumple(d, f)), false); }
    static findOne(f) { return new Consulta(datos.filter(d => cumple(d, f)), true); }
    static findById(id) { return new Consulta(datos.filter(d => igual(d._id, id)), true); }
    static async create(obj) { return docDe(insertar(obj)); }
    static async exists(f) { const d = datos.find(x => cumple(x, f)); return d ? { _id: d._id } : null; }
    static async countDocuments(f) { return datos.filter(d => cumple(d, f)).length; }
    static async deleteMany(f) { let n = 0; for (let i = datos.length - 1; i >= 0; i--) if (cumple(datos[i], f)) { datos.splice(i, 1); n++; } return { deletedCount: n }; }
    static async deleteOne(f) { const i = datos.findIndex(d => cumple(d, f)); if (i >= 0) datos.splice(i, 1); return { deletedCount: i >= 0 ? 1 : 0 }; }
    static async updateOne(f, upd, o) {
      const d = datos.find(x => cumple(x, f));
      if (d) { const antes = JSON.stringify(d); aplicar(d, upd, false); revisarUnicos(d, d._id); return { matchedCount: 1, modifiedCount: JSON.stringify(d) !== antes ? 1 : 0, upsertedCount: 0 }; }
      if (o && o.upsert) { const base = semilla(f); aplicar(base, upd, true); insertar(base); return { matchedCount: 0, modifiedCount: 0, upsertedCount: 1 }; }
      return { matchedCount: 0, modifiedCount: 0, upsertedCount: 0 };
    }
    static async updateMany(f, upd) { const l = datos.filter(x => cumple(x, f)); l.forEach(d => aplicar(d, upd, false)); return { modifiedCount: l.length }; }
    static findOneAndUpdate(f, upd, o) {
      o = o || {};
      let d = datos.find(x => cumple(x, f)); let previo = d ? clon(d) : null;
      if (d) aplicar(d, upd, false);
      else if (o.upsert) { const base = semilla(f); aplicar(base, upd, true); d = insertar(base); }
      const r = o.new ? d : previo;
      const c = new Consulta(r ? [r] : [], true); if (o.lean) c._lean = true; return c;
    }
    static findByIdAndUpdate(id, upd, o) { return Modelo.findOneAndUpdate({ _id: id }, upd, o); }
  }
  function semilla(f) {
    const base = {};
    for (const [k, v] of Object.entries(f)) if (k[0] !== '$' && !(v && typeof v === 'object' && !(v instanceof Date) && Object.keys(v).some(x => x[0] === '$'))) asignar(base, k, clon(v));
    return base;
  }
  Modelo.modelName = nombre;
  Modelo._datos = datos;
  return Modelo;
}

function crearConexion() {
  const c = { models: {}, model(n, s) { return (c.models[n] = c.models[n] || crearModelo(n, s)); } };
  return c;
}
const raiz = crearConexion();
const bases = {};
const mongoose = {
  Schema,
  connection: { readyState: 1, useDb(n) { return (bases[n] = bases[n] || crearConexion()); } },
  model: (n, s) => raiz.model(n, s),
  models: raiz.models,
  _reiniciar() {
    for (const c of [raiz, ...Object.values(bases)]) for (const M of Object.values(c.models)) M._datos.length = 0;
  }
};
module.exports = mongoose;
