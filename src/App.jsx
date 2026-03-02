import React, { useState, useEffect } from 'react';
import ClothingSlot from './components/ClothingSlot';
import WardrobeGrid from './components/WardrobeGrid';
import UploadModal from './components/UploadModal';
import Favorites from './components/Favorites';
import { pb } from './lib/pocketbase';

function App() {
  const [currentView, setCurrentView] = useState('grid');
  const [showLeftPanel, setShowLeftPanel] = useState(false);
  const [showRightPanel, setShowRightPanel] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0); 

  const [wardrobe, setWardrobe] = useState({
    abrigos: [], otros: [], camisetas: [], pantalones: [], zapatillas: [], sudaderas: [], calcetines: []
  });

  const [currentOutfit, setCurrentOutfit] = useState({ 
    top: null, bottom: null, shoes: null, extra: null 
  });

  const saveOutfit = async () => {
    // Normalizar: aceptar tanto objetos {id,...} como simples id-string
    const getId = (v) => (v && typeof v === 'object') ? v.id : v;
    // Primero intentamos leer lo que ya tiene currentOutfit (puede ser parcial)
    const maybeTop = getId(currentOutfit.top);
    const maybeBottom = getId(currentOutfit.bottom);
    const maybeShoes = getId(currentOutfit.shoes);
    const maybeExtra = getId(currentOutfit.extra) || null;

    try {
      // If we have an existing outfit id, fetch its stored fields as fallback
      let stored = null;
      if (currentOutfit.id) {
        try {
          stored = await pb.collection('outfits').getOne(currentOutfit.id);
        } catch (e) {
          // ignore fetch error, continue with what we have
          console.warn('Could not fetch original outfit for fallback', e);
        }
      }

      // final ids: prefer currentOutfit values, fallback to stored values
      const finalTop = maybeTop || (stored ? stored.top : null);
      const finalBottom = maybeBottom || (stored ? stored.bottom : null);
      const finalShoes = maybeShoes || (stored ? stored.shoes : null);
      const finalExtra = maybeExtra || (stored ? stored.extra : null);

      // Verificamos que haya ropa seleccionada (IDs válidos)
      if (!finalTop || !finalBottom || !finalShoes) {
        return alert("¡Espera! Elige un outfit completo antes de guardar.");
      }

      // ALWAYS create a new favorite (never update existing)
      const created = await pb.collection('outfits').create({
        top: finalTop,
        bottom: finalBottom,
        shoes: finalShoes,
        extra: finalExtra
      });
      // update current state to reference the newly created favorite (optional)
      setCurrentOutfit(prev => ({ ...prev, id: created.id }));
      alert(`¡Outfit guardado en favoritos! (id: ${created.id})`);

      // Refrescar datos
      handleRefresh();
    } catch (error) {
      console.error('Error guardando outfit', { currentOutfit, topId, bottomId, shoesId, extraId, error });
      alert("Error guardando: " + (error?.message || error));
    }
  };

  const handleRefresh = () => setRefreshTrigger(prev => prev + 1);

  useEffect(() => {
    async function loadWardrobe() {
      try {
        const records = await pb.collection('ropa').getFullList({ sort: '-created', requestKey: null });
        const newWardrobe = { abrigos: [], otros: [], camisetas: [], pantalones: [], zapatillas: [], sudaderas: [], calcetines: [] };

        records.forEach((record) => {
          const cleanCategory = record.categoria ? record.categoria.toLowerCase().trim() : "otros";
          const imgUrl = record.img ? pb.files.getURL(record, record.img) : null;
          const item = { id: record.id, name: "", img: imgUrl, dirty: record.dirty, originalRecord: record };

          if (newWardrobe[cleanCategory]) newWardrobe[cleanCategory].push(item);
          else newWardrobe.otros.push(item);
        });
        setWardrobe(newWardrobe);
      } catch (error) { if (error.status !== 0) console.error("Error:", error); }
    }
    loadWardrobe();
  }, [refreshTrigger]);

  return (
    <div className="h-screen w-screen bg-gray-50 overflow-hidden relative flex flex-col font-sans">
      
      {/* EL BOTÓN DE SUBIR: oculto en la vista 'Armario' para evitar solapamientos */}
      {currentView !== 'grid' && <UploadModal onUploadSuccess={handleRefresh} />}

      {/* NAVBAR */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex justify-center gap-4 z-50 shadow-sm shrink-0 h-16">
        <button onClick={() => setCurrentView('mixer')} className={`px-6 py-1 rounded-full text-sm font-bold transition-all ${currentView === 'mixer' ? 'bg-gray-800 text-white shadow-md' : 'bg-gray-100 text-gray-500'}`}>Probador</button>
        <button onClick={() => setCurrentView('grid')} className={`px-6 py-1 rounded-full text-sm font-bold transition-all ${currentView === 'grid' ? 'bg-gray-800 text-white shadow-md' : 'bg-gray-100 text-gray-500'}`}>Armario</button>
        <button onClick={() => setCurrentView('favorites')} className={`px-6 py-1 rounded-full text-sm font-bold transition-all ${currentView === 'favorites' ? 'bg-gray-800 text-white shadow-md' : 'bg-gray-100 text-gray-500'}`}>Favoritos</button>
      </div>

      <div className="flex-1 relative overflow-hidden">
        
        {/* --- VISTA ARMARIO --- */}
        {currentView === 'grid' && (
          <WardrobeGrid 
            wardrobe={wardrobe} 
            onUpdate={handleRefresh}
            preparedOutfit={currentOutfit}
            onPrepareOutfit={(categoryOrZone, item) => {
              const map = { camisetas: 'top', pantalon: 'bottom', pantalones: 'bottom', zapatillas: 'shoes', sudaderas: 'extra', abrigos: 'extra', otros: 'extra', top: 'top', bottom: 'bottom', shoes: 'shoes', extra: 'extra' };
              const field = map[categoryOrZone] || 'extra';
              if (!item) setCurrentOutfit(prev => ({ ...prev, [field]: null }));
              else setCurrentOutfit(prev => ({ ...prev, [field]: item }));
            }}
            onPreview={(prepared) => { if (prepared) setCurrentOutfit(prepared); setCurrentView('mixer'); }}
          />
        )}

        {/* --- VISTA FAVORITOS --- */}
        {currentView === 'favorites' && (
          <Favorites 
            pb={pb} 
            onDeleteSuccess={handleRefresh} 
            onTryOutfit={(outfit) => { setCurrentOutfit(outfit); setCurrentView('mixer'); }}
          />
        )}

        {/* --- VISTA PROBADOR (MIXER) --- */}
        {currentView === 'mixer' && (
          <div className="h-full w-full max-w-md mx-auto relative flex flex-col p-4">
            
            {/* Preview flotante eliminado por motivos de UX (provocaba solapamientos en la vista Probador) */}

            {/* --- AQUÍ ESTABA EL ERROR ANTES: TODO ESTO DEBE ESTAR DENTRO DEL MIXER --- */}

            {/* Botones laterales (Paneles) */}
            <button onClick={() => setShowLeftPanel(true)} className="absolute left-0 top-1/2 bg-white/90 shadow-md p-3 rounded-r-xl z-20 border border-l-0 text-blue-500">🧥</button>
            <button onClick={() => setShowRightPanel(true)} className="absolute right-0 top-1/2 bg-white/90 shadow-md p-3 rounded-l-xl z-20 border border-r-0 text-orange-500">🧶</button>

            {/* Panel izquierdo */}
            <div className={`absolute top-0 left-0 h-full w-3/4 max-w-xs bg-white shadow-2xl z-40 transition-transform duration-300 ${showLeftPanel ? 'translate-x-0' : '-translate-x-full'}`}>
              <div className="p-4 h-full flex flex-col gap-4">
                <button onClick={() => setShowLeftPanel(false)} className="self-end text-2xl text-gray-400">&times;</button>
                <div className="h-1/2"><ClothingSlot title="Abrigos" items={wardrobe.abrigos} color="border-blue-200" selectedId={currentOutfit.extra?.id} onChange={(item) => setCurrentOutfit(prev => ({ ...prev, extra: item }))} /></div>
                <div className="h-1/2"><ClothingSlot title="Otros" items={wardrobe.otros} color="border-purple-200" onChange={(item) => setCurrentOutfit(prev => ({ ...prev, extra: item }))} /></div>
              </div>
            </div>

            {/* Panel derecho */}
            <div className={`absolute top-0 right-0 h-full w-3/4 max-w-xs bg-white shadow-2xl z-40 transition-transform duration-300 ${showRightPanel ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="p-4 h-full flex flex-col gap-4">
                <button onClick={() => setShowRightPanel(false)} className="self-start text-2xl text-gray-400">&times;</button>
                <div className="h-1/2"><ClothingSlot title="Sudaderas" items={wardrobe.sudaderas} color="border-orange-200" selectedId={currentOutfit.extra?.id} onChange={(item) => setCurrentOutfit(prev => ({ ...prev, extra: item }))} /></div>
                <div className="h-1/2"><ClothingSlot title="Calcetines" items={wardrobe.calcetines} color="border-yellow-200" /></div>
              </div>
            </div>

            {/* Overlay */}
            {(showLeftPanel || showRightPanel) && (
              <div className="absolute inset-0 bg-black/50 z-30" onClick={() => { setShowLeftPanel(false); setShowRightPanel(false); }} />
            )}

            {/* BOTÓN GUARDAR FAVORITO */}
            <button 
              onClick={saveOutfit}
              className="absolute top-6 right-6 z-30 bg-white/80 p-3 rounded-full shadow-lg text-red-500 text-2xl hover:scale-110 transition-transform border border-red-100"
              title="Guardar Outfit"
            >
              ❤️
            </button>

            {/* SLOTS PRINCIPALES (Torso, Piernas, Pies) */}
            <div className="flex flex-col h-full gap-2">
              <div className="flex-1 min-h-0">
                <ClothingSlot 
                    title="Torso" 
                    items={wardrobe.camisetas.filter(i => !i.dirty)} 
                    color="border-green-400" 
                    selectedId={currentOutfit.top?.id} // Pasamos ID para que el slide se coloque bien
                    onChange={(item) => setCurrentOutfit(prev => ({ ...prev, top: item }))} 
                />
              </div>
              <div className="flex-1 min-h-0">
                <ClothingSlot 
                    title="Piernas" 
                    items={wardrobe.pantalones.filter(i => !i.dirty)} 
                    color="border-green-400" 
                    selectedId={currentOutfit.bottom?.id}
                    onChange={(item) => setCurrentOutfit(prev => ({ ...prev, bottom: item }))} 
                />
              </div>
              <div className="flex-1 min-h-0">
                <ClothingSlot 
                    title="Pies" 
                    items={wardrobe.zapatillas.filter(i => !i.dirty)} 
                    color="border-green-400" 
                    selectedId={currentOutfit.shoes?.id}
                    onChange={(item) => setCurrentOutfit(prev => ({ ...prev, shoes: item }))} 
                />
              </div>
            </div>
            {/* --- FIN DEL BLOQUE MIXER --- */}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;