import { Plus } from 'lucide-react';
import { Producto, POSConfig } from '../types';

interface Props {
  producto: Producto;
  onAdd: (p: Producto) => void;
  config: POSConfig;
}

export const ProductCard = ({ producto, onAdd, config }: Props) => {
  return (
    <div className="bg-white/70 dark:bg-black/40 backdrop-blur-md rounded-[2rem] border border-white/20 dark:border-white/5 overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-1 hover:border-primary/30 transition-all duration-300 group flex flex-col relative h-full">
      <div className="aspect-[4/3] overflow-hidden relative m-2 rounded-[1.5rem]">
        <img 
          src={producto.imagen_url || 'https://images.unsplash.com/photo-1555507036-ab1f4038808a'} 
          alt={producto.nombre} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-60"></div>
        <div className="absolute top-3 right-3 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-widest text-white border border-white/30 shadow-sm">
          {producto.categoria}
        </div>
      </div>
      
      <div className="p-5 pt-3 flex-1 flex flex-col justify-between min-h-[160px]">
        <div className="space-y-1.5">
          <h3 className="font-extrabold text-[16px] tracking-tight leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-primary transition-colors">{producto.nombre}</h3>
          <div className="flex items-center gap-2">
             <span className="text-[9px] font-black bg-secondary/80 px-2 py-0.5 rounded-full text-muted-foreground uppercase tracking-widest border border-border/50">Stock: {producto.stock}</span>
          </div>
        </div>

        <div className="flex items-end justify-between mt-auto pt-4">
          <div className="flex flex-col">
            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mb-0.5 opacity-60">Precio</span>
            <div className="flex items-baseline text-foreground">
              <span className="text-xs font-black mr-0.5 text-primary">{config.simbolo}</span>
              <span className="text-xl font-black tracking-tighter">{producto.precio.toFixed(2)}</span>
            </div>
          </div>
          <button
            onClick={() => onAdd(producto)}
            className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-violet-600 text-white hover:scale-110 transition-all duration-300 shadow-xl shadow-primary/30 flex items-center justify-center group/btn active:scale-95"
          >
            <Plus size={22} strokeWidth={3} className="group-hover/btn:rotate-90 transition-transform duration-300" />
          </button>
        </div>
      </div>
      
      {producto.stock < 5 && (
        <div className="absolute inset-0 pointer-events-none border-4 border-destructive/30 rounded-[2rem]" />
      )}
    </div>
  );
};
