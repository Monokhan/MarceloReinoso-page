# Marcelo Reinoso · sitio personal

Presentación profesional como científico de datos e ingeniero de ejecución en minas.
Publicado en <https://monokhan.github.io/MarceloReinoso-page/>.

HTML, CSS y JavaScript sin dependencias ni compilación.

## Estructura

| Ruta | Contenido |
|---|---|
| `index.html` | Todo el texto del sitio |
| `assets/css/sitio.css` | Diseño; los colores están al inicio, en `:root` |
| `assets/js/sondajes.js` | Portada 3D y curvas de ley de corte |
| `assets/js/sondajes-datos.js` | Compósitos de 15 m, generados por el script de abajo |
| `herramientas/preparar_sondajes.py` | Une collares, desviación y leyes, y compone a largo fijo |
| `assets/fonts/` | Sofia Sans, licencia OFL |

## Ver en local

```bash
python -m http.server 8000
```

## Regenerar los datos de la portada

```bash
git clone https://github.com/Monokhan/Compositacion-de-sondajes-mineros-en-python datos
python herramientas/preparar_sondajes.py datos
```

De los 129 sondajes originales se usan los 126 que tienen leyes.
