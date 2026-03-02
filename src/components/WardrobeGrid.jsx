import React, { useEffect, useState } from 'react';
import { pb } from '../lib/pocketbase';

// WardrobeGrid: lista de prendas + panel derecho para preparar outfit
// Props:
// - wardrobe: { category: [items] }
// - onUpdate(): called after modifications
// - preparedOutfit: { top, bottom, shoes, extra }
// - onPrepareOutfit(categoryOrSlot, item)
// - onPreview(preparedOutfit)
// - showPreparePanel (optional)
const WardrobeGrid = ({ wardrobe = {}, onUpdate = () => {}, preparedOutfit = {}, onPrepareOutfit, onPreview, showPreparePanel = false }) => {
  const entries = Object.entries(wardrobe || {});
  // move abrigos/otros to end
  const head = entries.filter(([k]) => k !== 'abrigos' && k !== 'otros');
  const tail = entries.filter(([k]) => k === 'abrigos' || k === 'otros');
  const categories = [...head, ...tail];

  const [selectedItem, setSelectedItem] = useState(null);
  const [dragOverZone, setDragOverZone] = useState(null);
  const [panelOpen, setPanelOpen] = useState(showPreparePanel);

  useEffect(() => { setPanelOpen(showPreparePanel); }, [showPreparePanel]);

  const closeModal = () => setSelectedItem(null);

  const handleDelete = async (item) => {
    if (!item) return;
    if (!confirm('¿Borrar esta prenda definitivamente?')) return;
    try {
      await pb.collection('ropa').delete(item.id);
      setSelectedItem(null);
      onUpdate();
    } catch (e) { alert('Error borrando: ' + e.message); }
  };

  const handleToggleDirty = async (item) => {
    if (!item) return;
    try {
      await pb.collection('ropa').update(item.id, { dirty: !item.dirty });
      setSelectedItem(null);
      onUpdate();
    } catch (e) { alert('Error actualizando: ' + e.message); }
  };

  const handleDragStart = (e, item, category) => {
    try {
      const payload = JSON.stringify({ id: item.id, img: item.img, category });
      e.dataTransfer.setData('application/json', payload);
      e.dataTransfer.effectAllowed = 'copy';
    } catch (err) { }
  };

  const handleDrop = (e, slot) => {
    e.preventDefault();
    setDragOverZone(null);
    try {
      const data = e.dataTransfer.getData('application/json');
      if (!data) return;
      const parsed = JSON.parse(data);
      if (onPrepareOutfit) onPrepareOutfit(parsed.category || slot, { id: parsed.id, img: parsed.img });
    } catch (err) { console.error('drop err', err); }
  };

  return (
    <div className="flex h-full w-full bg-gray-50 overflow-hidden relative">
      {/* left: inventory */}
      <div className={`h-full overflow-y-auto p-4 pb-24 transition-all duration-300 ${panelOpen ? 'flex-1' : 'w-full'}`}>
        <h1 className="text-2xl font-bold text-gray-800 mb-6 text-center tracking-tight">MI ARMARIO</h1>

        {categories.length === 0 && <div className="text-center text-gray-400 mt-10">Tu armario está vacío.</div>}

        {categories.map(([categoryName, items]) => (
          <section key={categoryName} className="mb-8">
            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-widest border-b border-gray-200 pb-2 mb-4">
              {categoryName} <span className="text-gray-300 font-normal">({(items || []).length})</span>
            </h2>

            <div className={`grid gap-3 ${panelOpen ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-3 md:grid-cols-4 lg:grid-cols-5'}`}>
              {(items || []).map((item) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item, categoryName)}
                  onClick={() => setSelectedItem(item)}
                  className={`aspect-square bg-white rounded-lg shadow-sm border border-gray-100 p-2 flex items-center justify-center relative cursor-grab active:cursor-grabbing hover:shadow-md transition-all ${item.dirty ? 'opacity-50 grayscale bg-gray-100' : ''}`}
                >
                  {item.dirty && <span className="absolute top-1 right-1 text-lg">🧺</span>}
                  <div className="w-full h-full flex items-center justify-center pointer-events-none">
                    {item.img ? <img loading="lazy" src={item.img} alt="Prenda" className="w-full h-full object-contain" /> : <span className="text-xs text-gray-300">Vacío</span>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* right: prepare panel */}
      <div className={`bg-white border-l border-gray-200 h-full flex flex-col shadow-xl z-20 shrink-0 transition-all duration-300 ${panelOpen ? 'w-40 md:w-48 translate-x-0' : 'w-0 translate-x-full border-0 overflow-hidden'}`}>
        <div className="p-3 bg-gray-50 border-b border-gray-200 text-center flex justify-between items-center">
          <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest pl-2">Preparar outfit</h3>
          <button onClick={() => setPanelOpen(false)} className="text-gray-400 hover:text-black">&times;</button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2 min-w-[10rem]">
          {['top', 'bottom', 'shoes', 'extra'].map((slot) => {
            const label = slot === 'top' ? 'Parte Sup.' : slot === 'bottom' ? 'Pantalones' : slot === 'shoes' ? 'Calzado' : 'Accesorios';
            const item = preparedOutfit?.[slot];
            const isOver = dragOverZone === slot;
            return (
              <div
                key={slot}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setDragOverZone(slot); }}
                onDragLeave={() => setDragOverZone(null)}
                onDrop={(e) => handleDrop(e, slot)}
                className={`flex-1 min-h-[80px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-1 transition-colors relative ${isOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50'} ${item ? 'border-solid border-gray-200 bg-white' : ''}`}
              >
                {item?.img ? (
                  <>
                    <img src={item.img} alt={label} className="w-full h-full object-contain drop-shadow-sm" />
                    <button onClick={() => onPrepareOutfit && onPrepareOutfit(slot, null)} className="absolute top-1 right-1 bg-red-100 text-red-500 rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-500 hover:text-white transition-colors">&times;</button>
                  </>
                ) : (
                  <span className="text-[10px] font-bold text-gray-400 uppercase text-center pointer-events-none">{label}</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-3 border-t border-gray-100 flex flex-col gap-2 bg-white min-w-[10rem]">
          <button onClick={() => onPreview && onPreview(preparedOutfit)} className="w-full py-2 bg-black text-white rounded-lg text-xs font-bold hover:scale-105 transition-transform">VER PROBADOR</button>
          <button onClick={() => { if (onPrepareOutfit) ['camisetas', 'pantalones', 'zapatillas', 'sudaderas', 'abrigos'].forEach(cat => onPrepareOutfit(cat, null)); }} className="w-full py-2 bg-gray-100 text-gray-500 rounded-lg text-xs font-bold hover:bg-gray-200 transition-colors">LIMPIAR</button>
        </div>
      </div>

      {/* floating star button: shown in lower-right when panel is closed; only opens the panel (does not close it) */}
      {!panelOpen && (
        <button onClick={() => setPanelOpen(true)} className="fixed right-6 bottom-24 z-50 w-14 h-14 bg-black text-white rounded-full shadow-xl flex items-center justify-center text-2xl hover:scale-110 transition-transform active:scale-95" title="Abrir panel" aria-label="Abrir panel">
          ⭐
        </button>
      )}

      {/* modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center p-4" onClick={closeModal}>
          <div className="relative w-full flex-1 flex items-center justify-center pointer-events-none">
            {selectedItem.img && <img src={selectedItem.img} className={`max-h-[80vh] max-w-[95vw] object-contain drop-shadow-2xl ${selectedItem.dirty ? 'grayscale' : ''}`} />}
          </div>
          <div className="w-full max-w-sm mt-4 flex gap-3" onClick={(e) => e.stopPropagation()}>
            <button onClick={closeModal} className="px-4 bg-white/10 text-white py-3 rounded-lg font-bold backdrop-blur-md">Volver</button>
            <button onClick={() => handleToggleDirty(selectedItem)} className={`flex-1 py-3 rounded-lg font-bold backdrop-blur-md transition-colors ${selectedItem.dirty ? 'bg-green-500 text-white' : 'bg-orange-500 text-white'}`}>{selectedItem.dirty ? 'Marcar Lavada' : 'Mandar a Lavar'}</button>
            <button onClick={() => handleDelete(selectedItem)} className="px-4 bg-red-500/20 text-red-400 py-3 rounded-lg font-bold backdrop-blur-md border border-red-500/30">🗑️</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WardrobeGrid;