import { useState, useEffect } from "react";
import { insforge } from "./lib/insforge";
import { Producto, DetalleVenta, POSConfig, PAISES_CONFIG } from "./types";
import { ThemeToggle } from "./components/ThemeToggle";
import { ProductCard } from "./components/ProductCard";
import { InventarioSection } from "./components/InventarioSection";
import { ReportesSection } from "./components/ReportesSection";
import { ConfigSection } from "./components/ConfigSection";
import { generarBoletaPDF } from "./lib/pdfGenerator";
import { Search, ShoppingCart, Trash2, CheckCircle, Package, Store, LayoutGrid, ClipboardList, BarChart2, Settings, Loader2 } from "lucide-react";
import { clsx } from "clsx";

function App() {
  const [activeTab, setActiveTab] = useState<'pos' | 'inventario' | 'reportes' | 'config'>('pos');
  const [productos, setProductos] = useState<Producto[]>([]);
  const [carrito, setCarrito] = useState<DetalleVenta[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: 'exito' | 'error' } | null>(null);

  const [config, setConfig] = useState<POSConfig>(() => {
    const saved = localStorage.getItem('pos_config');
    if (saved) return JSON.parse(saved);
    return {
      ...PAISES_CONFIG['México'],
      nombreNegocio: "ANTIGRAVITY POS",
      generarPDF: true
    };
  });

  useEffect(() => {
    cargarProductos();
  }, [config.insforgeUrl, config.insforgeKey]);

  const cargarProductos = async () => {
    setCargando(true);
    try {
      const { data, error } = await insforge.database.from("productos").select("*").order('nombre', { ascending: true });
      if (!error) setProductos(data || []);
    } catch (err) { console.error(err); }
    setCargando(false);
  };

  const agregarAlCarrito = (producto: Producto) => {
    setCarrito((prev) => {
      const existe = prev.find((item) => item.producto_id === producto.id);
      if (existe) {
        return prev.map((item) =>
          item.producto_id === producto.id ? { ...item, cantidad: item.cantidad + 1 } : item
        );
      }
      return [
        ...prev,
        {
          producto_id: producto.id,
          nombre: producto.nombre,
          cantidad: 1,
          precio_unitario: producto.precio,
        },
      ];
    });
  };

  const eliminarDelCarrito = (id: string) => {
    setCarrito((prev) => prev.filter((item) => item.producto_id !== id));
  };

  const total = carrito.reduce((acc, item) => acc + item.cantidad * item.precio_unitario, 0);

  const finalizarVenta = async () => {
    if (carrito.length === 0) return;
    setProcesando(true);
    try {
      const { data: venta, error: errorVenta } = await insforge.database.from("ventas").insert([{ total }]).select();
      if (errorVenta) throw errorVenta;
      const ventaId = venta[0].id;

      const detalles = carrito.map(item => ({
        venta_id: ventaId,
        producto_id: item.producto_id,
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario
      }));
      await insforge.database.from("detalle_ventas").insert(detalles);

      for (const item of carrito) {
        const prod = productos.find(p => p.id === item.producto_id);
        if (prod) {
          await insforge.database.from("productos").update({ stock: prod.stock - item.cantidad }).eq('id', prod.id);
        }
      }

      if (config.generarPDF) {
        await generarBoletaPDF(venta[0], carrito, config);
      }

      setMensaje({ texto: "Venta con éxito 🎉", tipo: 'exito' });
      setCarrito([]);
      cargarProductos();
    } catch (error) {
      setMensaje({ texto: "Error en venta", tipo: 'error' });
    } finally {
      setProcesando(false);
      setTimeout(() => setMensaje(null), 3000);
    }
  };

  return (
    <div className="h-screen w-screen bg-background text-foreground flex overflow-hidden font-sans selection:bg-primary/30">
      
      {/* Sidebar - Floating Glass Style */}
      {activeTab !== 'reportes' && (
        <nav className="w-20 my-4 ml-4 rounded-[30px] glass-card flex flex-col items-center py-6 gap-8 shadow-2xl z-50">
          <div className="p-3 bg-gradient-to-br from-primary to-violet-600 text-white rounded-2xl shadow-lg ring-4 ring-primary/20 mb-2 transform hover:scale-105 transition-all">
            <Store size={26} strokeWidth={2.5} />
          </div>
          
          <div className="flex flex-col gap-5 flex-1 w-full px-3">
            <NavButton active={activeTab === 'pos'} onClick={() => setActiveTab('pos')} icon={<LayoutGrid size={22} />} label="POS" />
            <NavButton active={activeTab === 'inventario'} onClick={() => setActiveTab('inventario')} icon={<ClipboardList size={22} />} label="STK" />
            <NavButton active={(activeTab as string) === 'reportes'} onClick={() => setActiveTab('reportes')} icon={<BarChart2 size={22} />} label="REP" />
          </div>

          <div className="flex flex-col gap-6 items-center pb-2">
            <ThemeToggle />
            <NavButton active={activeTab === 'config'} onClick={() => setActiveTab('config')} icon={<Settings size={22} />} label="CFG" />
          </div>
        </nav>
      )}

      <div className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* Sleek Header */}
        {activeTab !== 'reportes' && (
          <header className="h-20 flex items-center justify-between px-8 z-40">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-black tracking-tight text-gradient">{config.nombreNegocio?.toUpperCase() || "POS"}</h1>
              <span className="text-[10px] text-primary-foreground font-bold uppercase bg-primary px-2.5 py-1 rounded-full shadow-md shadow-primary/20">{config.moneda}</span>
            </div>

            {activeTab === 'pos' && (
              <div className="flex-1 max-w-xl mx-8 relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
                <input
                  type="text"
                  placeholder="Buscar en el catálogo..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-white/50 dark:bg-black/20 backdrop-blur-md border border-border/50 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none text-sm font-medium transition-all shadow-sm"
                />
              </div>
            )}

            <div className="flex items-center gap-4">
              <div className="text-right leading-none">
                <p className="text-xs font-black">{config.simbolo} 0.00</p>
                <p className="text-[9px] text-muted-foreground uppercase font-bold mt-1">Administrador</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-violet-500 shadow-lg flex items-center justify-center font-black text-white text-xs border-2 border-primary/20 cursor-pointer hover:scale-105 transition-transform">AD</div>
            </div>
          </header>
        )}

        <main className="flex-1 flex overflow-hidden relative">
          
          {/* Floating Reportes Exit Button */}
          {activeTab === 'reportes' && (
             <button 
                onClick={() => setActiveTab('pos')}
                className="fixed bottom-8 right-8 p-4 bg-primary text-white rounded-full shadow-2xl shadow-primary/40 z-[100] hover:scale-110 active:scale-95 transition-all group"
             >
                <LayoutGrid size={24} />
             </button>
          )}

          {activeTab === 'pos' ? (
            <div className="flex-1 flex h-full overflow-hidden p-4 pt-0 gap-4">
              
              {/* Product Grid Area */}
              <section className="flex-1 overflow-y-auto pr-2 rounded-[2.5rem] bg-secondary/30 border border-border/30 p-6 custom-scrollbar shadow-inner relative">
                {cargando ? (
                   <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 opacity-60">
                     <Loader2 size={40} className="animate-spin text-primary" />
                     <p className="text-xs font-black uppercase tracking-widest text-primary">Cargando Catálogo</p>
                   </div>
                ) : (
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-6 auto-rows-max pb-32">
                    {productos.filter(p => p.nombre.toLowerCase().includes(busqueda.toLowerCase())).map((p) => (
                      <ProductCard key={p.id} producto={p} onAdd={agregarAlCarrito} config={config} />
                    ))}
                  </div>
                )}
              </section>

              {/* Glass Cart Sidebar */}
              <aside className="w-[340px] glass-card rounded-[2.5rem] flex flex-col overflow-hidden shadow-2xl border border-white/20 dark:border-white/5 relative z-20">
                <div className="p-6 pb-4 border-b border-white/10 dark:border-white/5 flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-black tracking-tight flex items-center gap-2">
                        <ShoppingCart size={20} className="text-primary" /> Orden
                      </h2>
                      <p className="text-[10px] text-muted-foreground uppercase font-bold mt-1 tracking-widest">Punto de Venta</p>
                    </div>
                    <span className="w-8 h-8 flex items-center justify-center bg-primary text-white rounded-xl font-bold text-xs shadow-lg shadow-primary/30">{carrito.length}</span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                  {carrito.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center opacity-30">
                      <Package size={80} strokeWidth={1} />
                      <p className="text-sm font-black mt-4 tracking-widest">CARRITO VACÍO</p>
                    </div>
                  ) : (
                    carrito.map((item) => (
                      <div key={item.producto_id} className="flex gap-3 p-3 bg-white/60 dark:bg-black/40 hover:bg-white dark:hover:bg-black/60 rounded-2xl border border-border/40 transition-all shadow-sm group">
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm truncate mb-1">{item.nombre}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black bg-secondary px-2 py-0.5 rounded-md text-muted-foreground">{item.cantidad}x</span>
                            <span className="text-[11px] font-bold text-primary">{config.simbolo}{item.precio_unitario.toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end justify-between">
                          <p className="font-black text-sm">{config.simbolo}{(item.cantidad * item.precio_unitario).toFixed(2)}</p>
                          <button onClick={() => eliminarDelCarrito(item.producto_id)} className="text-destructive/50 hover:text-destructive hover:bg-destructive/10 p-1.5 rounded-lg transition-colors"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-6 bg-gradient-to-t from-background via-background/95 to-transparent space-y-4">
                   <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-xl">
                     <span className="text-[11px] font-black uppercase text-muted-foreground tracking-widest">Recibo PDF</span>
                     <button 
                        onClick={() => setConfig({...config, generarPDF: !config.generarPDF})}
                        className={clsx("w-10 h-5 rounded-full relative p-0.5 transition-colors duration-300", config.generarPDF ? "bg-primary" : "bg-muted")}
                     >
                       <div className={clsx("h-4 w-4 bg-white rounded-full transition-transform duration-300 shadow-sm", config.generarPDF ? "translate-x-5" : "translate-x-0")} />
                     </button>
                   </div>

                  <div className="space-y-1 my-2 px-2">
                    <div className="flex justify-between text-xs text-muted-foreground font-medium">
                      <span>Subtotal</span>
                      <span>{config.simbolo}{(total / (1 + config.impuestoValor / 100)).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-end pt-2">
                      <span className="text-sm font-black uppercase tracking-widest text-muted-foreground">TOTAL</span>
                      <span className="text-3xl font-black text-primary tracking-tighter">{config.simbolo}{total.toFixed(2)}</span>
                    </div>
                  </div>
                  
                  <button
                    onClick={finalizarVenta}
                    disabled={carrito.length === 0 || procesando}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-primary to-violet-600 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-primary/30 hover:shadow-primary/50 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100"
                  >
                    {procesando ? <Loader2 size={20} className="animate-spin" /> : <><CheckCircle size={20} /> PROCESAR PAGO</>}
                  </button>
                </div>
              </aside>
            </div>
          ) : activeTab === 'inventario' ? (
            <InventarioSection onRefresh={cargarProductos} config={config} />
          ) : activeTab === 'reportes' ? (
            <ReportesSection config={config} />
          ) : (
            <ConfigSection config={config} onUpdate={setConfig} />
          )}
        </main>
      </div>

      {mensaje && (
        <div className={clsx(
          "fixed top-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 animate-in slide-in-from-top-4 z-[100] border backdrop-blur-md",
          mensaje.tipo === 'exito' ? 'bg-emerald-500/90 border-emerald-400 text-white' : 'bg-destructive/90 border-red-400 text-white'
        )}>
          {mensaje.tipo === 'exito' ? <CheckCircle size={18} /> : <Trash2 size={18} />}
          <span className="font-black text-xs uppercase tracking-widest">{mensaje.texto}</span>
        </div>
      )}
    </div>
  );
}

const NavButton = ({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) => (
  <button
    onClick={onClick}
    className={clsx(
      "w-full aspect-square flex flex-col items-center justify-center gap-1.5 rounded-2xl transition-all duration-300 relative group",
      active 
        ? "bg-primary text-white shadow-lg shadow-primary/30 scale-105" 
        : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
    )}
  >
    {icon}
    <span className="text-[9px] font-black uppercase tracking-wider">{label}</span>
    {active && (
      <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-primary rounded-l-full shadow-sm" />
    )}
  </button>
);

export default App;
