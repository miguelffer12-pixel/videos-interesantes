# Plan del canal: «¿Y eso cómo va?»

> Lo ves todos los días, pero ¿sabes cómo funciona?
> Este es el documento de referencia: cualquier chat nuevo empieza leyéndolo y lo sigue.

## 1. Decisiones tomadas (1-dic-2026)

| Tema | Decisión | Por qué |
|---|---|---|
| Nombre | **¿Y eso cómo va?** · usuario sugerido: `@yesocomova` (alternativas: `@yesocomova_`, `@y.eso.como.va`) | Es una pregunta, igual que los ganchos, y suena muy de España. |
| Estilo base | **A · Monigotes en pantalla partida**: fondo crema `#F4F1EA`, trazo `#2B2B2B`, grises cálidos y **un solo acento mostaza `#FFB020`** (rojo `#E5533D` solo para «MITO» o tachar) | Comparar a dos personas es el formato que más funciona en el nicho, y además es rápido de producir. |
| Estilo 2 | **C · Plano técnico** (fondo azul de plano `#14305A`, líneas claras y el mismo acento mostaza) para «cómo funciona» de objetos | Diferencia el canal frente a los que usan 3D. Se crea su kit en el primer vídeo que lo use. |
| Estilo especial | B · Libro ilustrado con acuarela: solo para especiales (historia o animales) si los A y C funcionan | Es el más lento de producir. |
| Tipografía | **Fredoka** (redonda y amable), negrita para los subtítulos | Se lee bien en el móvil y tiene personalidad. |
| Personaje | No hay mascota: los protagonistas son monigotes y el «estás aquí» mostaza | Menos dibujo por vídeo y la identidad está en el color y el formato. |
| Series | Vídeos independientes con 3 series fijas: **Dos personas, un hábito** (A) · **Por dentro** (C, objetos) · **Bicho raro** (A, animales) | Cada vídeo se entiende solo y la serie hace que se reconozca el formato. |
| Cierre | Tarjeta mostaza «¿Y eso cómo va?» en el último segundo | Es la marca del canal y no alarga el vídeo. |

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

## 6. Cola de ideas (en orden; la tarea diaria coge la primera)
Los datos se comprueban al escribir cada guion. Si alguno no se confirma en 2 fuentes, se pasa a la siguiente idea.

1. **¿Cómo calienta el microondas sin fuego?** (C · Por dentro). Analogía: una multitud a la que mandan girar millones de veces por segundo y se calienta por el roce. Giro: se descubrió por una chocolatina que se derritió en un bolsillo (Percy Spencer, años 40). *Kit C nuevo → Opus.*
2. **Estos dos estudian lo mismo. Uno lo olvida casi todo en un día.** (A · Dos personas). La curva del olvido (Ebbinghaus, 1885) y el repaso espaciado. Giro: Ebbinghaus experimentó consigo mismo con sílabas sin sentido.
3. **¿Cómo duerme un delfín sin ahogarse?** (A · Bicho raro). Duerme con medio cerebro. Giro: algunas aves también lo hacen, incluso volando (fragatas, estudio de 2016).
4. **¿Cómo sabe tu móvil dónde estás?** (C · Por dentro). Satélites con relojes atómicos. Giro: sin corregir la relatividad de Einstein, el GPS se equivocaría kilómetros cada día.
5. **¿Por qué llorar cortando cebolla?** (C · Por dentro). Un gas que se forma al romper las células. Giro: en Japón crearon una cebolla que no hace llorar.
6. **El pulpo tiene tres corazones… y uno se para al nadar** (A · Bicho raro). Giro: por eso prefiere arrastrarse.
7. **¿Por qué se arrugan los dedos en el agua?** (A · Dos personas). No es el agua: lo controla el sistema nervioso (si el nervio está dañado, no se arrugan). Giro: la hipótesis del agarre en mojado, contada como hipótesis.
8. **¿Por qué la semana tiene 7 días?** (A). Babilonia y las fases de la Luna. Giro: la Francia revolucionaria probó semanas de 10 días.
9. **Si el cielo es azul, ¿por qué el atardecer es naranja?** (C). La luz azul se dispersa más. Giro: en Marte el atardecer es azul (NASA).
10. **Estos dos están en clase: uno bosteza y el otro también** (A · Dos personas). Por qué se contagia el bostezo. Giro: también entre perros y personas (solo si se confirma en 2 fuentes).
11. **¿Qué hay dentro de un código de barras?** (C · Por dentro). Giro: lo primero que se escaneó fue un paquete de chicles (1974).
12. **¿Cómo «habla» el mando con la tele?** (C · Por dentro). Luz infrarroja en clave. Giro: la cámara del móvil la ve.

## 7. Automatización (pendiente de activar)
- **Diaria:** coge la idea 1 de la cola → comprueba los datos → escribe el guion → lo revisa → lo produce → actualiza este plan (pasa la idea a «Hechos») → manda el MP4, la portada y el post al móvil.
- **Semanal:** busca en las fuentes fiables y con vidIQ 10 ideas nuevas, cada una con gancho y fuentes, y las añade al final de la cola.

## 8. Lo que funciona ahora (vidIQ, TikTok en español, nov-2026)
- Un objeto cotidiano con un dato que choca («El lado azul de la goma no borra el boli: borra el papel», 2,1 M de visitas).
- Animales raros contados con una pregunta (pez luna, 2,9 M; abejas, 880 K).
- Comparar a dos personas (mosquitos, 1,2 M). Referencia: hábitos, animales y objetos, más de 340 K; actualidad y salud, menos de 5 K.
- Casi todos los que destacan son 3D, así que un 2D limpio y reconocible es lo que nos diferencia.
