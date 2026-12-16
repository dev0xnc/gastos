# CasaGastos

Aplicación web compartida para registrar gastos del hogar. Frontend estático (HTML/CSS/JS), GitHub Pages para publicar y Supabase como base de datos online con sincronización en tiempo real.

## Funciones
- Agregar, editar y borrar gastos.
- Calendario mensual con indicador de días que tienen movimientos.
- Resumen de hoy, mes actual y día seleccionado.
- Historial por fecha, categoría, importe, persona y nota.
- Actualización automática entre dispositivos mediante Supabase Realtime.
- Diseño adaptable a celular y PC.

## 1. Crear la base de datos en Supabase
1. Entrá en https://supabase.com/ y creá un proyecto.
2. Abrí **SQL Editor** y ejecutá todo el contenido de `supabase.sql`.
3. En **Project Settings > API** (o Connect), copiá la **Project URL** y la clave pública **anon / publishable**.
4. No copies la clave `service_role` ni ninguna clave secreta.

## 2. Configurar la aplicación
1. Duplicá `config.example.js` y llamá al archivo `config.js`.
2. Abrí `config.js` y reemplazá:
   - `SUPABASE_URL`: URL de tu proyecto.
   - `SUPABASE_ANON_KEY`: clave pública anon/publishable.
3. Opcional: cambiá `CURRENCY` si no querés usar ARS.

`config.js` está excluido por `.gitignore` para que no se suba accidentalmente. Como la clave anon es pública por diseño, el sitio puede usarla en el navegador; la seguridad de los datos depende de las políticas RLS de Supabase.

## 3. Publicar en GitHub Pages
1. Creá un repositorio en GitHub, por ejemplo `casa-gastos`.
2. Editá `config.js` con la URL y la clave pública de Supabase. Este archivo se incluye en el repositorio porque GitHub Pages necesita servirlo junto con la página.
3. En el repositorio: **Settings > Pages**.
4. En **Build and deployment**, elegí **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guardá.
5. Esperá el despliegue. GitHub mostrará la URL pública del sitio.

> Si querés que el sitio funcione para todos, `config.js` debe estar disponible en la web publicada. La URL y la clave anon son datos públicos. Nunca uses una clave `service_role`.

## 4. Comprobar sincronización
1. Abrí la web en dos dispositivos o navegadores.
2. Agregá un gasto en uno.
3. Debería aparecer en el otro automáticamente. Si no ocurre, revisá que la tabla `expenses` esté incluida en la publicación `supabase_realtime`.

## Acceso libre: advertencia
El modo abierto permite que cualquier persona que conozca la URL pueda agregar, modificar y eliminar los registros. No hay usuarios, permisos por integrante ni historial de auditoría. Compartí el enlace solo con personas de confianza. Si más adelante necesitás limitar el acceso, se puede incorporar inicio de sesión y permisos.

## Notas técnicas
- No usa `localStorage` para almacenar los gastos. La fuente de verdad es Supabase.
- La fecha se guarda como `date` y se interpreta en el calendario local del navegador.
- La app requiere conexión a Internet para consultar y guardar datos.
