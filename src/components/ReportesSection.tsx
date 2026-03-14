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
    <div className="flex-1 h-screen overflow-hidden flex flex-col bg-secondary/5 animate-in fade-in duration-500">
      {/* Header Fijo */}
      <div className="p-6 pb-2 grid grid-cols-1 md:grid-cols-2 gap-4 items-center shrink-0">
        <div>
          <h2 className="text-2xl font-black tracking-tight uppercase flex items-center gap-2">
            <TrendingUp className="text-primary" /> Inteligencia de Ventas
          </h2>
          <p className="text-muted-foreground text-[10px] font-bold uppercase tracking-widest opacity-70">Desempeño global y control de transacciones</p>
        </div>
        
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-primary group-focus-within:scale-110 transition-transform" size={18} />
          <input 
            type="text"
            placeholder="Buscar por ID, fecha, producto o monto..."
            value={terminoBusqueda}
            onChange={(e) => setTerminoBusqueda(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-card border border-border rounded-2xl outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all font-bold text-sm shadow-sm"
          />
        </div>
      </div>

      {/* Contenedor Principal con Scroll General */}
      <div className="flex-1 overflow-y-auto p-6 pt-2 flex flex-col gap-8 custom-scrollbar">
        
        {/* Sección de Cards - SIN alto fijo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={<DollarSign size={20} />} label="Ventas Totales" value={`${config.simbolo}${totalVendido.toLocaleString()}`} color="text-primary" />
          <StatCard icon={<ShoppingBag size={20} />} label="Transacciones" value={ventas.length.toString()} color="text-emerald-500" />
          <StatCard icon={<BarChart3 size={20} />} label="Ticket Prom." value={`${config.simbolo}${promedioVenta.toFixed(2)}`} color="text-amber-500" />
          <StatCard icon={<Filter size={20} />} label="Filtradas" value={ventasFiltradas.length.toString()} color="text-purple-500" />
        </div>

        {/* Sección de Gráficos - SIN alto fijo */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Evolución de Ingresos" icon={<TrendingUp size={14} />}>
              <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                      <defs>
                          <linearGradient id="colorMonto" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                      <XAxis dataKey="fecha" axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 700}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 700}} tickFormatter={(v) => `${config.simbolo}${v}`} />
                      <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))', fontSize: '10px', fontWeight: 900 }} />
                      <Area type="monotone" dataKey="monto" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorMonto)" />
                  </AreaChart>
              </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Top Productos" icon={<ArrowUpRight size={14} />}>
              <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProductos} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#88888820" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="nombre" type="category" axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 800}} width={80} />
                      <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '10px' }} />
                      <Bar dataKey="total" radius={[0, 4, 4, 0]} barSize={20}>
                          {topProductos.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                      </Bar>
                  </BarChart>
              </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* ÚNICO ELEMENTO CON ALTO FIJO E INTERNO: Historial */}
        <div className="h-[500px] min-h-[500px] bg-card rounded-[32px] border border-border shadow-2xl flex flex-col overflow-hidden mb-12">
          <div className="px-6 py-4 border-b border-border bg-secondary/10 flex justify-between items-center shrink-0">
             <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Listado Maestro de Transacciones</h3>
             </div>
             <button onClick={cargarReportes} className="p-2 hover:bg-secondary rounded-lg transition-all"><CalendarIcon size={14} /></button>
          </div>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-card/95 backdrop-blur-sm z-10 shadow-sm">
                <tr className="bg-secondary/20 text-[9px] font-black text-muted-foreground uppercase tracking-widest">
                  <th className="px-6 py-4 border-b border-border">Fecha y Hora</th>
                  <th className="px-6 py-4 border-b border-border">Referencia</th>
                  <th className="px-6 py-4 border-b border-border">Productos</th>
                  <th className="px-6 py-4 border-b border-border text-right">Total</th>
                  <th className="px-6 py-4 border-b border-border text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cargando ? (
                  <tr>
                    <td colSpan={5} className="py-20 text-center">
                        <Loader2 className="animate-spin text-primary mx-auto" size={32} />
                    </td>
                  </tr>
                ) : ventasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-20 text-center opacity-30 italic text-sm">No hay coincidencias</td>
                  </tr>
                ) : ventasFiltradas.map(v => (
                  <tr key={v.id} className="group hover:bg-primary/[0.03] transition-all text-xs border-l-4 border-l-transparent hover:border-l-primary capitalize">
                    <td className="px-6 py-4 font-bold opacity-80">{new Date(v.fecha).toLocaleString()}</td>
                    <td className="px-6 py-4 font-mono text-[9px] text-muted-foreground uppercase tracking-tighter">ID-{v.id.substring(0, 8)}</td>
                    <td className="px-6 py-4 max-w-xs truncate">
                        <span className="opacity-60 font-medium">
                            {v.detalle_ventas?.map(d => d.productos?.nombre).join(", ") || "Genérico"}
                        </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                        <span className="font-black text-sm text-primary">{config.simbolo}{Number(v.total).toFixed(2)}</span>
                    </td>
                    <td className="px-6 py-4">
                        <div className="flex justify-center gap-2">
                            <button onClick={() => setVentaSeleccionada(v)} className="p-2 bg-secondary/50 rounded-xl hover:bg-primary hover:text-white transition-all"><Eye size={14} /></button>
                            <button onClick={() => handleReimprimir(v)} className="p-2 bg-secondary/50 rounded-xl hover:bg-emerald-500 hover:text-white transition-all"><Printer size={14} /></button>
                        </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Detalle */}
      {ventaSeleccionada && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-md z-[110] flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-lg rounded-[32px] border border-border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-border flex justify-between items-center bg-secondary/10">
              <div>
                 <h3 className="text-lg font-black uppercase">Venta #{(ventaSeleccionada as any).id.substring(0, 8)}</h3>
                 <p className="text-[9px] font-bold text-muted-foreground uppercase">{new Date(ventaSeleccionada.fecha).toLocaleString()}</p>
              </div>
              <button onClick={() => setVentaSeleccionada(null)} className="p-2 hover:bg-destructive hover:text-white rounded-xl transition-all"><X size={20} /></button>
            </div>
            <div className="p-6 max-h-[40vh] overflow-y-auto space-y-3 custom-scrollbar">
              {ventaSeleccionada.detalle_ventas?.map((d, i) => (
                <div key={i} className="flex justify-between items-center p-4 bg-secondary/10 rounded-2xl border border-border/50">
                  <div>
                    <p className="font-black text-[13px]">{d.productos?.nombre || 'Producto'}</p>
                    <p className="text-[10px] text-muted-foreground font-bold">{d.cantidad} un. x {config.simbolo}{Number(d.precio_unitario).toFixed(2)}</p>
                  </div>
                  <p className="font-black text-primary text-sm">{config.simbolo}{(d.cantidad * d.precio_unitario).toFixed(2)}</p>
                </div>
              ))}
            </div>
            <div className="p-8 border-t border-border bg-secondary/5 flex justify-between items-baseline">
                <p className="text-3xl font-black text-primary tracking-tighter">{config.simbolo}{Number(ventaSeleccionada.total).toFixed(2)}</p>
                <button onClick={() => handleReimprimir(ventaSeleccionada)} className="px-6 py-3 bg-primary text-white rounded-2xl font-black text-xs flex items-center gap-2 shadow-lg shadow-primary/20"><Printer size={16} /> REIMPRIMIR</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ icon, label, value, color }: { icon: any, label: string, value: string, color: string }) => (
  <div className="bg-card p-5 rounded-3xl border border-border shadow-sm flex items-center gap-6 hover:shadow-lg hover:-translate-y-1 transition-all">
    <div className={`p-3 bg-secondary/50 ${color} rounded-2xl`}>{icon}</div>
    <div>
      <p className="text-[9px] text-muted-foreground font-black uppercase tracking-widest leading-none mb-1">{label}</p>
      <h4 className="text-xl font-black tracking-tight">{value}</h4>
    </div>
  </div>
);

const ChartCard = ({ title, icon, children }: { title: string, icon: any, children: React.ReactNode }) => (
  <div className="bg-card p-6 rounded-[2.5rem] border border-border shadow-sm flex flex-col gap-6">
    <h3 className="text-[10px] font-black uppercase flex items-center gap-2 opacity-50 tracking-[0.2em]">{icon} {title}</h3>
    <div className="h-56 w-full">{children}</div>
  </div>
);
