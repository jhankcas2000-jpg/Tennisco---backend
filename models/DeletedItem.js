
/* =============================================================
   MODELO : DeletedItem.js
   COLECCION : deleteditems (en MongoDB)
   Registra IDs de items eliminados para que todos los
   dispositivos sepan que fue eliminado permanentemente
   ============================================================= */
const mongoose = require('mongoose');

const deletedItemSchema = new mongoose.Schema({
  clientId:  { type: String, required: true, unique: true },
  deletedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('DeletedItem', deletedItemSchema);
