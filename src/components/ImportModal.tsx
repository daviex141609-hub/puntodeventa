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
    <div className="fixed inset-0 bg-background/90 backdrop-blur-xl z-[150] flex items-center justify-center p-4">
      <div className="bg-card w-full max-w-4xl rounded-[40px] border border-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-8 border-b border-border flex justify-between items-center bg-secondary/5">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary/10 text-primary rounded-2xl">
              <Upload size={24} />
            </div>
            <div>
              <h3 className="text-xl font-black uppercase tracking-tight">Importación Inteligente</h3>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Excel, CSV o Pegar desde portapapeles</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-destructive hover:text-white rounded-xl transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {step === 'upload' ? (
            <div className="space-y-8">
              <div 
                className="border-4 border-dashed border-border rounded-[32px] p-12 flex flex-col items-center justify-center gap-6 hover:border-primary/50 hover:bg-primary/5 transition-all text-center group relative cursor-pointer"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files[0]) processFile(e.dataTransfer.files[0]);
                }}
              >
                <input 
                    type="file" 
                    className="absolute inset-0 opacity-0 cursor-pointer" 
                    accept=".csv,.xlsx,.xls"
                    onChange={(e) => e.target.files?.[0] && processFile(e.target.files[0])}
                />
                <div className="p-5 bg-card rounded-3xl shadow-xl group-hover:scale-110 transition-transform">
                    <FileSpreadsheet className="text-primary" size={48} />
                </div>
                <div>
                    <p className="text-lg font-black uppercase">Arrastra tu Excel o CSV aquí</p>
                    <p className="text-xs text-muted-foreground font-bold uppercase mt-1">O haz clic para explorar tus archivos</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Clipboard className="text-primary" size={20} />
                  <p className="text-xs font-black uppercase">¿Prefieres copiar y pegar?</p>
                </div>
                <textarea 
                    onPaste={handlePaste}
                    placeholder="Haz clic aquí y presiona CTRL+V para pegar tus datos directamente desde Excel..."
                    className="w-full h-32 p-6 bg-secondary/20 border border-border rounded-[24px] outline-none focus:border-primary transition-all text-xs font-medium resize-none"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
              <div className="bg-amber-500/10 border border-amber-500/20 p-6 rounded-3xl flex gap-4 items-center">
                <AlertCircle className="text-amber-500 shrink-0" size={24} />
                <p className="text-[11px] font-bold text-amber-700 leading-tight">
                  Hemos detectado las columnas automáticamente. Revisa que el mapeo sea correcto antes de procesar la importación masiva.
                </p>
              </div>

              <div className="bg-card border border-border rounded-[32px] overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-secondary/20">
                      <tr>
                        {mappings.map((m, i) => (
                           <th key={i} className="p-4 border-b border-border min-w-[150px]">
                              <select 
                                value={m}
                                onChange={(e) => {
                                  const newMaps = [...mappings];
                                  newMaps[i] = e.target.value as ColumnMapping;
                                  setMappings(newMaps);
                                }}
                                className={`w-full p-2 rounded-xl text-[10px] font-black uppercase border-2 transition-all outline-none ${
                                    m === 'ignorar' ? 'border-transparent bg-secondary' : 'border-primary bg-primary/10 text-primary'
                                }`}
                              >
                                <option value="nombre">📦 NOMBRE</option>
                                <option value="categoria">🏷️ CATEGORÍA</option>
                                <option value="stock">🔢 STOCK</option>
                                <option value="precio">💰 PRECIO</option>
                                <option value="ignorar">❌ IGNORAR</option>
                              </select>
                           </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {rawData.slice(0, 5).map((row, ri) => (
                          <tr key={ri} className="hover:bg-secondary/10 transition-colors">
                            {row.map((cell, ci) => (
                              <td key={ci} className="p-4 text-xs font-bold opacity-60 truncate max-w-[150px]">
                                {String(cell)}
                              </td>
                            ))}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-col items-center gap-2 opacity-50 italic">
                 <p className="text-[10px] font-bold">Mostrando las primeras 5 filas del archivo ({rawData.length} totales)</p>
              </div>
            </div>
          )}
        </div>

        <div className="p-8 border-t border-border bg-secondary/5 flex justify-between items-center">
            <button onClick={onClose} className="px-6 py-3 font-black text-xs uppercase opacity-50 hover:opacity-100 transition-opacity">Cancelar</button>
            {step === 'mapping' && (
                <button 
                    onClick={executeImport}
                    disabled={cargando}
                    className="px-8 py-3 bg-primary text-white rounded-2xl font-black text-sm shadow-xl shadow-primary/30 flex items-center gap-3 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                >
                    {cargando ? <Loader2 size={18} className="animate-spin" /> : <><Check size={18} /> INICIAR IMPORTACIÓN ({rawData.length - 1} PRODUCTOS)</>}
                </button>
            )}
        </div>
      </div>
    </div>
  );
};


