# PasoTAI para Android

Este proyecto genera dos cosas a la vez cuando lo subes a GitHub:

1. **La app instalable desde Chrome (PWA).** Se instala como una app más, con icono propio y sin barra del navegador, y funciona sin conexión.
2. **Un APK de Android.** GitHub lo compila automáticamente y lo deja en la sección *Releases* de tu repositorio.

```
web/                  La app (la misma que usas en Claude)
android/              Proyecto Android que envuelve la app
.github/workflows/    Instrucciones para que GitHub compile el APK y publique la web
```

## Paso 1 · Súbelo a GitHub (mejor desde el ordenador)
1. En github.com, crea un repositorio **público** llamado `pasotai`.
2. Pulsa **uploading an existing file**, arrastra **todo el contenido** de esta carpeta (`web`, `android`, `.github` y `LEEME.md`) y pulsa **Commit changes**.
   - La carpeta `.github` empieza por punto y algunos sistemas la ocultan. Si no aparece en GitHub, créala a mano: **Add file → Create new file**, escribe el nombre `.github/workflows/apk.yml` y pega el contenido del archivo. Repite lo mismo con `pages.yml`.
3. Ve a **Settings → Pages** y, en *Source*, elige **GitHub Actions**.
4. Abre la pestaña **Actions**. Verás dos procesos en marcha que tardan unos 3 minutos.

## Paso 2a · Instalar el APK
1. En el móvil, abre `https://github.com/TU-USUARIO/pasotai/releases`.
2. Descarga **PasoTAI.apk** y ábrelo.
3. Android te pedirá permiso para instalar apps de Chrome («orígenes desconocidos»). Concédelo e instala la app.

Cada vez que subas cambios, GitHub genera una versión nueva del APK.

## Paso 2b · O instalar desde Chrome (sin APK)
1. En el móvil, abre `https://TU-USUARIO.github.io/pasotai/` con Chrome.
2. Abre el menú ⋮ y pulsa **Instalar aplicación** (o **Añadir a pantalla de inicio**).

## Tu progreso
- Cada instalación guarda el progreso en el propio móvil: el APK, la versión de Chrome y la versión de Claude van por separado.
- **Para pasar el progreso de una a otra:** en la versión de origen, ve a **Ajustes → Copiar copia de seguridad**, pega el texto en una nota y, en la de destino, usa **Ajustes → Restaurar copia**.
- **Funciones de Claude:** la IA («Explícamelo más fácil» y las preguntas generadas) y la sincronización automática solo funcionan dentro de Claude. Todo lo demás funciona igual en el APK y en Chrome.

## Si algo falla
- **Actions en rojo con un error de permisos al publicar:** ve a Settings → Actions → General → Workflow permissions, marca **Read and write permissions** y vuelve a lanzar el proceso desde Actions → *Run workflow*.
- **No ves cambios en la versión de Chrome:** cierra la app y ábrela otra vez; se actualiza en la siguiente apertura.
