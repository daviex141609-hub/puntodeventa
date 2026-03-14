import { useState } from "react";
import { POSConfig, PAISES_CONFIG } from "../types";
import { insforge } from "../lib/insforge";
import { Settings, Database, Save, CheckCircle2, Search, Building2, PlayCircle } from "lucide-react";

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
    // Explicación al usuario: El SDK de frontend no suele tener permisos para CREATE TABLE.
    // Proporcionamos el SQL para que lo ejecuten en su consola de Insforge/Supabase.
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
    <div className="p-4 max-w-4xl mx-auto space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500 pb-20 overflow-y-auto max-h-screen custom-scrollbar">
      <div className="flex items-center gap-2 mb-2">
        <Settings className="text-primary" size={24} />
        <div>
          <h2 className="text-lg font-black uppercase tracking-tight">Configuración</h2>
          <p className="text-[10px] text-muted-foreground font-medium">Gestión de identidad y conectividad.</p>
        </div>
      </div>

      <div className="bg-primary/5 p-3 rounded-xl border border-primary/10 flex items-center gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-primary/40" size={14} />
          <input 
            placeholder="Buscar negocio..."
            value={busquedaNegocio}
            onChange={e => setBusquedaNegocio(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-background rounded-lg border border-transparent focus:border-primary outline-none text-xs font-bold"
          />
        </div>
        <button onClick={buscarNegocio} className="px-4 py-2 bg-primary text-white rounded-lg font-black text-[10px] uppercase">CARGAR</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-card p-4 rounded-xl border border-border space-y-3">
          <h3 className="text-xs font-black flex items-center gap-2 uppercase tracking-widest text-primary">
            <Building2 size={14} /> Región
          </h3>
          <div className="space-y-3">
            <div>
              <label className="text-[9px] font-black uppercase text-muted-foreground block mb-1">Nombre Comercial</label>
              <input 
                value={localConfig.nombreNegocio || ""}
                onChange={e => setLocalConfig({...localConfig, nombreNegocio: e.target.value})}
                className="w-full p-2 bg-secondary/50 rounded-lg outline-none font-bold text-sm"
              />
            </div>
            <div>
              <label className="text-[9px] font-black uppercase text-muted-foreground block mb-1">País</label>
              <select 
                value={localConfig.pais}
                onChange={e => handlePaisChange(e.target.value)}
                className="w-full p-2 bg-secondary/50 rounded-lg outline-none font-bold text-xs"
              >
                {Object.keys(PAISES_CONFIG).map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[9px] font-black uppercase text-muted-foreground block mb-1">Simbolo</label>
                <input value={localConfig.simbolo} onChange={e => setLocalConfig({...localConfig, simbolo: e.target.value})} className="w-full p-2 bg-secondary/30 rounded-lg text-center font-black" />
              </div>
              <div>
                <label className="text-[9px] font-black uppercase text-muted-foreground block mb-1">Tasa %</label>
                <input type="number" value={localConfig.impuestoValor} onChange={e => setLocalConfig({...localConfig, impuestoValor: parseFloat(e.target.value)})} className="w-full p-2 bg-secondary/30 rounded-lg text-right font-black" />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-card p-4 rounded-xl border border-border space-y-3">
          <h3 className="text-xs font-black flex items-center gap-2 uppercase tracking-widest text-blue-500">
            <Database size={14} /> Cloud Sync
          </h3>
          <div className="space-y-3">
            <div>
              <label className="text-[9px] font-black uppercase text-muted-foreground block mb-1">API URL</label>
              <input value={localConfig.insforgeUrl || ""} onChange={e => setLocalConfig({...localConfig, insforgeUrl: e.target.value})} className="w-full p-2 bg-secondary/30 rounded-lg text-[10px] font-mono" />
            </div>
            <div>
              <label className="text-[9px] font-black uppercase text-muted-foreground block mb-1">API Key</label>
              <input type="password" value={localConfig.insforgeKey || ""} onChange={e => setLocalConfig({...localConfig, insforgeKey: e.target.value})} className="w-full p-2 bg-secondary/30 rounded-lg text-[10px] font-mono" />
            </div>
            <div className="p-2 bg-blue-500/5 rounded-lg border border-blue-500/10">
              <p className="text-[9px] leading-tight text-blue-700">Los cambios se sincronizan en la tabla 'configuraciones' de tu base de datos central.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-orange-500/5 border border-orange-500/20 p-4 rounded-xl flex items-center justify-between">
        <div className="flex gap-3 items-center">
          <PlayCircle className="text-orange-500" size={24} />
          <div>
            <p className="text-xs font-black uppercase">¿Base de Datos Nueva?</p>
            <p className="text-[9px] text-muted-foreground">Inicializa el esquema de tablas necesario para este POS.</p>
          </div>
        </div>
        <button 
          onClick={handleInitDB} 
          disabled={cargandoDB}
          className="px-4 py-2 bg-orange-500 text-white rounded-lg font-black text-[10px] uppercase shadow-lg shadow-orange-500/20"
        >
          PREPARAR TABLAS
        </button>
      </div>

      <div className="flex justify-end pt-2">
        <button onClick={handleSave} className="px-8 py-3 bg-primary text-white rounded-xl font-black text-sm shadow-lg shadow-primary/20 flex items-center gap-2">
          <Save size={16} /> GUARDAR CONFIGURACIÓN
        </button>
      </div>

      {mensaje && (
        <div className={`fixed bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 ${mensaje.tipo === 'exito' ? 'bg-green-500' : 'bg-destructive'} text-white rounded-full shadow-xl flex items-center gap-2 animate-in fade-in zoom-in-90 z-[200]`}>
          <CheckCircle2 size={18} />
          <span className="text-xs font-black uppercase tracking-tighter">{mensaje.texto}</span>
        </div>
      )}
    </div>
  );
};
