import React, { useEffect, useRef, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import 'swiper/css';

const ClothingSlot = ({ title, items = [], color, onChange, selectedId }) => { 
  const safeItems = items.length > 0 ? items : [{ id: null, name: "Vacío", img: null }];
  const shouldLoop = items.length > 1;
  const lastSentIdRef = useRef(null);
  
  // 1. Calculamos en qué posición está la prenda seleccionada
  const initialIndex = selectedId 
    ? safeItems.findIndex(item => item.id === selectedId) 
    : 0;

  // Si no se encuentra (devuelve -1), usamos 0
  const startIndex = initialIndex >= 0 ? initialIndex : 0;

  useEffect(() => {
    if (!onChange) return;
    // Si tenemos un selectedId, no emitimos cambio inicial para no sobrescribirlo
    if (selectedId) return;

    const first = safeItems[0];
    const firstId = first?.id ?? '__null__';
    if (lastSentIdRef.current !== firstId) {
      lastSentIdRef.current = firstId;
      onChange(first);
    }
  }, [items]); 

  // --- Lógica de Drop (Sin cambios) ---
  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    try {
      const data = e.dataTransfer.getData('application/json');
      if (!data) return;
      const parsed = JSON.parse(data);
      const dropped = { id: parsed.id, img: parsed.img, name: parsed.name || '' };
      if (onChange) onChange(dropped);
    } catch (err) { }
  };

  return (
    <div onDragOver={handleDragOver} onDrop={handleDrop} className={`flex flex-col h-full w-full border-4 ${color} rounded-xl bg-white shadow-lg overflow-hidden relative`}>
      <div className="bg-gray-50 p-1 text-center border-b border-gray-100">
        <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">{title}</h3>
      </div>
      
      <Swiper
        className="w-full h-full"
        spaceBetween={0}
        slidesPerView={1}
        loop={shouldLoop}
        initialSlide={startIndex} // <--- ESTO ES LO QUE ARREGLA LA CARGA
        onSlideChange={(swiper) => {
          const realIndex = swiper.realIndex;
          const currentItem = safeItems[realIndex];
          if (onChange) onChange(currentItem);
        }}
      >
        {safeItems.map((item, index) => (
          <SwiperSlide key={index}>
             <div className="w-full h-full flex items-center justify-center p-4 bg-white">
                {item.img 
                  ? <img loading="lazy" src={item.img} alt={item.name} className="w-full h-full object-contain drop-shadow-md select-none" />
                  : <span className="text-gray-300 text-sm font-bold">Sin Ropa</span>
                }
             </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
};

export default ClothingSlot;