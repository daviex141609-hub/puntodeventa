import { useState, useEffect } from "react";
import { insforge } from "../lib/insforge";
import { Producto, POSConfig } from "../types";
import { Plus, Trash2, Loader2, Search, Upload, Edit3, X, Save, Image as ImageIcon, Box } from "lucide-react";
import { ImportModal } from "./ImportModal";
import { clsx } from "clsx";

export const InventarioSection = ({ onRefresh, config }: { onRefresh: () => void, config: POSConfig }) => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [mostrarImportar, setMostrarImportar] = useState(false);
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  
  const [nuevoProducto, setNuevoProducto] = useState({ 
    nombre: '', precio: 0, stock: 0, categoria: '', imagen_url: ''
  });

  useEffect(() => { cargarInventario(); }, []);

  const cargarInventario = async () => {
    setCargando(true);
    const { data, error } = await insforge.database.from("productos").select("*").order('nombre', { ascending: true });
    if (!error) setProductos(data || []);
    setCargando(false);
  };

  const agregarProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await insforge.database.from("productos").insert([nuevoProducto]);
    if (!error) {
      setNuevoProducto({ nombre: '', precio: 0, stock: 0, categoria: '', imagen_url: '' });
      cargarInventario();
      onRefresh();
    }
  };

  const actualizarProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoEditando) return;

    const { error } = await insforge.database
      .from("productos")
      .update({
        nombre: productoEditando.nombre,
        precio: productoEditando.precio,
        stock: productoEditando.stock,
        categoria: productoEditando.categoria,
        imagen_url: productoEditando.imagen_url
      })
      .eq('id', productoEditando.id);

    if (!error) {
      setProductoEditando(null);
      cargarInventario();
      onRefresh();
    }
  };

  const handleImport = async (data: any[]) => {
    const { error } = await insforge.database.from("productos").insert(data);
    if (!error) {
      cargarInventario();
      onRefresh();
      setMostrarImportar(false);
    }
  };

  const eliminarProducto = async (id: string) => {
    if (!confirm("¿Estás seguro de eliminar este producto?")) return;
    const { error } = await insforge.database.from("productos").delete().eq('id', id);
    if (!error) { cargarInventario(); onRefresh(); }
  };

  const filtered = productos.filter(p => 
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()) || 
    p.categoria?.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="p-8 space-y-6 animate-in fade-in duration-500 overflow-y-auto max-h-screen custom-scrollbar pb-32">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center glass-card p-6 rounded-[2.5rem] border border-white/20 dark:border-white/5 gap-4 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-2xl shadow-lg shadow-emerald-500/20 text-white">
             <Box size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight uppercase">Almacén Central</h2>
            <p className="text-xs text-muted-foreground font-bold flex items-center gap-2 mt-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
              Gestión total de inventario y existencias
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          <button 
            onClick={() => setMostrarImportar(true)}
            className="flex items-center gap-2 px-6 py-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl font-black text-xs uppercase border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all duration-300 shadow-sm hover:shadow-emerald-500/30 whitespace-nowrap"
          >
            <Upload size={16} /> Importar Datos
          </button>
          <div className="relative flex-1 md:w-80 group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={16} />
            <input 
              placeholder="Buscar por nombre o categoría..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white/50 dark:bg-black/20 border border-border/50 rounded-2xl outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 text-sm font-medium transition-all shadow-sm"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        
        {/* Formulario Lateral: Registro Rápido */}
        <div className="xl:col-span-1">
          <div className="glass-card p-6 rounded-[2.5rem] border border-white/20 dark:border-white/5 shadow-xl space-y-6 sticky top-4">
            <div className="flex items-center gap-3 text-primary">
              <div className="p-2 bg-primary/10 rounded-xl">
                 <Plus size={20} className="text-primary" strokeWidth={3} />
              </div>
              <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Alta Rápida</h3>
            </div>
            
            <form onSubmit={agregarProducto} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Concepto</label>
                <input required value={nuevoProducto.nombre} onChange={e => setNuevoProducto({...nuevoProducto, nombre: e.target.value})} className="w-full px-4 py-3 bg-white/60 dark:bg-black/20 backdrop-blur-md rounded-2xl text-sm font-bold outline-none border border-border/50 focus:border-primary transition-all shadow-sm" placeholder="Ej: Coca Cola 600ml" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Precio</label>
                  <input type="number" step="0.01" required value={nuevoProducto.precio} onChange={e => setNuevoProducto({...nuevoProducto, precio: parseFloat(e.target.value)})} className="w-full px-4 py-3 bg-white/60 dark:bg-black/20 backdrop-blur-md rounded-2xl text-sm font-black outline-none border border-border/50 focus:border-primary transition-all shadow-sm" placeholder="0.00" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Stock</label>
                  <input type="number" required value={nuevoProducto.stock} onChange={e => setNuevoProducto({...nuevoProducto, stock: parseInt(e.target.value)})} className="w-full px-4 py-3 bg-white/60 dark:bg-black/20 backdrop-blur-md rounded-2xl text-sm font-black outline-none border border-border/50 focus:border-primary transition-all shadow-sm" placeholder="0" />
                </div>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Categoría</label>
                <input required value={nuevoProducto.categoria} onChange={e => setNuevoProducto({...nuevoProducto, categoria: e.target.value})} className="w-full px-4 py-3 bg-white/60 dark:bg-black/20 backdrop-blur-md rounded-2xl text-sm font-bold outline-none border border-border/50 focus:border-primary transition-all shadow-sm" placeholder="Ej: Bebidas" />
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest px-1">Imagen (URL)</label>
                <input value={nuevoProducto.imagen_url} onChange={e => setNuevoProducto({...nuevoProducto, imagen_url: e.target.value})} className="w-full px-4 py-3 bg-white/60 dark:bg-black/20 backdrop-blur-md rounded-2xl text-[11px] font-mono outline-none border border-border/50 focus:border-primary transition-all shadow-sm text-muted-foreground" placeholder="https://..." />
              </div>
              
              <button className="w-full py-4 mt-2 bg-gradient-to-r from-primary to-violet-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] transition-all duration-300 shadow-xl shadow-primary/30 flex items-center justify-center gap-2 active:scale-95">
                <Save size={16} /> Agregar Producto
              </button>
            </form>
          </div>
        </div>

        {/* Tabla Central */}
        <div className="xl:col-span-3 glass-card rounded-[2.5rem] border border-white/20 dark:border-white/5 overflow-hidden shadow-2xl flex flex-col h-[calc(100vh-140px)]">
          <div className="flex-1 overflow-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead className="bg-secondary/40 backdrop-blur-xl text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-8 py-5">Visual</th>
                  <th className="px-8 py-5">Identificación</th>
                  <th className="px-8 py-5">Categoría</th>
                  <th className="px-8 py-5">Disponibilidad</th>
                  <th className="px-8 py-5">Valor</th>
                  <th className="px-8 py-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {cargando ? (
                  <tr><td colSpan={6} className="py-32 text-center"><Loader2 className="animate-spin mx-auto text-primary" size={40} /></td></tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-32 text-center">
                      <div className="flex flex-col items-center opacity-40">
                         <Box size={48} className="mb-4" />
                         <p className="text-sm font-black tracking-widest uppercase">No hay productos encontrados</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map(p => (
                    <tr key={p.id} className="hover:bg-white/40 dark:hover:bg-black/20 transition-colors duration-200 group">
                      <td className="px-8 py-4">
                         <div className="w-14 h-14 rounded-2xl border border-white/10 dark:border-white/5 shadow-md overflow-hidden bg-white/50 dark:bg-black/40">
                            {p.imagen_url ? (
                              <img src={p.imagen_url} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center opacity-20"><ImageIcon size={20} /></div>
                            )}
                         </div>
                      </td>
                      <td className="px-8 py-4">
                         <p className="font-extrabold text-[15px]">{p.nombre}</p>
                         <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider mt-1 opacity-60">#{p.id.substring(0, 8)}</p>
                      </td>
                      <td className="px-8 py-4">
                         <span className="px-3 py-1 bg-secondary/80 border border-border/50 rounded-full text-[10px] font-black uppercase tracking-widest text-muted-foreground">{p.categoria || "S/C"}</span>
                      </td>
                      <td className="px-8 py-4">
                        <div className="flex items-center gap-2">
                          <span className={clsx("w-2 h-2 rounded-full", p.stock < 10 ? 'bg-destructive animate-pulse' : 'bg-emerald-500')} />
                          <span className={clsx("font-black text-[15px]", p.stock < 10 ? 'text-destructive' : 'text-foreground')}>
                            {p.stock} <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest ml-1">uds</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-4">
                         <span className="font-black text-primary text-[15px] bg-primary/10 px-3 py-1 rounded-xl">{config.simbolo}{p.precio.toFixed(2)}</span>
                      </td>
                      <td className="px-8 py-4">
                        <div className="flex justify-end gap-3 opacity-60 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => setProductoEditando(p)} 
                            className="p-2.5 text-blue-500 hover:bg-blue-500 hover:text-white rounded-xl transition-all duration-300 shadow-sm bg-blue-500/10 border border-blue-500/20 hover:shadow-blue-500/30 hover:-translate-y-0.5"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button 
                            onClick={() => eliminarProducto(p.id)} 
                            className="p-2.5 text-destructive hover:bg-destructive hover:text-white rounded-xl transition-all duration-300 shadow-sm bg-destructive/10 border border-destructive/20 hover:shadow-destructive/30 hover:-translate-y-0.5"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL DE EDICIÓN CON ESTILO PREMIUM */}
      {productoEditando && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xl z-[200] flex items-center justify-center p-4">
          <div className="bg-white/90 dark:bg-[#09090b]/90 backdrop-blur-2xl w-full max-w-2xl rounded-[3rem] border border-white/20 dark:border-white/10 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-border/50 flex justify-between items-center bg-secondary/30">
              <div className="flex items-center gap-4">
                 <div className="p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/30"><Edit3 size={24} /></div>
                 <div>
                    <h3 className="text-2xl font-black uppercase tracking-tight text-foreground">Editar Producto</h3>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1 opacity-80">Ref: {productoEditando.id}</p>
                 </div>
              </div>
              <button 
                onClick={() => setProductoEditando(null)} 
                className="w-10 h-10 flex items-center justify-center hover:bg-destructive hover:text-white rounded-full transition-all bg-secondary"
              >
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={actualizarProducto} className="p-10 space-y-8">
              <div className="flex gap-8 items-start">
                  <div className="w-40 h-40 rounded-[2rem] border-2 border-dashed border-border flex flex-col items-center justify-center bg-secondary/30 shrink-0 relative overflow-hidden group shadow-inner">
                     {productoEditando.imagen_url ? (
                        <img src={productoEditando.imagen_url} className="w-full h-full object-cover" />
                     ) : (
                        <ImageIcon className="opacity-20 text-muted-foreground" size={40} />
                     )}
                     <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <ImageIcon className="text-white" size={32} />
                     </div>
                  </div>
                  <div className="flex-1 space-y-5">
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2 px-1">Título del Activo</label>
                        <input 
                          required 
                          value={productoEditando.nombre} 
                          onChange={e => setProductoEditando({...productoEditando, nombre: e.target.value})} 
                          className="w-full px-5 py-3.5 bg-secondary/50 rounded-2xl font-bold border border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2 px-1">Clasificación</label>
                        <input 
                          required 
                          value={productoEditando.categoria} 
                          onChange={e => setProductoEditando({...productoEditando, categoria: e.target.value})} 
                          className="w-full px-5 py-3.5 bg-secondary/50 rounded-2xl font-bold border border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all text-sm"
                        />
                      </div>
                  </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2 px-1">Valor Unitario</label>
                    <div className="relative">
                      <span className="absolute left-5 top-1/2 -translate-y-1/2 font-black text-primary text-xl">{config.simbolo}</span>
                      <input 
                        type="number" 
                        step="0.01" 
                        required 
                        value={productoEditando.precio} 
                        onChange={e => setProductoEditando({...productoEditando, precio: parseFloat(e.target.value)})} 
                        className="w-full pl-12 pr-5 py-4 bg-secondary/50 rounded-2xl font-black border border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none text-xl tracking-tighter"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2 px-1">Unidades Físicas</label>
                    <input 
                      type="number" 
                      required 
                      value={productoEditando.stock} 
                      onChange={e => setProductoEditando({...productoEditando, stock: parseInt(e.target.value)})} 
                      className="w-full px-5 py-4 bg-secondary/50 rounded-2xl font-black border border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none text-xl tracking-tighter text-center"
                    />
                  </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground block mb-2 px-1">Origen Multimedia (URL)</label>
                <div className="relative">
                    <ImageIcon className="absolute left-5 top-1/2 -translate-y-1/2 opacity-30" size={18} />
                    <input 
                      value={productoEditando.imagen_url || ""} 
                      onChange={e => setProductoEditando({...productoEditando, imagen_url: e.target.value})} 
                      placeholder="https://..."
                      className="w-full pl-12 pr-5 py-4 bg-secondary/50 rounded-2xl font-mono text-xs border border-border/50 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none text-muted-foreground"
                    />
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                  <button 
                    type="button"
                    onClick={() => setProductoEditando(null)} 
                    className="flex-1 py-4 font-black uppercase tracking-widest text-xs text-muted-foreground bg-secondary hover:bg-secondary/70 rounded-2xl transition-all"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] py-4 bg-gradient-to-r from-primary to-violet-600 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-primary/30 hover:shadow-primary/50 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    <Save size={18} /> Guardar Cambios
                  </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {mostrarImportar && (
        <ImportModal 
            onImport={handleImport}
            onClose={() => setMostrarImportar(false)}
        />
      )}
    </div>
  );
};
