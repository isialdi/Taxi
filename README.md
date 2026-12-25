# Taxi por España

Juego de conducción en el navegador: llevas un taxi por España sobre foto aérea real, con relieve, calles y edificios en 3D y rutas por carretera de verdad. Recoges pasajeros, sigues el GPS, cobras la carrera y coleccionas los 8.131 municipios.

## Cómo jugar

Abre `taxi-por-espana-v2.0/index.html` con Chrome u otro navegador moderno. Necesita internet. No hay que instalar nada.

- **Móvil:** Gas arranca y sigue solo, Freno para, el joystick cambia de carril.
- **Ordenador:** flechas o WASD, espacio para frenar, H claxon, M mapa, B buscar un pueblo.
- **Duración:** en el menú o en el garaje eliges si 3 horas reales duran 3 o 6 minutos.

La partida se guarda en el propio navegador.

## Modificarlo

El código está en `taxi-por-espana-v2.0/src`. Tras cambiar algo, ejecuta esto para rehacer `index.html`:

```
python3 taxi-por-espana-v2.0/src/monta.py
```

## Datos y servicios

- Foto aérea: PNOA, © Instituto Geográfico Nacional, CC BY 4.0
- Calles y edificios: © colaboradores de OpenStreetMap, OpenMapTiles, OpenFreeMap
- Municipios: © Instituto Geográfico Nacional (CC BY 4.0) y GeoNames
- Rutas: OSRM (servidores públicos de FOSSGIS y Project OSRM)
- Relieve: © Mapterhorn
- Librerías: MapLibre GL JS y three.js
