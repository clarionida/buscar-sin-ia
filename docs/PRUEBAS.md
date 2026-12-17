# Pruebas manuales

Hazlas en Google real después de cargar la extensión sin empaquetar. Para cada caso, marca ✅ o ❌ y anota la URL si algo falla.

**Preparación**
- Usa una ventana normal y otra de incógnito con la extensión permitida en incógnito (`chrome://extensions` → Detalles → «Permitir en incógnito»).
- Para ver Google en otro idioma, agrega `&hl=es` o `&hl=en` a la URL, o cámbialo en la configuración de Google.
- Los resúmenes de IA y los anuncios cambian según el país, la cuenta y la consulta. Si una búsqueda no muestra el bloque, prueba otra de la lista.

**Búsquedas sugeridas**
- Con resumen de IA: «qué es la fotosíntesis», «cómo quitar manchas de café», «diferencia entre virus y bacteria».
- Con anuncios: «seguro de auto», «vuelos baratos a Cancún», «comprar laptop».
- Con compras: «tenis para correr», «licuadora».
- Con «Otras preguntas»: «cuánto duerme un gato».
- Con videos: «cómo hacer pan casero», «tutorial excel tabla dinámica».
- Con foros: «mejor teclado mecánico reddit», «vale la pena comprar steam deck».
- Sin bloques: «site:wikipedia.org gato».

## 1. Resúmenes de IA (activado por defecto)
- [ ] Con la opción activada, el «Resumen de IA» no aparece y no se ve un parpadeo al cargar.
- [ ] Desactívala en el popup con la pestaña abierta: el resumen aparece sin recargar.
- [ ] Vuelve a activarla: desaparece sin recargar.
- [ ] Con `&hl=en`, «AI Overview» también desaparece.
- [ ] Con `&hl=pt-BR` en google.com.br, «Visão geral criada por IA» también desaparece.
- [ ] Si el resumen tarda en generarse, desaparece cuando termina de cargar.
- [ ] El primer resultado normal sigue visible y en su lugar, sin hueco arriba.

## 2. Modo IA (activado por defecto)
- [ ] La pestaña «Modo IA» no aparece en la barra de pestañas y no deja hueco.
- [ ] El botón de «Modo IA» junto a la caja de búsqueda no aparece, ni en resultados ni en la portada de google.com.
- [ ] Al desactivar la opción, ambos reaparecen sin recargar.
- [ ] Las demás pestañas (Todo, Imágenes, Videos, Noticias…) siguen visibles.

## 3. Anuncios (activado por defecto)
- [ ] Los anuncios de arriba («Patrocinado») no aparecen.
- [ ] Los anuncios de abajo de la página tampoco.
- [ ] El carrusel de productos patrocinados no aparece.
- [ ] Al desactivar la opción, los anuncios reaparecen sin recargar.

## 4. Compras (desactivado por defecto)
- [ ] Con la opción apagada, los bloques de productos se ven.
- [ ] Al activarla, desaparecen «Productos populares» o «Productos» y los carruseles de precios.
- [ ] El panel de información de la derecha (por ejemplo, de una marca) no desaparece entero.
- [ ] Busca «comida para perros»: las cuadrículas de productos **sin título** (precio, tienda, «PRECIO BAJO») desaparecen.
- [ ] Los resultados normales de tiendas (Walmart, Mercado Libre…) siguen visibles aunque muestren fotos o precios.
- [ ] En la pestaña **Shopping** los productos se ven normal aunque la opción esté activa.

## 5. «Otras preguntas de los usuarios» (desactivado)
- [ ] Al activarla, desaparece el bloque completo, incluido el encabezado.
- [ ] Si abriste una pregunta antes de activarla, el bloque desaparece igual y no se lleva resultados vecinos.
- [ ] Al desactivarla, reaparece.

## 6. Videos (desactivado)
- [ ] Al activarla, desaparecen los carruseles «Videos» y «Videos cortos».
- [ ] Un resultado normal de YouTube (con título azul) **sigue visible**.
- [ ] La pestaña «Videos» de la barra superior sigue visible.
- [ ] El panel de la derecha no desaparece entero aunque tenga una sección «Videos».

## 7. «Debates y foros» (desactivado)
- [ ] Al activarla, desaparece el bloque.
- [ ] La pestaña «Foros» de la barra superior sigue visible.

## 7a. Bloques de imágenes (desactivado)
- [ ] Busca «atún en lata para gatos»: con la opción activa desaparece el recuadro «Imágenes» con «Mostrar más imágenes».
- [ ] La pestaña «Imágenes» de arriba sigue visible y funciona.
- [ ] Las fotos del panel de información de la derecha siguen visibles.
- [ ] Al desactivarla, el recuadro reaparece sin recargar.

## 7a2. Mapas y lugares (desactivado)
- [ ] Busca «comida para perros» o «farmacia cerca»: con la opción activa desaparece el bloque «Sitios» con el mapa, los negocios y «Más lugares».
- [ ] Busca un lugar concreto (por ejemplo «Museo Frida Kahlo»): el panel de información de la derecha, con su mapa, sigue visible.
- [ ] Con «compras» y «mapas y lugares» activos, la fila de filtros «En stock · Abierto ahora · Mejor valorados» desaparece completa y las pestañas de arriba siguen visibles.
- [ ] Con solo una de las dos activa, la fila de filtros sigue visible.

## 7b. «También se buscó» (desactivado)
- [ ] Al activarla, desaparece el recuadro «También se buscó» («Búsquedas relacionadas») del final de la página.
- [ ] La paginación («Siguiente», números de página) sigue visible.
- [ ] Entra a un resultado y vuelve atrás: si Google muestra «La gente también busca» debajo de ese resultado, el recuadro desaparece pero el resultado se queda.
- [ ] Con `&hl=en`, «People also search for» también desaparece.
- [ ] Al desactivarla, reaparece sin recargar.

## 8a. Modo investigación (desactivado)
- [ ] Actívalo en el panel. Busca «se escribe aparte o a parte»: solo quedan resultados de la lista (RAE, Fundéu, WordReference…); los demás se ocultan.
- [ ] Busca «affect vs effect» y «mas ou más»: quedan diccionarios en inglés (Merriam-Webster, Cambridge…) y en portugués (Priberam, Ciberdúvidas…).
- [ ] El aviso dice «Modo investigación · Se ocultaron N elementos». Si no queda ningún resultado de tus fuentes, dice «Ningún resultado de esta página es de tus fuentes».
- [ ] «Mostrar» enseña los resultados ocultos con borde punteado.
- [ ] Con el modo activo desaparecen también todos los recuadros (resumen de IA, anuncios, «Más preguntas», videos, imágenes, mapas, foros, «También se buscó»), aunque esas opciones estén desmarcadas. Al apagarlo, vuelven según tus opciones.
- [ ] Resultados de foros o redes que no muestran su dirección (por ejemplo, Reddit con «2 comentarios · hace 13 años») se ocultan.
- [ ] En las pestañas Imágenes, Noticias y Shopping no se aplica.
- [ ] Si quedan 6 resultados o menos, al final de la página aparece un recuadro: «Solo N resultados de tus fuentes en esta página», la explicación de que hay más en las páginas siguientes y el botón «Ver página 2 →» (lleva a la página 2, donde el modo sigue activo).
- [ ] En el mismo recuadro, «Buscar solo en mis fuentes principales» repite la búsqueda con `(site:wikipedia.org OR site:britannica.com …)` agregado. Las fuentes cambian según el idioma de lo que escribiste (prueba «fotosíntesis», «photosynthesis» y «fotossíntese»). Si desactivaste `wikipedia.org`, no aparece en la lista.
- [ ] En esa búsqueda con «site:», arriba aparece «Estás buscando solo en tus fuentes principales» y «Volver a la búsqueda normal» quita el «site:».
- [ ] «Buscar papers en Google Académico ↗» abre Google Académico en una pestaña nueva con la misma búsqueda.
- [ ] La × cierra el recuadro en esa página; «Mostrar» en el aviso también lo quita. Con el modo apagado no aparece nunca.
- [ ] En opciones, la lupa encuentra «rae.es», «wikipedia» y el nombre de un grupo («lengua»). Si algo no está, aparece «Sugerir…» y abre el formulario de GitHub con el sitio ya escrito.
- [ ] Debajo de la nota amarilla aparece «¿Un resultado en otro idioma?» con los pasos para traducir con Chrome.
- [ ] Desmarcar `wikipedia.org` oculta también `es.wikipedia.org` (queda gris en la lista). «Activar todas las oficiales» lo revierte.
- [ ] Agregar una fuente propia (por ejemplo, `walmart.com.mx`) hace que sus resultados se vean. Agregar una que ya es oficial avisa que ya está.
- [ ] Exportar e importar conserva tus fuentes propias y las desactivadas. «Restablecer valores predeterminados» las borra.

## 8b. Modo enfoque (desactivado)
- [ ] Actívalo en el panel. Sin recargar, los resultados web aparecen como una lista limpia: ícono (o un círculo con la inicial), nombre del sitio, dirección, título en azul y el texto del resultado. La letra se ve «Grande».
- [ ] No aparecen los botones de subtemas, el «⋮», «Traducido por Google» ni las miniaturas. Tampoco ningún recuadro de Google (resumen de IA, anuncios, videos, preguntas, mapas, «También se buscó»), aunque no estén marcados en «Qué ocultar». Tampoco la columna derecha, el pie de página ni los botones de apps y de Labs.
- [ ] Un resultado traducido por Google («Traducido por Google · Ver original») conserva su descripción en la lista.
- [ ] Al apagar el modo enfoque vuelven los recuadros que no tenías marcados en «Qué ocultar».
- [ ] Se puede hacer clic en cualquier parte de un resultado, no solo en el título; con Tab se recorren los títulos en orden. Los resultados visitados se ven en morado.
- [ ] Los resultados son los mismos y en el mismo orden que sin el modo (compáralo apagándolo). La paginación «Siguiente» sigue abajo.
- [ ] «Mostrar» en el aviso de abajo vuelve a la página de Google tal cual; «Ocultar» vuelve a la lista.
- [ ] Con el modo investigación: la lista solo trae tus fuentes y el recuadro de pocos resultados sigue apareciendo debajo, con el número correcto.
- [ ] En opciones, «Normal», «Grande» y «Muy grande» cambian el tamaño. «Letra para dislexia» cambia la lista (y el aviso y el recuadro) a OpenDyslexic; al desmarcarla vuelve la letra normal sin salir del modo enfoque.
- [ ] En la pestaña Imágenes, Shopping o Noticias no cambia nada.
- [ ] En DevTools → Red no aparece ninguna descarga de internet: la letra sale de `chrome-extension://…/fonts/`.

## 8. Mis sitios bloqueados
- [ ] Agrega `pinterest.com`: desaparecen los resultados de `www.pinterest.com`, `es.pinterest.com` y `ar.pinterest.com`.
- [ ] `pinterest.com.mx` **no** se bloquea si no está en la lista.
- [ ] Escribe `https://www.Quora.com/algo?x=1 `: se guarda como `quora.com`.
- [ ] Escribe `*.reddit.com`: se guarda como `reddit.com`.
- [ ] Escribe `hola`, `localhost` o `1.2.3.4`: se muestra un error claro y no se guarda nada.
- [ ] Escribe `google.com`: se rechaza.
- [ ] Repite un dominio: aparece «ya está en tu lista».
- [ ] Quita un dominio: sus resultados reaparecen sin recargar.
- [ ] Con varios resultados bloqueados seguidos, los resultados de otros sitios entre ellos siguen visibles.
- [ ] Todo funciona con el teclado: Tab hasta el campo, Enter para agregar, Tab hasta «Quitar» y Enter.

## 9. Modo «Solo Web» (avanzado)
- [ ] Al activarlo, una búsqueda nueva desde la barra de direcciones abre con `udm=14` (pestaña «Web») y no se recarga en bucle.
- [ ] Las pestañas Imágenes (`udm=2`), Noticias, Videos y Shopping funcionan igual.
- [ ] Google Maps y la portada de Google no cambian.
- [ ] Al pulsar «Todo», vuelve a «Web», como explica la advertencia.
- [ ] Al desactivarlo, las búsquedas nuevas vuelven a la vista normal.
- [ ] Con la extensión en pausa, no se agrega `udm=14`.

## 10. «Solo contenido anterior a la IA» (avanzado)
- [ ] Al activarlo, la búsqueda abre con un rango de fechas (en Herramientas se ve «Antes del 31/12/2022» o similar).
- [ ] Cambia la fecha a 1/6/2021: las búsquedas nuevas usan el 31/5/2021.
- [ ] En la página de Google, elige otras fechas con el botón «Herramientas» (por ejemplo, «Último año»): se usan las de Google, el filtro no las cambia y no hay bucle.
- [ ] Una fecha futura o anterior a 1998 no se acepta.
- [ ] Con «Solo Web» y el filtro activos a la vez, la URL lleva `udm=14` y `tbs=…` en una sola redirección.
- [ ] Imágenes y Noticias no reciben el filtro.

## Interruptor general y aviso en la página
- [ ] Al pausar en el popup, todo reaparece al instante en todas las pestañas abiertas de Google.
- [ ] Al reanudar, todo se vuelve a ocultar sin recargar.
- [ ] El aviso «Se ocultaron N elementos · Mostrar» aparece abajo a la izquierda solo si se ocultó algo.
- [ ] «Mostrar» enseña lo oculto con un borde punteado; «Ocultar» lo vuelve a ocultar.
- [ ] La «×» cierra el aviso en esa página.
- [ ] Con «Mostrar aviso en la página» apagado, el aviso no aparece.
- [ ] El aviso es legible con Google en tema oscuro y en tema claro.
- [ ] Con un lector de pantalla (por ejemplo, NVDA o VoiceOver), el aviso se anuncia y sus botones tienen nombre.

## Varios dominios de país
Repite 1, 2 y 3 en: google.com.mx · google.es · google.com.ar · google.com.co · google.cl · google.com.pe · google.com.br · google.co.uk · google.com.

## Scroll infinito y contenido dinámico
- [ ] Baja hasta el final de los resultados: los bloques que se cargan después también se ocultan, incluidos los de sitios bloqueados.
- [ ] Con todas las opciones activas, desplazarse se siente igual de fluido que sin la extensión.

## Popup y opciones
- [ ] El popup y la página de opciones siguen el tema claro u oscuro del sistema.
- [ ] Todo se puede usar solo con el teclado (Tab, Espacio, Enter) y el foco siempre es visible.
- [ ] Con Chrome en inglés o portugués, los textos aparecen en ese idioma.
- [ ] Exportar genera un `.json`. Importarlo en otro perfil restaura las opciones y los sitios.
- [ ] Importar un archivo cualquiera muestra un error y no cambia nada.
- [ ] «Restablecer valores predeterminados» pide confirmación, vuelve a los valores iniciales y no borra el contador.
- [ ] «Reiniciar contador» pide confirmación y pone el contador en 0.

## Donaciones
- [ ] Al instalar o actualizar no se abre ninguna pestaña.
- [ ] El link «¿Te sirve? Puedes invitarme un café ☕» abre Stripe en una pestaña nueva solo al hacer clic.
- [ ] Con el contador por debajo de 200, no aparece el mensaje de donación.
- [ ] Al llegar a 200, aparece en el popup con tres opciones. «No volver a mostrar» lo apaga para siempre, también tras reiniciar Chrome.
- [ ] «Ahora no» lo esconde; vuelve a los 90 días, y solo si desde entonces se ocultaron 200 elementos más. Para probarlo: en la consola del popup, `chrome.storage.sync.set({ donationNextAt: 1, donationBaseline: 1 })` y vuelve a abrirlo.
- [ ] «Apoyar» abre el link y no vuelve a salir en un año.
- [ ] Con un aviso de donación o de reseña abierto, «Qué ocultar» se ve sin descripciones y el panel no necesita deslizarse.
- [ ] Reseña: no aparece antes de 30 días desde la instalación ni con menos de 50 elementos ocultados.
- [ ] Después aparece en el popup. «Dejar una reseña» abre la página de reseñas de la tienda; esa opción y «Ya dejé una» lo apagan para siempre. «Ahora no» lo deja para los 6 meses y luego para el año; después no vuelve a salir.
- [ ] Nunca aparece en la misma apertura del popup que el mensaje de donación.

## Privacidad
- [ ] En DevTools → Network, filtrando por la extensión, no hay peticiones de red.
- [ ] En `chrome://extensions` → Detalles, los permisos son solo «Leer y cambiar tus datos en www.google.com y otros sitios de Google» y nada más.
