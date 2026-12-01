/* =============================================================
   MODELO : DeletedItem.js
   COLECCION : deleteditems (en MongoDB)
   Registra IDs de items eliminados (inventario, bodegas,
   referencias) para que todos los dispositivos sepan que
   fue eliminado permanentemente
   ============================================================= */
const mongoose = require('mongoose');

const deletedItemSchema = new mongoose.Schema({
  clientId:  { type: String, required: true },
  tipo:      { type: String, enum: ['inventario', 'bodega', 'referencia'], default: 'inventario' },
  deletedAt: { type: Date, default: Date.now }
});

deletedItemSchema.index({ clientId: 1, tipo: 1 }, { unique: true });

module.exports = mongoose.model('DeletedItem', deletedItemSchema);
