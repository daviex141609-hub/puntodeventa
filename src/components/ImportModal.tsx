import { useState } from 'react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { Upload, X, Check, AlertCircle, FileSpreadsheet, Clipboard, Loader2 } from 'lucide-react';

interface Props {
  onImport: (data: any[]) => Promise<void>;
  onClose: () => void;
}

type ColumnMapping = 'nombre' | 'categoria' | 'stock' | 'precio' | 'ignorar';

export const ImportModal = ({ onImport, onClose }: Props) => {
  const [step, setStep] = useState<'upload' | 'mapping'>('upload');
  const [rawData, setRawData] = useState<any[][]>([]);
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [cargando, setCargando] = useState(false);

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = e.target?.result;
      if (file.name.endsWith('.csv')) {
        Papa.parse(data as string, {
          complete: (results: Papa.ParseResult<any>) => handleRawData(results.data as any[][]),
          header: false
        });
      } else {
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
        handleRawData(json);
      }
    };
    if (file.name.endsWith('.csv')) reader.readAsText(file);
    else reader.readAsBinaryString(file);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text');
    const rows = text.split('\n').filter(row => row.trim()).map(row => row.split('\t'));
    handleRawData(rows);
  };

  const handleRawData = (data: any[][]) => {
    setRawData(data);
    
    // Auto-detección inteligente de columnas
    if (data.length > 0) {
      const firstRow = data[0];
      const detected = firstRow.map((cell, index): ColumnMapping => {
        const val = String(cell).toLowerCase();
        if (val.includes('nom') || val.includes('prod')) return 'nombre';
        if (val.includes('cat')) return 'categoria';
        if (val.includes('stock') || val.includes('cant')) return 'stock';
        if (val.includes('pre') || val.includes('cost')) return 'precio';
        
        // Si no hay encabezado, analizar valor de la primera celda de datos
        const sampleCell = data[1]?.[index] || cell;
        if (!isNaN(Number(sampleCell)) && String(sampleCell).trim() !== '') {
            return Number(sampleCell) % 1 === 0 ? 'stock' : 'precio';
        }
        return 'ignorar';
      });
      setMappings(detected);
      setStep('mapping');
    }
  };

  const executeImport = async () => {
    setCargando(true);
    const finalData = rawData.slice(1).map(row => {
      const obj: any = {};
      mappings.forEach((map, index) => {
        if (map !== 'ignorar') {
          let val = row[index];
          if (map === 'precio' || map === 'stock') val = Number(String(val).replace(/[^0-9.]/g, '')) || 0;
          obj[map] = val;
        }
      });
      return obj;
    }).filter(p => p.nombre && p.precio !== undefined);

    await onImport(finalData);
    setCargando(false);
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-2xl z-[150] flex items-center justify-center p-4">
      <div className="bg-white/90 dark:bg-[#09090b]/90 backdrop-blur-3xl w-full max-w-4xl rounded-[3rem] border border-white/20 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-300">
        
        <div className="p-8 border-b border-white/10 dark:border-white/5 flex justify-between items-center bg-secondary/30">
          <div className="flex items-center gap-5">
            <div className="p-4 bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30 text-white rounded-2xl relative overflow-hidden group">
              <Upload size={28} className="relative z-10 group-hover:-translate-y-1 transition-transform" />
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform" />
            </div>
            <div>
              <h3 className="text-2xl font-black uppercase tracking-tight text-foreground flex items-center gap-3">
                Importación Inteligente 
                <span className="px-3 py-1 bg-primary/10 text-primary text-[9px] rounded-full border border-primary/20">BETA</span>
              </h3>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-[0.2em] mt-1 opacity-80">Excel, CSV o Pegado Directo</p>
            </div>
          </div>
          <button onClick={onClose} className="w-12 h-12 flex items-center justify-center hover:bg-destructive hover:text-white rounded-full transition-all bg-white/50 dark:bg-black/20 shadow-sm border border-border/50">
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar relative">
          <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />
          
          {step === 'upload' ? (
            <div className="space-y-10 relative z-10">
              <div 
                className="border-2 border-dashed border-border/60 rounded-[3rem] p-16 flex flex-col items-center justify-center gap-8 hover:border-primary hover:bg-primary/5 transition-all text-center group cursor-pointer relative overflow-hidden bg-white/30 dark:bg-black/10 backdrop-blur-sm"
                onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('bg-primary/10', 'border-primary', 'scale-[1.02]'); }}
                onDragLeave={(e) => { e.preventDefault(); e.currentTarget.classList.remove('bg-primary/10', 'border-primary', 'scale-[1.02]'); }}
                onDrop={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.remove('bg-primary/10', 'border-primary', 'scale-[1.02]');
                    if (e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]);
                }}
              >
                <div className="absolute -inset-10 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000 -z-10" />
                
                <input 
                    type="file" 
                    className="absolute inset-0 opacity-0 cursor-pointer z-20" 
                    accept=".csv,.xlsx,.xls"
                    onChange={(e) => e.target.files?.[0] && processFile(e.target.files[0])}
                />
                <div className="p-6 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-[2rem] shadow-2xl shadow-blue-500/30 group-hover:scale-110 group-active:scale-95 transition-all duration-300">
                    <FileSpreadsheet className="text-white" size={56} strokeWidth={1.5} />
                </div>
                <div>
                    <p className="text-2xl font-black uppercase tracking-tight text-foreground">Arrastra tu Excel o CSV aquí</p>
                    <p className="text-xs text-muted-foreground font-bold uppercase mt-2 tracking-widest opacity-80">O haz clic en este gran espacio explorar tus archivos</p>
                </div>
              </div>

              <div className="space-y-5">
                <div className="flex items-center gap-4 px-2">
                  <div className="p-2.5 bg-secondary rounded-xl"><Clipboard className="text-foreground" size={20} /></div>
                  <p className="text-[11px] font-black uppercase tracking-widest opacity-70">¿Prefieres copiar y pegar desde tu hoja de cálculo?</p>
                </div>
                <div className="relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-[2rem] blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
                  <textarea 
                      onPaste={handlePaste}
                      placeholder="Haz clic aquí y presiona CTRL+V (o CMD+V) para pegar tus celdas copiadas directamente..."
                      className="w-full h-40 p-8 glass-card border border-white/20 dark:border-white/10 rounded-[2rem] outline-none focus:border-primary focus:ring-4 focus:ring-primary/20 transition-all font-bold text-sm resize-none shadow-inner relative z-10 custom-scrollbar"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-10 animate-in fade-in slide-in-from-right-8 duration-500 relative z-10">
              <div className="glass-card bg-amber-500/10 border border-amber-500/20 p-8 rounded-[2rem] flex sm:flex-row flex-col gap-6 items-center sm:items-start text-center sm:text-left shadow-xl">
                <div className="p-4 bg-amber-500 text-white rounded-2xl shadow-lg shadow-amber-500/30 shrink-0 animate-bounce">
                   <AlertCircle size={28} />
                </div>
                <div>
                   <h4 className="text-sm font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-1">Mapeo Inteligente Activado</h4>
                   <p className="text-xs font-bold text-amber-700/80 dark:text-amber-300/80 leading-relaxed max-w-2xl">
                     Hemos detectado las columnas automáticamente. Revisa que cada cabecera coincida con el tipo de dato correcto antes de proceder a guardar en la base de datos.
                   </p>
                </div>
              </div>

              <div className="glass-card border border-border/50 rounded-[2.5rem] overflow-hidden shadow-2xl">
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left">
                    <thead className="bg-secondary/40 backdrop-blur-md">
                      <tr>
                        {mappings.map((m, i) => (
                           <th key={i} className="p-5 border-b border-border/50 min-w-[180px]">
                              <select 
                                value={m}
                                onChange={(e) => {
                                  const newMaps = [...mappings];
                                  newMaps[i] = e.target.value as ColumnMapping;
                                  setMappings(newMaps);
                                }}
                                className={`w-full p-4 rounded-2xl text-[10px] font-black uppercase border-2 transition-all outline-none cursor-pointer shadow-sm ${
                                    m === 'ignorar' ? 'border-transparent bg-background text-muted-foreground' : 'border-primary bg-primary/10 text-primary shadow-primary/10'
                                }`}
                              >
                                <option value="nombre">📦 NOMBRE DEL PRODUCTO</option>
                                <option value="categoria">🏷️ CATEGORÍA</option>
                                <option value="stock">🔢 UNIDADES FÍSICAS (STOCK)</option>
                                <option value="precio">💰 PRECIO DE VENTA</option>
                                <option value="ignorar">❌ NO IMPORTAR (IGNORAR)</option>
                              </select>
                           </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30 bg-background/50">
                        {rawData.slice(0, 5).map((row, ri) => (
                          <tr key={ri} className="hover:bg-primary/5 transition-colors group">
                            {row.map((cell, ci) => (
                              <td key={ci} className="p-5 text-xs font-bold opacity-70 group-hover:opacity-100 truncate max-w-[180px] border-r border-border/10 last:border-0">
                                {String(cell)}
                              </td>
                            ))}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-col items-center gap-2">
                 <div className="px-6 py-2 bg-secondary/50 rounded-full border border-border/50">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-60 flex items-center gap-2">
                       <span className="w-2 h-2 rounded-full bg-primary animate-pulse" /> 
                       Previsualizando {Math.min(5, rawData.length)} filas de {rawData.length} encontradas
                    </p>
                 </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-8 border-t border-white/10 dark:border-white/5 bg-secondary/30 flex justify-between items-center z-10">
            {step === 'mapping' ? (
                <button onClick={() => setStep('upload')} className="px-8 py-4 font-black text-[11px] uppercase opacity-50 hover:opacity-100 hover:bg-white/50 dark:hover:bg-black/30 rounded-2xl transition-all">Volver atrás</button>
            ) : (
                <button onClick={onClose} className="px-8 py-4 font-black text-[11px] uppercase opacity-50 hover:opacity-100 hover:bg-white/50 dark:hover:bg-black/30 rounded-2xl transition-all">Cancelar</button>
            )}
            
            {step === 'mapping' && (
                <button 
                    onClick={executeImport}
                    disabled={cargando}
                    className="px-10 py-5 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-emerald-500/30 flex items-center gap-3 hover:-translate-y-1 hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:hover:transform-none"
                >
                    {cargando ? <Loader2 size={20} className="animate-spin" /> : <><Check size={20} strokeWidth={3} /> COMEX ({rawData.length - 1} PRODUCTOS)</>}
                </button>
            )}
        </div>
      </div>
    </div>
  );
};
