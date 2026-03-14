import { useState, useEffect } from "react";
import { insforge } from "../lib/insforge";
import { Producto, POSConfig } from "../types";
import { Plus, Trash2, Loader2, Search, Upload, Edit3, X, Save, Image as ImageIcon } from "lucide-react";
import { ImportModal } from "./ImportModal";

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
    <div className="p-4 space-y-4 animate-in fade-in duration-500 overflow-y-auto max-h-screen custom-scrollbar pb-20">
      <div className="flex justify-between items-center bg-card/40 p-4 rounded-2xl border border-border/50">
        <div>
          <h2 className="text-xl font-black tracking-tight uppercase">Almacén Central</h2>
          <p className="text-[10px] text-muted-foreground font-bold flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Control total de existencias y catálogo
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setMostrarImportar(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500/10 text-emerald-600 rounded-xl font-black text-[10px] uppercase border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
          >
            <Upload size={14} /> Importar Masivo
          </button>
          <div className="relative w-72 group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={14} />
            <input 
              placeholder="Buscar por nombre o categoría..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-background/50 border border-border rounded-xl outline-none focus:border-primary text-xs font-bold transition-all"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Formulario Lateral: Registro Rápido */}
        <div className="lg:col-span-1">
          <div className="bg-card p-5 rounded-[2rem] border border-border shadow-soft space-y-4 sticky top-0">
            <div className="flex items-center gap-2 text-primary">
              <Plus size={18} strokeWidth={3} />
              <h3 className="text-xs font-black uppercase tracking-widest">Alta de Producto</h3>
            </div>
            <form onSubmit={agregarProducto} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-muted-foreground uppercase px-1">Concepto</label>
                <input required value={nuevoProducto.nombre} onChange={e => setNuevoProducto({...nuevoProducto, nombre: e.target.value})} className="w-full p-2.5 bg-secondary/30 rounded-xl text-xs font-bold outline-none border border-transparent focus:border-primary transition-all" placeholder="Ej: Coca Cola 600ml" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-muted-foreground uppercase px-1">Precio</label>
                  <input type="number" step="0.01" required value={nuevoProducto.precio} onChange={e => setNuevoProducto({...nuevoProducto, precio: parseFloat(e.target.value)})} className="w-full p-2.5 bg-secondary/30 rounded-xl text-xs font-black outline-none" placeholder="0.00" />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-muted-foreground uppercase px-1">Stock</label>
                  <input type="number" required value={nuevoProducto.stock} onChange={e => setNuevoProducto({...nuevoProducto, stock: parseInt(e.target.value)})} className="w-full p-2.5 bg-secondary/30 rounded-xl text-xs font-black outline-none" placeholder="0" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-muted-foreground uppercase px-1">Categoría</label>
                <input required value={nuevoProducto.categoria} onChange={e => setNuevoProducto({...nuevoProducto, categoria: e.target.value})} className="w-full p-2.5 bg-secondary/30 rounded-xl text-xs font-bold outline-none" placeholder="Ej: Bebidas" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-muted-foreground uppercase px-1">Imagen (URL)</label>
                <input value={nuevoProducto.imagen_url} onChange={e => setNuevoProducto({...nuevoProducto, imagen_url: e.target.value})} className="w-full p-2.5 bg-secondary/30 rounded-xl text-[10px] font-mono outline-none" placeholder="https://..." />
              </div>
              <button className="w-full py-3 bg-primary text-white rounded-xl font-black text-xs hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 mt-4">
                <Save size={14} /> REGISTRAR AHORA
              </button>
            </form>
          </div>
        </div>

        {/* Tabla Central */}
        <div className="lg:col-span-3 bg-card rounded-[2.5rem] border border-border overflow-hidden shadow-xl">
          <table className="w-full text-left">
            <thead className="bg-secondary/40 text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em]">
              <tr>
                <th className="px-6 py-5">Visual</th>
                <th className="px-6 py-5">Identificación</th>
                <th className="px-6 py-5">Categoría</th>
                <th className="px-6 py-5">Stock</th>
                <th className="px-6 py-5">Precio</th>
                <th className="px-6 py-5 text-right">Maniobra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cargando ? (
                <tr><td colSpan={6} className="py-20 text-center"><Loader2 className="animate-spin mx-auto text-primary" size={32} /></td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-20 text-center text-xs opacity-50 font-black italic uppercase">El catálogo está vacío o no hay resultados</td></tr>
              ) : (
                filtered.map(p => (
                  <tr key={p.id} className="hover:bg-primary/[0.02] text-xs transition-colors group">
                    <td className="px-6 py-3">
                       <div className="w-12 h-12 rounded-xl border border-border shadow-sm overflow-hidden bg-secondary/20">
                          {p.imagen_url ? (
                            <img src={p.imagen_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center opacity-20"><ImageIcon size={18} /></div>
                          )}
                       </div>
                    </td>
                    <td className="px-6 py-3">
                       <p className="font-black text-sm">{p.nombre}</p>
                       <p className="text-[9px] font-mono opacity-40 uppercase">#{p.id.substring(0, 8)}</p>
                    </td>
                    <td className="px-6 py-3">
                       <span className="px-3 py-1 bg-secondary rounded-full text-[10px] font-black uppercase tracking-tighter">{p.categoria || "S/C"}</span>
                    </td>
                    <td className="px-6 py-3">
                      <span className={`font-black text-sm ${p.stock < 10 ? 'text-destructive animate-pulse' : ''}`}>
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                       <span className="font-black text-primary text-sm">{config.simbolo}{p.precio}</span>
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => setProductoEditando(p)} 
                          className="p-2.5 text-blue-500 hover:bg-blue-500 hover:text-white rounded-xl transition-all shadow-sm bg-blue-500/5 border border-blue-500/10"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button 
                          onClick={() => eliminarProducto(p.id)} 
                          className="p-2.5 text-destructive hover:bg-destructive hover:text-white rounded-xl transition-all shadow-sm bg-destructive/5 border border-destructive/10"
                        >
                          <Trash2 size={14} />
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

      {/* MODAL DE EDICIÓN */}
      {productoEditando && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xl z-[200] flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-lg rounded-[2.5rem] border border-border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-7 border-b border-border flex justify-between items-center bg-primary/5">
              <div className="flex items-center gap-3">
                 <div className="p-3 bg-primary/10 text-primary rounded-2xl"><Edit3 size={20} /></div>
                 <div>
                    <h3 className="text-xl font-black uppercase tracking-tight">Editar Producto</h3>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase opacity-60">ID: {productoEditando.id}</p>
                 </div>
              </div>
              <button 
                onClick={() => setProductoEditando(null)} 
                className="p-2.5 hover:bg-destructive hover:text-white rounded-xl transition-all"
              >
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={actualizarProducto} className="p-8 space-y-6">
              <div className="flex gap-6 items-start">
                  <div className="w-32 h-32 rounded-3xl border-2 border-dashed border-border flex flex-col items-center justify-center bg-secondary/10 shrink-0 relative overflow-hidden group">
                     {productoEditando.imagen_url ? (
                        <img src={productoEditando.imagen_url} className="w-full h-full object-cover" />
                     ) : (
                        <ImageIcon className="opacity-20" size={32} />
                     )}
                     <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <ImageIcon className="text-white" size={24} />
                     </div>
                  </div>
                  <div className="flex-1 space-y-4">
                      <div>
                        <label className="text-[10px] font-black uppercase text-muted-foreground block mb-1">Nombre del activo</label>
                        <input 
                          required 
                          value={productoEditando.nombre} 
                          onChange={e => setProductoEditando({...productoEditando, nombre: e.target.value})} 
                          className="w-full p-3 bg-secondary/50 rounded-2xl font-bold border border-transparent focus:border-primary outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black uppercase text-muted-foreground block mb-1">Categoría</label>
                        <input 
                          required 
                          value={productoEditando.categoria} 
                          onChange={e => setProductoEditando({...productoEditando, categoria: e.target.value})} 
                          className="w-full p-3 bg-secondary/50 rounded-2xl font-bold border border-transparent focus:border-primary outline-none transition-all text-xs"
                        />
                      </div>
                  </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black uppercase text-muted-foreground block mb-1">Precio Unitario</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-primary">{config.simbolo}</span>
                      <input 
                        type="number" 
                        step="0.01" 
                        required 
                        value={productoEditando.precio} 
                        onChange={e => setProductoEditando({...productoEditando, precio: parseFloat(e.target.value)})} 
                        className="w-full pl-10 pr-4 py-3 bg-secondary/50 rounded-2xl font-black border border-transparent focus:border-primary outline-none text-lg tracking-tighter"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-muted-foreground block mb-1">Stock Disponible</label>
                    <input 
                      type="number" 
                      required 
                      value={productoEditando.stock} 
                      onChange={e => setProductoEditando({...productoEditando, stock: parseInt(e.target.value)})} 
                      className="w-full px-4 py-3 bg-secondary/50 rounded-2xl font-black border border-transparent focus:border-primary outline-none text-lg tracking-tighter text-center"
                    />
                  </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase text-muted-foreground block mb-1">URL de Imagen</label>
                <div className="relative">
                    <ImageIcon className="absolute left-4 top-1/2 -translate-y-1/2 opacity-20" size={16} />
                    <input 
                      value={productoEditando.imagen_url || ""} 
                      onChange={e => setProductoEditando({...productoEditando, imagen_url: e.target.value})} 
                      placeholder="Pega la URL aquí..."
                      className="w-full pl-10 pr-4 py-3 bg-secondary/50 rounded-2xl font-mono text-[10px] border border-transparent focus:border-primary outline-none"
                    />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setProductoEditando(null)} 
                    className="flex-1 py-4 font-black uppercase text-xs opacity-50 hover:bg-secondary rounded-2xl transition-all"
                  >
                    Descartar
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] py-4 bg-primary text-white font-black uppercase text-xs rounded-2xl shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    <Save size={16} /> Aplicar Cambios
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
