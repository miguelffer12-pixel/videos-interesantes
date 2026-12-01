# Plan del canal: «Ahora entiendo»

> Lo ves todos los días, pero ¿sabes cómo funciona?
> Este es el documento de referencia: cualquier chat nuevo empieza leyéndolo y lo sigue.

## 1. Decisiones tomadas (1-dic-2026)

| Tema | Decisión | Por qué |
|---|---|---|
| Nombre | **Ahora entiendo** (cambiado por el usuario el 1-dic-2026; antes «¿Y eso cómo va?») · usuario sugerido: `@ahoraentiendo` | El momento «¡ajá!» al final de cada vídeo. |
| Estilo base | **A · Monigotes en pantalla partida**: fondo crema `#F4F1EA`, trazo `#2B2B2B`, grises cálidos y **un solo acento mostaza `#FFB020`** (rojo `#E5533D` solo para «MITO» o tachar) | Comparar a dos personas es el formato que más funciona en el nicho, y además es rápido de producir. |
| Estilo 2 | **C · Plano técnico** (fondo azul de plano `#14305A`, rejilla, «FIG. n — …» arriba, líneas claras, acento mostaza, coral `#FF6B57` para calor y azul `#6FB7FF` para frío) para «cómo funciona» de objetos | Diferencia el canal frente a los que usan 3D. Kit hecho en el vídeo 002 (`motor/kit-plano.js`). |
| Estilo especial | B · Libro ilustrado con acuarela: solo para especiales (historia o animales) si los A y C funcionan | Es el más lento de producir. |
| Tipografía | **Fredoka** (redonda y amable), negrita para los subtítulos | Se lee bien en el móvil y tiene personalidad. |
| Personaje | No hay mascota: los protagonistas son monigotes. Logo: **bombilla encendida con un «!»** sobre azul de plano (`marca/foto-perfil.png`) | La bombilla es el «ahora entiendo». |
| Series | Vídeos independientes con 3 series fijas: **Dos personas, un hábito** (A) · **Por dentro** (C, objetos) · **Bicho raro** (A, animales) | Cada vídeo se entiende solo y la serie hace que se reconozca el formato. |
| Cierre | Tarjeta mostaza **«Ahora entiendo»** con la bombilla en el último segundo. Los vídeos 001–004 se hicieron con «¿Y eso cómo va?» | Es la marca del canal y no alarga el vídeo. |

## 2. Formato fijo de cada vídeo
- 1080×1920, 30 fps, **61–65 s** (para poder entrar en programas de monetización que piden más de 1 minuto).
- Zonas seguras: nada importante por debajo de y = 1536 (20 % inferior) ni a la derecha de x = 950 (12 %). Dibujo en x 40–910 e y 560–1500.
- Subtítulos arriba (y ≈ 250–450), de 2 a 4 palabras, con la palabra clave en una caja mostaza.
- Estructura: **gancho** (pregunta o comparación, 0–4 s) → **contexto** → **explicación con una analogía cotidiana** → **dato concreto que sorprende** → **giro o remate** (≤ 6 s) → tarjeta final.
- Voz: Kokoro `em_alex` a 1,05 (narrador). `ef_dora` y `em_santa` quedan para un segundo personaje si hace falta.
- Música lo-fi generada a 78 BPM, unos 21 dB por debajo de la voz (con «ducking»). Los efectos son puntuales: pop, whoosh, ding, sello, lápiz o pasos.
- Mezcla: -14 LUFS, ≤ -2 dBTP, AAC 192 kbps.
- Entrega: MP4 + portada JPG + `entrega/textos-publicacion.md`, con un texto por red:
  - **TikTok**: descripción (gancho en la 1.ª línea, 2–3 líneas, pregunta y 6–8 hashtags), texto de portada, comentario fijado y aviso de IA.
  - **YouTube Shorts**: título de 100 caracteres como máximo con la frase que se busca + #shorts, descripción con el dato y la fuente, 10–15 etiquetas (sacadas con vidIQ keyword research, país ES) y aviso de «contenido sintético».
  - **Instagram Reels**: descripción con una llamada a guardar el vídeo, 6–8 hashtags y etiqueta de IA.
  - Hashtags: 2 amplios (#curiosidades #sabiasque) + 2 del tema + 2 de nicho con búsquedas en España.

## 3. Reglas de contenido
- Sí: hábitos comparando a dos personas, animales con un dato curioso y objetos cotidianos por dentro. También ciencia, historia, tecnología y cuerpo humano si se cuentan como curiosidad.
- No: noticias de actualidad ni consejos médicos. Nada de terror.
- Cada dato tiene que estar en **2 fuentes fiables e independientes**. Si no coinciden, no se usa o se cuenta como mito desmentido. Reddit solo sirve para sacar ideas.
- El guion se escribe con palabras propias. Las fuentes y la sección «Revisión» van en `videos/NNN-*/guion.md`.
- Revisión en 3 pasadas (datos y escéptico, oído, impacto). Si el gancho o el final sacan menos de 8, se reescriben.
- Antes del render: hoja de contactos cada 1,5 s, mirada como en el móvil. Lo que haya que explicar, se redibuja.

## 4. Cómo se produce (resumen; los detalles están en `codigo-motor.md`)
```
python3 motor/voz.py videos/NNN-x           # voz + tiempos reales de cada trozo
node motor/render.js videos/NNN-x --hoja    # hoja de contactos para revisar
node motor/sfx.js videos/NNN-x              # efectos sincronizados
python3 motor/audio.py videos/NNN-x         # música + efectos + mezcla a -14 LUFS
node motor/render.js videos/NNN-x           # un MP4 por escena (en paralelo)
node motor/render.js videos/NNN-x --portada
bash motor/montar.sh videos/NNN-x NNN-x     # une, normaliza y entrega
```
Modelos: Opus si hay que dibujar un kit nuevo (el primer vídeo del estilo C o muchos dibujos nuevos) y Sonnet si se reutiliza el kit. Un chat nuevo por vídeo o por tanda.

## 5. Hechos
| N.º | Vídeo | Serie | Estado |
|---|---|---|---|
| 001 | ¿Por qué caminamos en círculos? | Dos personas, un hábito | Entregado el 1-dic-2026 |
| 002 | ¿Cómo calienta el microondas sin fuego? | Por dentro (estilo C, kit creado) | Entregado el 1-dic-2026 |
| 003 | ¿Por qué se arrugan los dedos en el agua? | Dos personas, un hábito | Entregado el 1-dic-2026 |
| 004 | ¿Por qué la cebolla te hace llorar? | Por dentro | Entregado el 1-dic-2026 |
| 005 | Tu brazo se va a levantar solo (Kohnstamm) | Dos personas / reto | Entregado el 1-dic-2026 (ya con la tarjeta «Ahora entiendo») |
| 006 | ¿Por qué la tostada cae del lado de la mantequilla? | Suelta | Entregado el 1-dic-2026 |
| 007 | Leer en voz alta (efecto de producción) | Dos personas, un hábito | Entregado el 1-dic-2026 |

## 6. Cola de ideas (en orden; la tarea diaria coge la primera)
> Numeración de la primera lista que se le enseñó al usuario (cuando pide «haz el N», es esta): 1 círculos ✅ · 2 delfines · 3 microondas ✅ · 4 GPS · 5 cielo azul/Marte · 6 cebolla ✅ · 7 curva del olvido · 8 semana de 7 días · 9 dedos arrugados ✅ · 10 pulpo · 11 espejismo · 12 ratas que ríen · 13 brazo que sube solo ✅ · 14 relojes a las 10:10 · 15 PIN de 4 cifras · 16 tostada ✅ · 17 rayas de cebra · 18 ronroneo · 19 microondas y wifi · 20 leer en voz alta ✅.

Los datos se comprueban al escribir cada guion. Si alguno no se confirma en 2 fuentes, se pasa a la siguiente idea.

1. **Estos dos estudian lo mismo. Uno lo olvida casi todo en un día.** (A · Dos personas). La curva del olvido (Ebbinghaus, 1885) y el repaso espaciado. Giro: Ebbinghaus experimentó consigo mismo con sílabas sin sentido.
2. **¿Cómo duerme un delfín sin ahogarse?** (A · Bicho raro). Duerme con medio cerebro. Giro: algunas aves también lo hacen, incluso volando (fragatas, estudio de 2016).
3. **¿Cómo sabe tu móvil dónde estás?** (C · Por dentro). Satélites con relojes atómicos. Giro: sin corregir la relatividad de Einstein, el GPS se equivocaría kilómetros cada día.
4. **El pulpo tiene tres corazones… y uno se para al nadar** (A · Bicho raro). Giro: por eso prefiere arrastrarse.
5. **¿Por qué la semana tiene 7 días?** (A). Babilonia y las fases de la Luna. Giro: la Francia revolucionaria probó semanas de 10 días.
6. **Si el cielo es azul, ¿por qué el atardecer es naranja?** (C). La luz azul se dispersa más. Giro: en Marte el atardecer es azul (NASA).
7. **Estos dos están en clase: uno bosteza y el otro también** (A · Dos personas). Por qué se contagia el bostezo. Giro: también entre perros y personas (solo si se confirma en 2 fuentes).
8. **¿Qué hay dentro de un código de barras?** (C · Por dentro). Giro: lo primero que se escaneó fue un paquete de chicles (1974).
9. **¿Cómo «habla» el mando con la tele?** (C · Por dentro). Luz infrarroja en clave. Giro: la cámara del móvil la ve.

### Ideas nuevas (búsqueda del 1-dic-2026: vidIQ + fuentes). Números 11–20
Señales de vidIQ (TikTok en español, últimos 45 días): lo que más arrasa son el **cuerpo y las sensaciones** («¿sientes que te caes al dormirte?», «tu brazo se va a levantar solo», 1,3 M), los **animales con un dato tierno o raro** (ratas que ríen, 746 K; pez luna, 2,9 M) y las **ilusiones de lo cotidiano** (el charco de la carretera). Los ganchos que mejor funcionan rompen una creencia («NO es agua», «NO es infección»).

11. **Ese charco de la carretera NO es agua** (C · Por dentro). El aire caliente del asfalto curva la luz del cielo; el cerebro cree que la luz viene en línea recta y «pone» el cielo en el suelo. Giro: es una imagen del cielo, por eso se aleja cuando te acercas. *Fuentes: EarthSky · Scientific American · Live Science · Mental Floss.*
12. **Si le haces cosquillas a una rata, se ríe** (A · Bicho raro). Chillidos de 50 kHz que no oímos (Panksepp; Ishiyama y Brecht, *Science* 2016). Giro: después buscan la mano que les hizo cosquillas, y si están estresadas, no se ríen. Matiz: «risa» entre comillas; no tienen sentido del humor. *Fuentes: Science News · National Geographic · NPR · PubMed 12954448.*
13. **✅ HECHO · Pruébalo: tu brazo se va a levantar solo** (A · Dos personas; reto para comentarios). Fenómeno de Kohnstamm (1915): empujas el marco de una puerta unos 30–60 s, te apartas y el brazo sube solo. Le pasa a 3 de cada 4 personas. Giro: aún no se sabe del todo por qué, y el brazo «pesa menos» porque el cerebro no ha dado la orden. *Fuentes: Wikipedia · revisión en PMC5486926 · Physiological Society · Frontiers.*
14. **¿Por qué los relojes de los anuncios marcan las 10:10?** (A). Antes se usaban las 8:20, pero parecía una cara triste. Un estudio de 2017 (*Frontiers in Psychology*) vio que las 10:10 alegran más y dan más ganas de comprar; Timex dice que es por simetría y por el logo. Giro: Timex usa en realidad las 10:09:36. *Fuentes: Frontiers 2017 · Scientific American · PetaPixel · NPR.*
15. **¿Por qué tu PIN tiene 4 cifras?** (A · historia). El inventor del cajero (John Shepherd-Barron, 1967) quería 6 cifras; su mujer le dijo que solo recordaba 4. Matiz: lo contó él mismo a la BBC (es una anécdota). Giro: medio mundo usa el PIN que cabía en la memoria de una persona. *Fuentes: Wikipedia (cita a la BBC) · Schneier on Security · ATM Marketplace.*
16. **✅ HECHO · ¿Por qué la tostada cae siempre del lado de la mantequilla?** (A). No es mala suerte: desde la altura de una mesa le da tiempo a dar media vuelta (Matthews, *European Journal of Physics* 1995; Ig Nobel 1996). Giro: con una mesa de más de 3 m caería bien, y las mesas miden lo que miden porque nosotros medimos lo que medimos. *Fuentes: Eur. J. Phys. 16:172 · Wikipedia · Gizmodo.*
17. **¿Para qué sirven las rayas de la cebra?** (A · Bicho raro). Para despistar a los tábanos: llegan, pero no frenan bien y aterrizan mucho menos (Caro et al., *PLOS ONE* 2019). Giro: vistieron caballos con pijamas de cebra y les picaron menos… salvo en la cabeza, que iba sin rayas. *Fuentes: Univ. Bristol · UC Davis · Smithsonian · Axios.*
18. **¿Cómo ronronea un gato?** (A · Bicho raro). Unas «almohadillas» en sus cuerdas vocales le permiten vibrar muy grave, a unos 25–30 Hz (Herbst et al., *Current Biology* 2023). Giro: la laringe sola ronroneó sin señal del cerebro, como la «voz rota» (*vocal fry*) de los cantantes. Matiz: estudio con laringes y la teoría antigua no queda del todo descartada. *Fuentes: Univ. Viena · ScienceDaily · Smithsonian · Live Science.*
19. **¿Por qué el wifi va mal cuando pones el microondas?** (C · Por dentro, continúa el 002). Los dos usan la banda de 2,4 GHz y el microondas «grita» en la misma frecuencia. Giro: esa banda se reservó primero para hornos y aparatos industriales, y el wifi se coló después; la banda de 5 GHz no se entera. *Fuentes: Gizmodo · ScienceABC · SlashGear · patente USPTO 10869274.*
20. **✅ HECHO · Estos dos estudian lo mismo: uno lo lee en voz alta** (A · Dos personas). El «efecto de producción» (MacLeod et al., 2010): lo dicho en voz alta se recuerda mejor porque deja una huella distinta. Giro: también funciona escribiéndolo o tecleándolo, pero no mejora la comprensión de textos largos (estudio de 2024). *Fuentes: Univ. de Waterloo (laboratorio de MacLeod) · revisión MacLeod y Bodner 2017 · J. Exp. Psych. 2010.*

## 7. Automatización (pendiente de activar)
- **Diaria:** coge la idea 1 de la cola → comprueba los datos → escribe el guion → lo revisa → lo produce → actualiza este plan (pasa la idea a «Hechos») → manda el MP4, la portada y el post al móvil.
- **Semanal:** busca en las fuentes fiables y con vidIQ 10 ideas nuevas, cada una con gancho y fuentes, y las añade al final de la cola.

## 8. Lo que funciona ahora (vidIQ, TikTok en español, nov-2026)
- Un objeto cotidiano con un dato que choca («El lado azul de la goma no borra el boli: borra el papel», 2,1 M de visitas).
- Animales raros contados con una pregunta (pez luna, 2,9 M; abejas, 880 K).
- Comparar a dos personas (mosquitos, 1,2 M). Referencia: hábitos, animales y objetos, más de 340 K; actualidad y salud, menos de 5 K.
- Casi todos los que destacan son 3D, así que un 2D limpio y reconocible es lo que nos diferencia.
