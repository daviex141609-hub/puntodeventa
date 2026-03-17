import { useState, useEffect } from "react";
import { insforge } from "../lib/insforge";
import { Venta, POSConfig } from "../types";
import { generarBoletaPDF } from "../lib/pdfGenerator";
import { BarChart3, Loader2, DollarSign, ShoppingBag, Eye, X, Printer, TrendingUp, Calendar as CalendarIcon, ArrowUpRight, Search, Filter } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

export const ReportesSection = ({ config }: { config: POSConfig }) => {
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [ventaSeleccionada, setVentaSeleccionada] = useState<Venta | null>(null);
  const [terminoBusqueda, setTerminoBusqueda] = useState("");

  useEffect(() => {
    cargarReportes();
  }, []);

  const cargarReportes = async () => {
    setCargando(true);
    const { data, error } = await insforge.database
      .from("ventas")
      .select(`
        *,
        detalle_ventas (
          *,
          productos (*)
        )
      `)
      .order('fecha', { ascending: true });
    
    if (!error) setVentas(data || []);
    setCargando(false);
  };

  const handleReimprimir = async (v: Venta) => {
    if (v.detalle_ventas) {
      const detallesFormateados = v.detalle_ventas.map(d => ({
        producto_id: d.producto_id,
        nombre: d.productos?.nombre || 'Producto',
        cantidad: d.cantidad,
        precio_unitario: d.precio_unitario
      }));
      await generarBoletaPDF(v, detallesFormateados, config);
    }
  };

  const totalVendido = ventas.reduce((acc, v) => acc + Number(v.total), 0);
  const promedioVenta = ventas.length > 0 ? totalVendido / ventas.length : 0;

  const ventasFiltradas = ventas.filter(v => {
    const term = terminoBusqueda.toLowerCase();
    const idCoincide = v.id.toLowerCase().includes(term);
    const fechaCoincide = new Date(v.fecha).toLocaleString().toLowerCase().includes(term);
    const montoCoincide = v.total.toString().includes(term);
    const productoCoincide = v.detalle_ventas?.some(d => d.productos?.nombre?.toLowerCase().includes(term));
    
    return idCoincide || fechaCoincide || montoCoincide || productoCoincide;
  }).reverse();

  const chartData = ventas.map(v => ({
    fecha: new Date(v.fecha).toLocaleDateString([], { day: '2-digit', month: '2-digit' }),
    monto: Number(v.total)
  }));

  const productosDataMap: Record<string, { nombre: string, total: number }> = {};
  ventas.forEach(v => {
    v.detalle_ventas?.forEach(d => {
      const nombre = d.productos?.nombre || 'Desconocido';
      if (!productosDataMap[nombre]) productosDataMap[nombre] = { nombre, total: 0 };
      productosDataMap[nombre].total += d.cantidad;
    });
  });
  const topProductos = Object.values(productosDataMap)
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="flex-1 h-screen overflow-hidden flex flex-col animate-in fade-in duration-500">
      
      {/* Header Fijo */}
      <div className="p-8 pb-4 shrink-0 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/20 text-white">
             <TrendingUp size={28} />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight uppercase">Inteligencia de Ventas</h2>
            <p className="text-xs text-muted-foreground font-bold flex items-center gap-2 mt-1">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
              Desempeño global y control de transacciones
            </p>
          </div>
        </div>
        
        <div className="relative group w-full md:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={16} />
          <input 
            type="text"
            placeholder="Buscar por ID, fecha, producto o monto..."
            value={terminoBusqueda}
            onChange={(e) => setTerminoBusqueda(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white/50 dark:bg-black/20 border border-border/50 rounded-2xl outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all font-medium text-sm shadow-sm"
          />
        </div>
      </div>

      {/* Contenedor Principal con Scroll General */}
      <div className="flex-1 overflow-y-auto px-8 pb-32 flex flex-col gap-8 custom-scrollbar pt-2">
        
        {/* Sección de Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          <StatCard icon={<DollarSign size={24} />} label="Ventas Totales" value={`${config.simbolo}${totalVendido.toLocaleString()}`} color="from-blue-500 to-cyan-500" shadowColor="shadow-blue-500/20" />
          <StatCard icon={<ShoppingBag size={24} />} label="Transacciones" value={ventas.length.toString()} color="from-emerald-400 to-teal-600" shadowColor="shadow-emerald-500/20" />
          <StatCard icon={<BarChart3 size={24} />} label="Ticket Promedio" value={`${config.simbolo}${promedioVenta.toFixed(2)}`} color="from-amber-400 to-orange-500" shadowColor="shadow-orange-500/20" />
          <StatCard icon={<Filter size={24} />} label="Filtradas" value={ventasFiltradas.length.toString()} color="from-purple-500 to-pink-500" shadowColor="shadow-purple-500/20" />
        </div>

        {/* Sección de Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <ChartCard title="Evolución de Ingresos" icon={<TrendingUp size={16} />}>
              <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                      <defs>
                          <linearGradient id="colorMonto" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                      <XAxis dataKey="fecha" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} tickFormatter={(v) => `${config.simbolo}${v}`} />
                      <Tooltip contentStyle={{ backgroundColor: 'rgba(255,255,255,0.8)', backdropFilter: 'blur(8px)', borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.2)', fontSize: '11px', fontWeight: 900, color: '#000' }} />
                      <Area type="monotone" dataKey="monto" stroke="#3b82f6" strokeWidth={4} fillOpacity={1} fill="url(#colorMonto)" />
                  </AreaChart>
              </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Top Productos" icon={<ArrowUpRight size={16} />}>
              <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProductos} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#88888820" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="nombre" type="category" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800}} width={90} />
                      <Tooltip cursor={{fill: 'rgba(59, 130, 246, 0.05)'}} contentStyle={{ borderRadius: '1rem', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', fontSize: '11px', background: 'rgba(255,255,255,0.9)', color: '#000', fontWeight: 'bold' }} />
                      <Bar dataKey="total" radius={[0, 6, 6, 0]} barSize={24}>
                          {topProductos.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                      </Bar>
                  </BarChart>
              </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* ÚNICO ELEMENTO CON ALTO FIJO E INTERNO: Historial */}
        <div className="h-[500px] min-h-[500px] glass-card rounded-[2.5rem] border border-white/20 dark:border-white/5 shadow-2xl flex flex-col overflow-hidden mb-12">
          <div className="px-8 py-5 border-b border-white/10 dark:border-white/5 bg-secondary/30 flex justify-between items-center shrink-0">
             <div className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-foreground">Listado Maestro de Transacciones</h3>
             </div>
             <button onClick={cargarReportes} className="p-2.5 hover:bg-white/50 dark:hover:bg-black/30 bg-white/20 dark:bg-black/20 rounded-xl transition-all shadow-sm"><CalendarIcon size={16} /></button>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-secondary/40 backdrop-blur-xl z-10 shadow-sm border-b border-border/50">
                <tr className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                  <th className="px-8 py-5">Fecha y Hora</th>
                  <th className="px-8 py-5">Referencia</th>
                  <th className="px-8 py-5">Productos</th>
                  <th className="px-8 py-5 text-right">Total</th>
                  <th className="px-8 py-5 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {cargando ? (
                  <tr>
                    <td colSpan={5} className="py-24 text-center">
                        <Loader2 className="animate-spin text-primary mx-auto" size={40} />
                    </td>
                  </tr>
                ) : ventasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-24 text-center opacity-40 font-black uppercase tracking-widest text-sm">No hay coincidencias</td>
                  </tr>
                ) : ventasFiltradas.map(v => (
                  <tr key={v.id} className="group hover:bg-white/40 dark:hover:bg-black/20 transition-all text-[13px] border-l-4 border-l-transparent hover:border-l-blue-500 capitalize">
                    <td className="px-8 py-4 font-bold opacity-80">{new Date(v.fecha).toLocaleString()}</td>
                    <td className="px-8 py-4 font-mono text-[11px] text-muted-foreground uppercase tracking-wider">ID-{v.id.substring(0, 8)}</td>
                    <td className="px-8 py-4 max-w-xs truncate">
                        <span className="opacity-70 font-medium whitespace-nowrap">
                            {v.detalle_ventas?.map(d => d.productos?.nombre).join(", ") || "Genérico"}
                        </span>
                    </td>
                    <td className="px-8 py-4 text-right">
                        <span className="font-black text-[15px] bg-primary/10 px-3 py-1 rounded-xl text-primary">{config.simbolo}{Number(v.total).toFixed(2)}</span>
                    </td>
                    <td className="px-8 py-4">
                        <div className="flex justify-center gap-3 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setVentaSeleccionada(v)} className="p-2.5 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-xl hover:bg-blue-500 hover:text-white transition-all hover:shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5"><Eye size={16} /></button>
                            <button onClick={() => handleReimprimir(v)} className="p-2.5 bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 rounded-xl hover:bg-emerald-500 hover:text-white transition-all hover:shadow-lg hover:shadow-emerald-500/30 hover:-translate-y-0.5"><Printer size={16} /></button>
                        </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Detalle Premium */}
      {ventaSeleccionada && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xl z-[200] flex items-center justify-center p-4">
          <div className="bg-white/90 dark:bg-[#09090b]/90 backdrop-blur-2xl w-full max-w-xl rounded-[3rem] border border-white/20 dark:border-white/10 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-border/50 flex justify-between items-center bg-secondary/30">
              <div className="flex items-center gap-4">
                 <div className="p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/30"><ShoppingBag size={24} /></div>
                 <div>
                    <h3 className="text-2xl font-black uppercase tracking-tight text-foreground">Venta #{(ventaSeleccionada as any).id.substring(0, 8)}</h3>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1 opacity-80">{new Date(ventaSeleccionada.fecha).toLocaleString()}</p>
                 </div>
              </div>
              <button 
                onClick={() => setVentaSeleccionada(null)} 
                className="w-10 h-10 flex items-center justify-center hover:bg-destructive hover:text-white rounded-full transition-all bg-secondary"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-8 max-h-[45vh] overflow-y-auto space-y-4 custom-scrollbar">
              {ventaSeleccionada.detalle_ventas?.map((d, i) => (
                <div key={i} className="flex justify-between items-center p-5 bg-secondary/30 rounded-2xl border border-border/50 hover:bg-secondary/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white/50 dark:bg-black/20 flex items-center justify-center font-black text-sm text-primary border border-border/50">
                       x{d.cantidad}
                    </div>
                    <div>
                      <p className="font-extrabold text-[15px]">{d.productos?.nombre || 'Producto'}</p>
                      <p className="text-[11px] text-muted-foreground font-bold tracking-wider">{config.simbolo}{Number(d.precio_unitario).toFixed(2)} c/u</p>
                    </div>
                  </div>
                  <p className="font-black text-foreground text-lg">{config.simbolo}{(d.cantidad * d.precio_unitario).toFixed(2)}</p>
                </div>
              ))}
            </div>
            
            <div className="p-8 border-t border-border/50 bg-secondary/10 flex justify-between items-center">
                <div className="flex flex-col">
                   <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-70 mb-1">Total Pagado</span>
                   <p className="text-4xl font-black text-primary tracking-tighter">{config.simbolo}{Number(ventaSeleccionada.total).toFixed(2)}</p>
                </div>
                <button onClick={() => handleReimprimir(ventaSeleccionada)} className="px-8 py-4 bg-gradient-to-r from-primary to-violet-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-3 shadow-xl shadow-primary/30 hover:scale-[1.02] active:scale-95 transition-all">
                   <Printer size={18} /> REIMPRIMIR
                </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ icon, label, value, color, shadowColor }: { icon: any, label: string, value: string, color: string, shadowColor: string }) => (
  <div className="glass-card p-6 rounded-[2rem] border border-white/20 dark:border-white/5 shadow-xl flex items-center gap-6 hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 group">
    <div className={`p-4 bg-gradient-to-br ${color} text-white rounded-[1.5rem] shadow-lg ${shadowColor} group-hover:scale-110 transition-transform duration-300`}>{icon}</div>
    <div>
      <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest leading-none mb-1.5 opacity-80">{label}</p>
      <h4 className="text-2xl font-black tracking-tight text-foreground">{value}</h4>
    </div>
  </div>
);

const ChartCard = ({ title, icon, children }: { title: string, icon: any, children: React.ReactNode }) => (
  <div className="glass-card p-8 rounded-[2.5rem] border border-white/20 dark:border-white/5 shadow-xl flex flex-col gap-8">
    <h3 className="text-[12px] font-black uppercase flex items-center gap-3 opacity-70 tracking-[0.2em] text-foreground">
      <div className="p-2 bg-secondary rounded-xl">{icon}</div> {title}
    </h3>
    <div className="h-64 w-full">{children}</div>
  </div>
);
