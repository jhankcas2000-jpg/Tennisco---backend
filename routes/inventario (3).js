/* =============================================================
   RUTA : /api/inventario
   Sync completo: POST (crear/actualizar), GET (listar), DELETE
   Tambien /api/bodegas y /api/referencias para sync
   Eliminaciones permanentes para inventario, bodegas y referencias
   ============================================================= */
const express = require('express');
const router = express.Router();
const Inventario = require('../models/Inventario');
const Bodega = require('../models/Bodega');
const Referencia = require('../models/Referencia');
const DeletedItem = require('../models/DeletedItem');

/* ─── INVENTARIO ─── */

// POST /api/inventario/sync — recibe array de items y los guarda/actualiza
// NO re-crea items que fueron eliminados
router.post('/sync', async (req, res) => {
  try {
    const items = req.body.items || [];
    const results = [];
    for (const item of items) {
      const wasDeleted = await DeletedItem.findOne({ clientId: item.clientId, tipo: 'inventario' });
      if (wasDeleted) {
        results.push({ clientId: item.clientId, action: 'skipped_deleted' });
        continue;
      }
      const existing = await Inventario.findOne({ clientId: item.clientId });
      if (existing) {
        Object.assign(existing, item, { updatedAt: new Date() });
        await existing.save();
        results.push({ clientId: item.clientId, action: 'updated' });
      } else {
        await Inventario.create(item);
        results.push({ clientId: item.clientId, action: 'created' });
      }
    }
    res.json({ ok: true, results });
  } catch (error) {
    res.status(400).json({ ok: false, mensaje: error.message });
  }
});

// GET /api/inventario — devuelve inventario EXCLUYENDO items eliminados
router.get('/', async (req, res) => {
  try {
    const deletedDocs = await DeletedItem.find({ tipo: 'inventario' }, { clientId: 1 });
    const deletedClientIds = deletedDocs.map(d => d.clientId);
    const datos = await Inventario.find(
      deletedClientIds.length > 0 ? { clientId: { $nin: deletedClientIds } } : {}
    ).sort({ fecha: -1 });
    res.json({ ok: true, datos });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: error.message });
  }
});

// GET /api/inventario/deleted — devuelve IDs eliminados por tipo
router.get('/deleted', async (req, res) => {
  try {
    const tipo = req.query.tipo || 'inventario';
    const datos = await DeletedItem.find({ tipo });
    res.json({ ok: true, ids: datos.map(d => d.clientId) });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: error.message });
  }
});

// DELETE /api/inventario/:clientId — elimina y registra permanente
router.delete('/:clientId', async (req, res) => {
  try {
    await Inventario.findOneAndDelete({ clientId: req.params.clientId });
    await DeletedItem.findOneAndUpdate(
      { clientId: req.params.clientId, tipo: 'inventario' },
      { clientId: req.params.clientId, tipo: 'inventario', deletedAt: new Date() },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: error.message });
  }
});

/* ─── BODEGAS ─── */

// POST /api/inventario/bodegas/sync — NO re-crea bodegas eliminadas
router.post('/bodegas/sync', async (req, res) => {
  try {
    const items = req.body.items || [];
    for (const item of items) {
      const wasDeleted = await DeletedItem.findOne({ clientId: item.clientId, tipo: 'bodega' });
      if (wasDeleted) continue;
      await Bodega.findOneAndUpdate(
        { clientId: item.clientId },
        item,
        { upsert: true, new: true }
      );
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(400).json({ ok: false, mensaje: error.message });
  }
});

// GET /api/inventario/bodegas — EXCLUYENDO eliminadas
router.get('/bodegas', async (req, res) => {
  try {
    const deletedDocs = await DeletedItem.find({ tipo: 'bodega' }, { clientId: 1 });
    const deletedIds = deletedDocs.map(d => d.clientId);
    const datos = await Bodega.find(
      deletedIds.length > 0 ? { clientId: { $nin: deletedIds } } : {}
    ).sort({ nombre: 1 });
    res.json({ ok: true, datos });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: error.message });
  }
});

// DELETE /api/inventario/bodegas/:clientId — elimina y registra permanente
router.delete('/bodegas/:clientId', async (req, res) => {
  try {
    await Bodega.findOneAndDelete({ clientId: req.params.clientId });
    await DeletedItem.findOneAndUpdate(
      { clientId: req.params.clientId, tipo: 'bodega' },
      { clientId: req.params.clientId, tipo: 'bodega', deletedAt: new Date() },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: error.message });
  }
});

/* ─── REFERENCIAS ─── */

// POST /api/inventario/referencias/sync — NO re-crea referencias eliminadas
router.post('/referencias/sync', async (req, res) => {
  try {
    const items = req.body.items || [];
    for (const item of items) {
      const wasDeleted = await DeletedItem.findOne({ clientId: item.clientId, tipo: 'referencia' });
      if (wasDeleted) continue;
      await Referencia.findOneAndUpdate(
        { clientId: item.clientId },
        item,
        { upsert: true, new: true }
      );
    }
    res.json({ ok: true });
  } catch (error) {
    res.status(400).json({ ok: false, mensaje: error.message });
  }
});

// GET /api/inventario/referencias — EXCLUYENDO eliminadas
router.get('/referencias', async (req, res) => {
  try {
    const deletedDocs = await DeletedItem.find({ tipo: 'referencia' }, { clientId: 1 });
    const deletedIds = deletedDocs.map(d => d.clientId);
    const datos = await Referencia.find(
      deletedIds.length > 0 ? { clientId: { $nin: deletedIds } } : {}
    ).sort({ codigo: 1 });
    res.json({ ok: true, datos });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: error.message });
  }
});

// DELETE /api/inventario/referencias/:clientId — elimina y registra permanente
router.delete('/referencias/:clientId', async (req, res) => {
  try {
    await Referencia.findOneAndDelete({ clientId: req.params.clientId });
    await DeletedItem.findOneAndUpdate(
      { clientId: req.params.clientId, tipo: 'referencia' },
      { clientId: req.params.clientId, tipo: 'referencia', deletedAt: new Date() },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, mensaje: error.message });
  }
});

module.exports = router;
