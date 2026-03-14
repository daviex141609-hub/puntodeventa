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
    <div className="h-screen bg-background text-foreground flex overflow-hidden">
      {/* Mini Sidebar - Hidden in Reportes for True Fullscreen */}
      {activeTab !== 'reportes' && (
        <nav className="w-16 border-r border-border bg-card/80 backdrop-blur-lg flex flex-col items-center py-6 gap-6 shadow-xl z-50">
          <div className="p-2.5 bg-primary text-white rounded-xl shadow-lg ring-2 ring-primary/20 mb-4">
            <Store size={24} />
          </div>
          
          <div className="flex flex-col gap-4 flex-1">
            <NavButton active={activeTab === 'pos'} onClick={() => setActiveTab('pos')} icon={<LayoutGrid size={20} />} label="POS" />
            <NavButton active={activeTab === 'inventario'} onClick={() => setActiveTab('inventario')} icon={<ClipboardList size={20} />} label="STK" />
            <NavButton active={(activeTab as string) === 'reportes'} onClick={() => setActiveTab('reportes')} icon={<BarChart2 size={20} />} label="REP" />
          </div>

          <div className="flex flex-col gap-4 items-center">
            <ThemeToggle />
            <NavButton active={activeTab === 'config'} onClick={() => setActiveTab('config')} icon={<Settings size={20} />} label="CFG" />
          </div>
        </nav>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Compressed Header - Hidden in Reportes */}
        {activeTab !== 'reportes' && (
          <header className="h-14 border-b border-border bg-card/60 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <h1 className="text-sm font-black italic tracking-tighter text-primary">{config.nombreNegocio?.toUpperCase() || "POS"}</h1>
              <span className="text-[9px] text-muted-foreground font-black uppercase bg-secondary px-2 py-0.5 rounded-md">{config.moneda}</span>
            </div>

            {activeTab === 'pos' && (
              <div className="flex-1 max-w-lg mx-6 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
                <input
                  type="text"
                  placeholder="Buscar..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-background/50 border border-border/50 rounded-lg focus:border-primary outline-none text-xs"
                />
              </div>
            )}

            <div className="flex items-center gap-4">
              <div className="text-right leading-none">
                <p className="text-[10px] font-black">{config.simbolo} 0.00</p>
                <p className="text-[8px] text-muted-foreground uppercase font-bold">Admin</p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center font-black text-primary text-[10px]">AD</div>
            </div>
          </header>
        )}

        <main className="flex-1 flex overflow-hidden relative">
          {/* Botón flotante para salir de fullscreen en Reportes */}
          {activeTab === 'reportes' && (
             <button 
                onClick={() => setActiveTab('pos')}
                className="fixed bottom-6 right-6 p-4 bg-primary text-white rounded-full shadow-2xl z-[100] hover:scale-110 active:scale-95 transition-all group"
                title="Volver al POS"
             >
                <LayoutGrid size={24} />
                <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-card text-foreground px-3 py-1.5 rounded-xl text-[10px] font-black uppercase border border-border opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">Volver al POS</span>
             </button>
          )}

          {activeTab === 'pos' ? (
            <>
              <section className="flex-1 overflow-y-auto p-6 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-6 bg-secondary/5 custom-scrollbar pb-32 items-start auto-rows-max">
                {cargando ? (
                   <div className="col-span-full flex flex-col items-center justify-center h-40 gap-2 opacity-50">
                     <Loader2 size={32} className="animate-spin text-primary" />
                     <p className="text-[9px] font-black uppercase">Cargando...</p>
                   </div>
                ) : (
                  productos.filter(p => p.nombre.toLowerCase().includes(busqueda.toLowerCase())).map((p) => (
                    <ProductCard key={p.id} producto={p} onAdd={agregarAlCarrito} config={config} />
                  ))
                )}
              </section>

              {/* Compressed Cart */}
              <aside className="w-80 border-l border-border bg-card flex flex-col shadow-xl z-20">
                <div className="p-4 border-b border-border flex items-center justify-between bg-primary/5">
                    <h2 className="text-xs font-black uppercase tracking-widest flex items-center gap-2">
                       <ShoppingCart size={14} /> Orden Actual
                    </h2>
                    <span className="text-[9px] bg-primary text-white px-2 py-0.5 rounded-full font-bold">{carrito.length}</span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                  {carrito.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center opacity-10">
                      <Package size={60} />
                      <p className="text-xs font-black mt-2">VACÍO</p>
                    </div>
                  ) : (
                    carrito.map((item) => (
                      <div key={item.producto_id} className="flex items-center gap-2 p-2 bg-secondary/20 rounded-lg border border-border/30 animate-in slide-in-from-right-2">
                        <div className="flex-1">
                          <p className="font-bold text-[11px] leading-none mb-0.5">{item.nombre}</p>
                          <p className="text-[9px] text-muted-foreground">{item.cantidad} x {config.simbolo}{item.precio_unitario}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-black text-xs text-primary">{config.simbolo}{(item.cantidad * item.precio_unitario).toFixed(2)}</p>
                          <button onClick={() => eliminarDelCarrito(item.producto_id)} className="text-destructive opacity-50 hover:opacity-100"><Trash2 size={10} /></button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-4 border-t border-border bg-card space-y-3">
                   <div className="flex items-center justify-between text-[10px] font-bold">
                     <span className="text-muted-foreground uppercase">Generar PDF</span>
                     <button 
                        onClick={() => setConfig({...config, generarPDF: !config.generarPDF})}
                        className={clsx("w-8 h-4 rounded-full relative p-0.5 transition-colors", config.generarPDF ? "bg-primary" : "bg-muted")}
                     >
                       <div className={clsx("h-3 w-3 bg-white rounded-full transition-transform", config.generarPDF ? "translate-x-4" : "translate-x-0")} />
                     </button>
                   </div>

                  <div className="space-y-1 pt-2">
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>Subtotal</span>
                      <span>{config.simbolo}{(total / (1 + config.impuestoValor / 100)).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-end border-t border-border pt-1">
                      <span className="text-xs font-black uppercase">TOTAL</span>
                      <span className="text-2xl font-black text-primary tracking-tighter">{config.simbolo}{total.toFixed(2)}</span>
                    </div>
                  </div>
                  
                  <button
                    onClick={finalizarVenta}
                    disabled={carrito.length === 0 || procesando}
                    className="w-full py-3 rounded-xl bg-primary text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-95 transition-all disabled:opacity-50"
                  >
                    {procesando ? <Loader2 size={16} className="animate-spin" /> : <><CheckCircle size={16} /> COBRAR</>}
                  </button>
                </div>
              </aside>
            </>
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
          "fixed bottom-4 right-4 px-4 py-2 rounded-lg shadow-2xl flex items-center gap-2 animate-in slide-in-from-bottom-2 z-[100] border",
          mensaje.tipo === 'exito' ? 'bg-green-500 text-white' : 'bg-destructive text-white'
        )}>
          <span className="font-black text-[10px] uppercase tracking-tighter">{mensaje.texto}</span>
        </div>
      )}
    </div>
  );
}

const NavButton = ({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) => (
  <button
    onClick={onClick}
    className={clsx(
      "flex flex-col items-center gap-1 p-2 rounded-lg transition-all w-12",
      active ? "bg-primary text-white shadow-md shadow-primary/30" : "text-muted-foreground hover:bg-secondary/80"
    )}
  >
    {icon}
    <span className="text-[7px] font-black uppercase">{label}</span>
  </button>
);

export default App;
