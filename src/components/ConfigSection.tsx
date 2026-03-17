import { useState } from "react";
import { POSConfig, PAISES_CONFIG } from "../types";
import { insforge } from "../lib/insforge";
import { Settings, Database, Save, CheckCircle2, Search, Building2, PlayCircle, Globe2 } from "lucide-react";

interface Props {
  config: POSConfig;
  onUpdate: (newConfig: POSConfig) => void;
}

export const ConfigSection = ({ config, onUpdate }: Props) => {
  const [localConfig, setLocalConfig] = useState<POSConfig>(config);
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: 'exito' | 'error' } | null>(null);
  const [busquedaNegocio, setBusquedaNegocio] = useState("");
  const [cargandoDB, setCargandoDB] = useState(false);

  const handlePaisChange = (pais: string) => {
    const defaultData = PAISES_CONFIG[pais];
    if (defaultData) {
      setLocalConfig({
        ...localConfig,
        ...defaultData
      });
    }
  };

  const handleInitDB = async () => {
    setCargandoDB(true);
    setMensaje({ texto: "Copia el SQL de la consola para inicializar.", tipo: 'exito' });
    console.log(`
      -- EJECUTA ESTO EN TU CONSOLA SQL (INSFORGE O SUPABASE):
      
      CREATE TABLE IF NOT EXISTS productos (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nombre TEXT NOT NULL,
        precio NUMERIC(10, 2) NOT NULL,
        stock INTEGER NOT NULL DEFAULT 0,
        categoria TEXT,
        imagen_url TEXT,
        creado_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS ventas (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        total NUMERIC(10, 2) NOT NULL,
        fecha TIMESTAMPTZ DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS detalle_ventas (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        venta_id UUID REFERENCES ventas(id) ON DELETE CASCADE,
        producto_id UUID REFERENCES productos(id) ON DELETE SET NULL,
        cantidad INTEGER NOT NULL,
        precio_unitario NUMERIC(10, 2) NOT NULL
      );

      CREATE TABLE IF NOT EXISTS configuraciones (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        nombre_negocio TEXT UNIQUE NOT NULL,
        api_url TEXT NOT NULL,
        api_key TEXT NOT NULL,
        pais TEXT,
        moneda TEXT,
        simbolo TEXT,
        impuesto_nombre TEXT,
        impuesto_valor NUMERIC(10, 2),
        creado_at TIMESTAMPTZ DEFAULT now()
      );
    `);
    setCargandoDB(false);
    setTimeout(() => setMensaje(null), 5000);
  };

  const buscarNegocio = async () => {
    if (!busquedaNegocio) return;
    try {
      const { data, error } = await insforge.database
        .from("configuraciones")
        .select("*")
        .eq('nombre_negocio', busquedaNegocio)
        .single();
      
      if (data && !error) {
        setLocalConfig({
          ...localConfig,
          nombreNegocio: data.nombre_negocio,
          insforgeUrl: data.api_url,
          insforgeKey: data.api_key,
          pais: data.pais || localConfig.pais,
          moneda: data.moneda || localConfig.moneda,
          simbolo: data.simbolo || localConfig.simbolo,
          impuestoNombre: data.impuesto_nombre || localConfig.impuestoNombre,
          impuestoValor: data.impuesto_valor ? Number(data.impuesto_valor) : localConfig.impuestoValor
        });
        setMensaje({ texto: `Configuración "${data.nombre_negocio}" cargada.`, tipo: 'exito' });
      } else {
        setMensaje({ texto: "Negocio no encontrado.", tipo: 'error' });
      }
    } catch (err) {
      setMensaje({ texto: "Error de conexión.", tipo: 'error' });
    }
    setTimeout(() => setMensaje(null), 3000);
  };

  const handleSave = async () => {
    if (!localConfig.nombreNegocio) {
      setMensaje({ texto: 'Nombre de negocio requerido.', tipo: 'error' });
      return;
    }

    try {
      localStorage.setItem('pos_config', JSON.stringify(localConfig));
      const { error } = await insforge.database
        .from("configuraciones")
        .upsert({
          nombre_negocio: localConfig.nombreNegocio,
          api_url: localConfig.insforgeUrl || '',
          api_key: localConfig.insforgeKey || '',
          pais: localConfig.pais,
          moneda: localConfig.moneda,
          simbolo: localConfig.simbolo,
          impuesto_nombre: localConfig.impuestoNombre,
          impuesto_valor: localConfig.impuestoValor
        }, { onConflict: 'nombre_negocio' });

      if (error) throw error;
      onUpdate(localConfig);
      setMensaje({ texto: 'Sincronizado correctamente.', tipo: 'exito' });
    } catch (err) {
      setMensaje({ texto: 'Error al sincronizar con nube.', tipo: 'error' });
    }
    setTimeout(() => setMensaje(null), 3000);
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500 pb-32 overflow-y-auto max-h-screen custom-scrollbar">
      
      {/* Header Fijo */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between glass-card p-6 rounded-[2.5rem] border border-white/20 dark:border-white/5 shadow-xl gap-4">
        <div className="flex items-center gap-4">
          <div className="p-4 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg shadow-indigo-500/20 text-white">
            <Settings size={28} className="animate-[spin_4s_linear_infinite]" />
          </div>
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tight text-foreground">Ajustes del Sistema</h2>
            <p className="text-[11px] text-muted-foreground font-bold tracking-widest mt-1 uppercase flex items-center gap-2">
               <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
               Identidad, conectividad y parámetros globales
            </p>
          </div>
        </div>

        <div className="w-full md:w-auto flex items-center gap-3 p-2 bg-white/40 dark:bg-black/20 rounded-[1.5rem] border border-white/30 dark:border-white/5 shadow-inner">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <input 
              placeholder="Buscar ID de negocio (Sync)..."
              value={busquedaNegocio}
              onChange={e => setBusquedaNegocio(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-transparent rounded-xl border border-transparent focus:border-indigo-500 outline-none text-sm font-bold transition-all"
            />
          </div>
          <button onClick={buscarNegocio} className="px-6 py-3 bg-indigo-500 text-white rounded-xl font-black text-[11px] uppercase tracking-widest shadow-lg shadow-indigo-500/30 hover:scale-105 active:scale-95 transition-all">
            CARGAR
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Panel General */}
        <div className="glass-card p-8 rounded-[3rem] border border-white/20 dark:border-white/5 shadow-xl space-y-8 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
             <Building2 size={120} />
          </div>
          
          <h3 className="text-sm font-black flex items-center gap-3 uppercase tracking-[0.2em] text-indigo-500 relative">
            <div className="p-2.5 bg-indigo-500/10 rounded-xl"><Globe2 size={18} /></div> 
            Región e Identidad
          </h3>
          
          <div className="space-y-6 relative">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Nombre Comercial Registrado</label>
              <input 
                value={localConfig.nombreNegocio || ""}
                onChange={e => setLocalConfig({...localConfig, nombreNegocio: e.target.value})}
                className="w-full px-5 py-4 bg-white/50 dark:bg-black/20 rounded-2xl border border-border/50 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 font-bold text-sm transition-all"
                placeholder="Ej. Mi Tienda Express"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">País / Localización</label>
              <select 
                value={localConfig.pais}
                onChange={e => handlePaisChange(e.target.value)}
                className="w-full px-5 py-4 bg-white/50 dark:bg-black/20 rounded-2xl border border-border/50 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 font-bold text-sm transition-all appearance-none cursor-pointer"
              >
                {Object.keys(PAISES_CONFIG).map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            
            <div className="grid grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Símbolo Divisa</label>
                <input 
                  value={localConfig.simbolo} 
                  onChange={e => setLocalConfig({...localConfig, simbolo: e.target.value})} 
                  className="w-full px-5 py-4 bg-white/50 dark:bg-black/20 rounded-2xl border border-border/50 outline-none focus:border-indigo-500 text-center font-black text-lg transition-all" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">Tasa IVA/IGV %</label>
                <input 
                  type="number" 
                  value={localConfig.impuestoValor} 
                  onChange={e => setLocalConfig({...localConfig, impuestoValor: parseFloat(e.target.value)})} 
                  className="w-full px-5 py-4 bg-white/50 dark:bg-black/20 rounded-2xl border border-border/50 outline-none focus:border-indigo-500 text-center font-black text-lg transition-all" 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Panel Base de Datos */}
        <div className="glass-card p-8 rounded-[3rem] border border-white/20 dark:border-white/5 shadow-xl space-y-8 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity pointer-events-none">
             <Database size={120} />
          </div>
          
          <h3 className="text-sm font-black flex items-center gap-3 uppercase tracking-[0.2em] text-blue-500 relative">
            <div className="p-2.5 bg-blue-500/10 rounded-xl"><Database size={18} /></div> 
            Cloud Sync (Nube)
          </h3>
          
          <div className="space-y-6 relative">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">API URL (Supabase/Insforge)</label>
              <input 
                 value={localConfig.insforgeUrl || ""} 
                 onChange={e => setLocalConfig({...localConfig, insforgeUrl: e.target.value})} 
                 className="w-full px-5 py-4 bg-blue-500/5 dark:bg-blue-500/10 rounded-2xl border border-blue-500/20 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 text-[11px] font-mono transition-all" 
                 placeholder="https://xyz.supabase.co"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">API / ANON KEY</label>
              <input 
                 type="password" 
                 value={localConfig.insforgeKey || ""} 
                 onChange={e => setLocalConfig({...localConfig, insforgeKey: e.target.value})} 
                 className="w-full px-5 py-4 bg-blue-500/5 dark:bg-blue-500/10 rounded-2xl border border-blue-500/20 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 text-[11px] font-mono transition-all" 
                 placeholder="eyJhbGciOiJIUzI1NiIsInR..."
              />
            </div>
            
            <div className="p-5 bg-blue-500/10 rounded-2xl border border-blue-500/20 backdrop-blur-sm relative overflow-hidden flex gap-4 mt-6">
              <div className="w-1 absolute left-0 top-0 bottom-0 bg-blue-500" />
              <div className="flex-1">
                <p className="text-[11px] font-bold leading-relaxed text-blue-700 dark:text-blue-300 relative z-10">
                  Asegúrate de configurar correctamente los parámetros para activar el autoguardado en la nube. Los cambios locales se sincronizarán con la tabla <code className="font-mono bg-blue-500/20 px-1 rounded">configuraciones</code>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card bg-orange-500/5 dark:bg-orange-500/10 border border-orange-500/20 p-8 rounded-[2.5rem] flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
        <div className="flex gap-4 items-center text-center sm:text-left">
          <div className="p-4 bg-orange-500/20 text-orange-500 rounded-2xl hidden sm:block">
             <PlayCircle size={28} />
          </div>
          <div>
            <p className="text-sm font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">¿Inicializar Base de Datos?</p>
            <p className="text-[11px] text-muted-foreground font-bold mt-1">Crea el esquema y las tablas necesarias en tu proyecto si es nuevo.</p>
          </div>
        </div>
        <button 
          onClick={handleInitDB} 
          disabled={cargandoDB}
          className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-orange-500 to-rose-500 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-orange-500/30 hover:scale-105 active:scale-95 transition-all text-center"
        >
          PREPARAR TABLAS
        </button>
      </div>

      <div className="flex justify-center md:justify-end pt-8">
        <button 
          onClick={handleSave} 
          className="w-full md:w-auto px-12 py-5 bg-gradient-to-r from-primary to-violet-600 text-white rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-2xl shadow-primary/30 hover:shadow-primary/50 hover:-translate-y-1 hover:scale-[1.02] active:scale-95 transition-all duration-300 flex items-center justify-center gap-3"
        >
          <Save size={20} /> GUARDAR PARÁMETROS GLOBALES
        </button>
      </div>

      {mensaje && (
        <div className={`fixed bottom-10 left-1/2 -translate-x-1/2 px-8 py-4 ${mensaje.tipo === 'exito' ? 'bg-gradient-to-r from-emerald-500 to-teal-600' : 'bg-gradient-to-r from-red-500 to-rose-600'} text-white rounded-full shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-5 zoom-in-90 z-[200] backdrop-blur-md`}>
          <CheckCircle2 size={24} />
          <span className="text-sm font-black uppercase tracking-wider">{mensaje.texto}</span>
        </div>
      )}
    </div>
  );
};
