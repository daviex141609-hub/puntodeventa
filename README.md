# 🚀 Antigravity POS - Sistema de Punto de Venta Premium

Bienvenido a **Antigravity POS**, una solución de punto de venta moderna construida con **Tauri v2**, **React**, **Vite** y con persistencia en **Supabase** (vía Insforge).

## ✨ Características Principales

- **📦 Gestión de Inventario Inteligente**: Importación masiva desde Excel/CSV y pegado directo desde portapapeles.
- **📊 Reportes Avanzados**: Visualización interactiva de ingresos y productos top con Recharts.
- **📄 Generación de Boletas**: Creación de PDFs automáticos con guardado y apertura instantánea.
- **💻 Experiencia Nativa**: Aplicación de escritorio multiplataforma ultra-rápida.
- **🎨 UI/UX de Alta Gama**: Diseño moderno con soporte para modo oscuro, animaciones fluidas y buscador inteligente.

---

## 🛠️ Requisitos Previos

Antes de comenzar, asegúrate de tener instalado lo siguiente:

1.  **Node.js** (v18 o superior)
2.  **Rust & Cargo**: Necesario para compilar Tauri. [Instalar Rust](https://www.rust-lang.org/tools/install).
3.  **WebView2**: (Generalmente incluido en Windows 10/11).

---

## 🚀 Instrucciones de Ejecución

### 1. Clonar e Instalar Dependencias
```powershell
npm install
```

### 2. Configuración de Entorno (Crucial)
Si estás en Windows y el comando `cargo` no se reconoce directamente, debes asegurar que el path de Cargo esté disponible.

### 3. Ejecutar en Modo Desarrollo (Hot Reload)
Usa este comando para abrir la aplicación y ver los cambios en tiempo real:
```powershell
$env:PATH += ";$env:USERPROFILE\.cargo\bin"; npm run tauri dev
```

### 4. Compilar para Producción (Generar .exe)
Para crear el instalador final de la aplicación:
```powershell
$env:PATH += ";$env:USERPROFILE\.cargo\bin"; npm run tauri build
```
El instalador se generará en: `src-tauri/target/release/bundle/nsis/`

---

## 📂 Estructura del Proyecto

- `src/`: Lógica del frontend (React + Tailwind).
  - `components/`: Secciones de la app (POS, Almacén, Reportes, Config).
  - `lib/`: Generador de PDF e integración con base de datos.
- `src-tauri/`: Código nativo en Rust y configuración de capacidades (permisos de archivos, etc).

---

## 🛡️ Permisos y Seguridad (Tauri Capabilities)
La aplicación tiene permisos configurados en `src-tauri/capabilities/default.json` para:
- Escribir y leer archivos en `Documentos`, `Descargas` y `Escritorio`.
- Abrir archivos PDF automáticamente con la aplicación predeterminada del sistema.

---

## 📝 Notas de Desarrollo
Si encuentras errores de permisos al abrir el PDF, asegúrate de que el plugin `opener` de Tauri v2 esté correctamente configurado con `opener:allow-open-path`.

---
*Desarrollado con ❤️ por el equipo de Antigravity.*
