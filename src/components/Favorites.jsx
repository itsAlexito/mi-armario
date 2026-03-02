import React, { useEffect, useState } from 'react';

// Muestra outfits guardados. Recibe `pb` (cliente PocketBase), `onDeleteSuccess` y `onTryOutfit`.
const Favorites = ({ pb, onDeleteSuccess, onTryOutfit }) => {
  const [loading, setLoading] = useState(true);
  const [outfits, setOutfits] = useState([]);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null); // outfit id abierto en modal

  useEffect(() => {
    let mounted = true;

    async function loadOutfits() {
      setLoading(true);
      try {
        // Obtener la lista de outfits
        const records = await pb.collection('outfits').getFullList({ sort: '-created' });

        // Para cada outfit, resolver los ids de ropa (top/bottom/shoes/extra)
        const resolved = await Promise.all(records.map(async (r) => {
          const fetchItem = async (idOrObj) => {
            if (!idOrObj) return null;
            const id = (typeof idOrObj === 'object' && idOrObj !== null) ? idOrObj.id : idOrObj;
            if (!id) return null;
            try {
              // Prevent PocketBase client's autocancel behavior by using a null requestKey
              return await pb.collection('ropa').getOne(id, { requestKey: null });
            } catch (e) {
              // If request was autocancelled, attempt one short retry
              const isAuto = e && e.message && e.message.toLowerCase().includes('autocancel');
              if (isAuto) {
                try {
                  return await pb.collection('ropa').getOne(id, { requestKey: null });
                } catch (err2) {
                  console.warn('Favorites: retry failed resolving prenda', { idOrObj, err2 });
                  return null;
                }
              }
              console.warn('Favorites: no se pudo resolver prenda', { idOrObj, e });
              return null;
            }
          };

          const [top, bottom, shoes, extra] = await Promise.all([
            fetchItem(r.top),
            fetchItem(r.bottom),
            fetchItem(r.shoes),
            fetchItem(r.extra)
          ]);

          const mapItem = (rec) => rec ? ({ id: rec.id, img: rec.img ? pb.files.getURL(rec, rec.img) : null }) : null;

          return {
            id: r.id,
            created: r.created,
            // resolved items (may be null if fetch failed)
            top: mapItem(top),
            bottom: mapItem(bottom),
            shoes: mapItem(shoes),
            extra: mapItem(extra),
            // keep raw ids so we can fall back if resolution failed
            topId: r.top || null,
            bottomId: r.bottom || null,
            shoesId: r.shoes || null,
            extraId: r.extra || null,
          };
        }));

        if (mounted) setOutfits(resolved);
      } catch (err) {
        if (mounted) setError(err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadOutfits();

    return () => { mounted = false };
  }, [pb]);

  const handleDelete = async (id) => {
    if (!confirm('Eliminar este outfit de favoritos?')) return;
    try {
      await pb.collection('outfits').delete(id);
      setOutfits(prev => prev.filter(o => o.id !== id));
      if (onDeleteSuccess) onDeleteSuccess();
    } catch (e) {
      alert('Error borrando: ' + e.message);
    }
  };

  const handleTry = (outfit) => {
    if (typeof onTryOutfit === 'function') {
      // Ensure we always pass objects with `id` for each slot so App can update safely
      const ensureField = (resolved, rawId) => resolved ? resolved : (rawId ? { id: rawId, img: null } : null);
      const toPass = {
        id: outfit.id,
        top: ensureField(outfit.top, outfit.topId),
        bottom: ensureField(outfit.bottom, outfit.bottomId),
        shoes: ensureField(outfit.shoes, outfit.shoesId),
        extra: ensureField(outfit.extra, outfit.extraId),
      };
      console.info('Favorites: trying outfit', toPass);
      onTryOutfit(toPass);
    }
  };

  // Exportar como PNG: compone una imagen con top/bottom/shoes/extra en fila
  const exportOutfitPNG = async (outfit) => {
    try {
      const imgs = [outfit.top, outfit.bottom, outfit.shoes, outfit.extra].filter(Boolean);
      const loaded = await Promise.all(imgs.map(i => new Promise((res, rej) => {
        const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => res(img); img.onerror = rej; img.src = i.img;
      })));

      const size = 400;
      const canvas = document.createElement('canvas');
      canvas.width = loaded.length * size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      loaded.forEach((img, idx) => {
        ctx.drawImage(img, idx * size, 0, size, size);
      });
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url; a.download = `outfit-${outfit.id}.png`; a.click();
    } catch (e) {
      alert('No se pudo exportar: ' + e.message);
    }
  };

  if (loading) return <div className="p-6">Cargando favoritos...</div>;
  if (error) return <div className="p-6 text-red-500">Error cargando favoritos.</div>;

  if (outfits.length === 0) return <div className="p-6">No tienes outfits guardados aún.</div>;

  return (
    <>
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {outfits.map(o => (
          <div key={o.id} className="bg-white shadow rounded-lg p-3 flex flex-col gap-2">
            <div className="flex gap-2 items-center">
              <div className="w-20 h-20 bg-gray-50 rounded overflow-hidden flex items-center justify-center border">
                {o.top?.img ? <img loading="lazy" src={o.top.img} alt="top" className="w-full h-full object-contain" /> : <span className="text-xs text-gray-300">-</span>}
              </div>
              <div className="w-20 h-20 bg-gray-50 rounded overflow-hidden flex items-center justify-center border">
                {o.bottom?.img ? <img loading="lazy" src={o.bottom.img} alt="bottom" className="w-full h-full object-contain" /> : <span className="text-xs text-gray-300">-</span>}
              </div>
              <div className="w-20 h-20 bg-gray-50 rounded overflow-hidden flex items-center justify-center border">
                {o.shoes?.img ? <img loading="lazy" src={o.shoes.img} alt="shoes" className="w-full h-full object-contain" /> : <span className="text-xs text-gray-300">-</span>}
              </div>
              <div className="w-20 h-20 bg-gray-50 rounded overflow-hidden flex items-center justify-center border">
                {o.extra?.img ? <img loading="lazy" src={o.extra.img} alt="extra" className="w-full h-full object-contain" /> : <span className="text-xs text-gray-300">-</span>}
              </div>
            </div>
            <div className="flex justify-between items-center">
              <div className="text-xs text-gray-500">Guardado: {new Date(o.created).toLocaleString()}</div>
              <div className="flex gap-2">
                <button onClick={() => { setOpen(o.id); }} className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm">Ver</button>
                <button onClick={() => { exportOutfitPNG(o); }} className="px-3 py-1 bg-blue-50 text-blue-700 rounded text-sm">Exportar</button>
                <button onClick={() => handleTry(o)} className="px-3 py-1 bg-green-50 text-green-700 rounded text-sm">Probar</button>
                <button onClick={() => handleDelete(o.id)} className="px-3 py-1 bg-red-50 text-red-600 rounded text-sm">Eliminar</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal ampliado */}
      {open && (() => {
        const o = outfits.find(x => x.id === open);
        if (!o) return null;
        return (
          <div className="fixed inset-0 z-[120] bg-black/80 flex items-center justify-center p-4" onClick={() => setOpen(null)}>
            <div className="bg-white rounded-xl max-w-3xl w-full p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex gap-4">
                <div className="w-1/2 grid grid-cols-2 gap-2">
                  {[o.top, o.bottom, o.shoes, o.extra].map((it, idx) => (
                    <div key={idx} className="w-full h-48 bg-gray-50 rounded overflow-hidden flex items-center justify-center border">
                      {it?.img ? <img loading="lazy" src={it.img} className="w-full h-full object-contain" /> : <span className="text-gray-300">-</span>}
                    </div>
                  ))}
                </div>
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold">Outfit</h3>
                    <p className="text-sm text-gray-500">Guardado: {new Date(o.created).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { handleTry(o); setOpen(null); }} className="flex-1 py-2 bg-green-600 text-white rounded">Probar</button>
                    <button onClick={() => exportOutfitPNG(o)} className="flex-1 py-2 bg-blue-600 text-white rounded">Exportar PNG</button>
                    <button onClick={() => { handleDelete(o.id); setOpen(null); }} className="flex-1 py-2 bg-red-600 text-white rounded">Eliminar</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
};

export default Favorites;
