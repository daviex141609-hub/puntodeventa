import { Plus } from 'lucide-react';
import { Producto, POSConfig } from '../types';

interface Props {
  producto: Producto;
  onAdd: (p: Producto) => void;
  config: POSConfig;
}

export const ProductCard = ({ producto, onAdd, config }: Props) => {
  return (
    <div className="bg-card text-card-foreground rounded-[30px] border border-border/50 overflow-hidden shadow-sm hover:shadow-xl hover:border-primary/40 transition-all group flex flex-col relative h-full">
      <div className="aspect-video overflow-hidden relative">
        <img 
          src={producto.imagen_url || 'https://images.unsplash.com/photo-1555507036-ab1f4038808a'} 
          alt={producto.nombre} 
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
        />
        <div className="absolute top-3 right-3 px-2 py-0.5 bg-background/80 backdrop-blur-md rounded-full text-[9px] font-black uppercase tracking-widest text-primary border border-primary/20">
          {producto.categoria}
        </div>
      </div>
      <div className="p-4 flex-1 flex flex-col justify-between min-h-[160px]">
        <div className="space-y-1">
          <h3 className="font-black text-[15px] tracking-tight leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-primary transition-colors">{producto.nombre}</h3>
          <div className="flex items-center gap-2">
             <span className="text-[8px] font-black bg-secondary px-1.5 py-0.5 rounded text-muted-foreground uppercase tracking-widest">Stock: {producto.stock}</span>
          </div>
        </div>

        <div className="flex items-end justify-between mt-auto pt-4">
          <div className="flex flex-col">
            <span className="text-[8px] font-black text-muted-foreground uppercase tracking-widest mb-1 opacity-50">Precio</span>
            <div className="flex items-baseline text-primary">
              <span className="text-xs font-black mr-0.5">{config.simbolo}</span>
              <span className="text-xl font-black tracking-tighter">{producto.precio.toFixed(2)}</span>
            </div>
          </div>
          <button
            onClick={() => onAdd(producto)}
            className="w-10 h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 hover:scale-110 transition-all shadow-md flex items-center justify-center group/btn active:scale-95"
          >
            <Plus size={20} strokeWidth={4} className="group-hover/btn:rotate-90 transition-transform" />
          </button>
        </div>
      </div>
      {producto.stock < 5 && (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none border-4 border-destructive/20 rounded-[35px]" />
      )}
    </div>
  );
};
