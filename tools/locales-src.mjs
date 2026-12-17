// Fuente única de los textos de la interfaz. Genera _locales/*/messages.json:
//   node tools/locales-src.mjs
// Puedes editar directamente los messages.json si prefieres; este script solo
// evita errores de formato y mantiene las mismas claves en todos los idiomas.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// [clave, descripción, es, en, pt]
const M = [
  ['extName', 'Nombre en la Chrome Web Store y en chrome://extensions (máx. 75)', 'Buscar sin IA: oculta resúmenes de IA y anuncios para Google™', 'Search Without AI: hide AI Overviews and ads for Google™', 'Busca sem IA: oculte resumos de IA e anúncios para Google™'],
  ['extShortName', 'Nombre corto', 'Buscar sin IA', 'Search Without AI', 'Busca sem IA'],
  ['extDescription', 'Descripción corta (máx. 132)', 'Oculta resúmenes de IA, anuncios y bloques de relleno en Google. Ve solo resultados con links. Gratis y sin rastreo.', 'Hide AI Overviews, ads and filler blocks on Google. See just the results with links. Free, no tracking.', 'Oculte resumos de IA, anúncios e blocos extras no Google. Veja só os resultados com links. Grátis e sem rastreio.'],
  ['langCode', 'Código de idioma para <html lang>', 'es', 'en', 'pt'],
  ['actionTitle', 'Tooltip del ícono', 'Buscar sin IA', 'Search Without AI', 'Busca sem IA'],

  ['masterName', 'Interruptor general', 'Extensión activa', 'Extension on', 'Extensão ativada'],
  ['masterOnDesc', 'Estado activo', 'Limpiando tus búsquedas.', 'Cleaning up your searches.', 'Limpando suas buscas.'],
  ['masterOffDesc', 'Estado en pausa', 'En pausa: Google se ve como siempre.', 'Paused: Google looks as usual.', 'Pausada: o Google aparece como sempre.'],
  ['masterOptionsDesc', 'Descripción en opciones', 'Apágala para pausar todo sin perder tu configuración.', 'Turn it off to pause everything without losing your settings.', 'Desative para pausar tudo sem perder sua configuração.'],

  ['groupGeneral', '', 'General', 'General', 'Geral'],
  ['groupAi', '', 'Inteligencia artificial', 'Artificial intelligence', 'Inteligência artificial'],
  ['groupAdsShopping', '', 'Publicidad y compras', 'Ads and shopping', 'Publicidade e compras'],
  ['groupBlocks', '', 'Otras secciones de Google', 'Other Google sections', 'Outras seções do Google'],
  ['groupBlocksDesc', '', 'Recuadros que Google agrega entre los resultados: preguntas, videos, imágenes, mapas, foros y búsquedas relacionadas.', 'Boxes Google adds between results: questions, videos, images, maps, forums and related searches.', 'Quadros que o Google adiciona entre os resultados: perguntas, vídeos, imagens, mapas, fóruns e pesquisas relacionadas.'],
  ['groupSites', '', 'Mis sitios bloqueados', 'My blocked sites', 'Meus sites bloqueados'],
  ['groupAdvanced', '', 'Avanzado', 'Advanced', 'Avançado'],
  ['groupStats', '', 'Contador', 'Counter', 'Contador'],
  ['groupData', '', 'Respaldo y restablecer', 'Backup and reset', 'Backup e restauração'],

  ['optAiOverviewName', '', 'Ocultar resúmenes de IA', 'Hide AI Overviews', 'Ocultar resumos de IA'],
  ['optAiOverviewDesc', '', 'Quita el bloque «Resumen de IA» que aparece arriba de los resultados.', 'Removes the “AI Overview” box shown above the results.', 'Remove o bloco “Visão geral criada por IA” que aparece acima dos resultados.'],
  ['optAiModeName', '', 'Ocultar el Modo IA', 'Hide AI Mode', 'Ocultar o Modo IA'],
  ['optAiModeDesc', '', 'Quita la pestaña y el botón de «Modo IA».', 'Removes the “AI Mode” tab and button.', 'Remove a guia e o botão “Modo IA”.'],
  ['optAdsName', '', 'Ocultar anuncios', 'Hide ads', 'Ocultar anúncios'],
  ['optAdsDesc', '', 'Quita los resultados patrocinados y los anuncios.', 'Removes sponsored results and ads.', 'Remove resultados patrocinados e anúncios.'],
  ['optShoppingName', '', 'Ocultar bloques de compras', 'Hide shopping blocks', 'Ocultar blocos de compras'],
  ['optShoppingDesc', '', 'Quita los carruseles de productos, precios y tiendas. Si también ocultas mapas y lugares, se quitan los filtros como «En stock» o «Abierto ahora».', 'Removes product, price and store carousels. If you also hide maps and places, filters like “In stock” or “Open now” go too.', 'Remove os carrosséis de produtos, preços e lojas. Se você também ocultar mapas e lugares, somem filtros como “Em estoque” ou “Aberto agora”.'],
  ['optPaaName', '', 'Ocultar «Otras preguntas de los usuarios»', 'Hide “People also ask”', 'Ocultar “As pessoas também perguntam”'],
  ['optPaaDesc', '', 'Quita la lista de preguntas que se despliegan.', 'Removes the list of expandable questions.', 'Remove a lista de perguntas que se expandem.'],
  ['optVideosName', '', 'Ocultar carruseles de videos', 'Hide video carousels', 'Ocultar carrosséis de vídeos'],
  ['optVideosDesc', '', 'Quita los carruseles de videos y de videos cortos.', 'Removes video and short-video carousels.', 'Remove os carrosséis de vídeos e de vídeos curtos.'],
  ['optImagesName', '', 'Ocultar bloques de imágenes', 'Hide image blocks', 'Ocultar blocos de imagens'],
  ['optImagesDesc', '', 'Quita los recuadros de imágenes entre los resultados. La pestaña «Imágenes» sigue funcionando.', 'Removes image boxes between results. The “Images” tab still works.', 'Remove os quadros de imagens entre os resultados. A guia “Imagens” continua funcionando.'],
  ['optPlacesName', '', 'Ocultar mapas y lugares', 'Hide maps and places', 'Ocultar mapas e lugares'],
  ['optPlacesDesc', '', 'Quita el bloque «Sitios» con el mapa y los negocios cercanos. Google Maps sigue funcionando.', 'Removes the “Places” block with the map and nearby businesses. Google Maps still works.', 'Remove o bloco “Lugares” com o mapa e os estabelecimentos próximos. O Google Maps continua funcionando.'],
  ['optForumsName', '', 'Ocultar «Debates y foros»', 'Hide “Discussions and forums”', 'Ocultar “Discussões e fóruns”'],
  ['optForumsDesc', '', 'Quita el bloque de conversaciones de Reddit, Quora y otros foros. Los resultados normales de esos sitios se quedan.', 'Removes the block of threads from Reddit, Quora and other forums. Regular results from those sites stay.', 'Remove o bloco de conversas do Reddit, Quora e outros fóruns. Os resultados normais desses sites continuam.'],
  ['optRelatedName', '', 'Ocultar «También se buscó»', 'Hide “People also search for”', 'Ocultar “Pesquisas relacionadas”'],
  ['optRelatedDesc', '', 'Quita las sugerencias de búsquedas relacionadas, al final de la página y dentro de los resultados.', 'Removes related-search suggestions, at the bottom of the page and inside results.', 'Remove as sugestões de pesquisas relacionadas, no fim da página e dentro dos resultados.'],
  ['optNoticeName', '', 'Mostrar aviso en la página', 'Show on-page notice', 'Mostrar aviso na página'],
  ['optNoticeDesc', '', 'Un aviso pequeño te dice cuántos elementos se ocultaron y te deja verlos.', 'A small notice tells you how many items were hidden and lets you see them.', 'Um aviso pequeno mostra quantos itens foram ocultados e permite vê-los.'],

  ['sitesIntro', '', 'Los resultados de estos sitios, y de sus subdominios, no aparecerán.', 'Results from these sites, and their subdomains, won’t appear.', 'Os resultados destes sites, e dos seus subdomínios, não vão aparecer.'],
  ['sitesInputLabel', '', 'Sitio para bloquear', 'Site to block', 'Site para bloquear'],
  ['sitesPlaceholder', '', 'por ejemplo, pinterest.com', 'for example, pinterest.com', 'por exemplo, pinterest.com'],
  ['sitesAdd', '', 'Agregar', 'Add', 'Adicionar'],
  ['sitesRemove', '', 'Quitar', 'Remove', 'Remover'],
  ['sitesRemoveAria', 'Etiqueta accesible del botón quitar', 'Quitar $SITE$', 'Remove $SITE$', 'Remover $SITE$', { site: '$1' }],
  ['sitesEmpty', '', 'No hay sitios bloqueados todavía.', 'No blocked sites yet.', 'Ainda não há sites bloqueados.'],
  ['sitesInvalid', '', 'Eso no parece un dominio. Prueba con algo como pinterest.com.', 'That doesn’t look like a domain. Try something like pinterest.com.', 'Isso não parece um domínio. Tente algo como pinterest.com.'],
  ['sitesGoogle', '', 'No se pueden bloquear los dominios de Google.', 'Google domains can’t be blocked.', 'Não é possível bloquear domínios do Google.'],
  ['sitesDuplicate', '', '$SITE$ ya está en tu lista.', '$SITE$ is already on your list.', '$SITE$ já está na sua lista.', { site: '$1' }],
  ['sitesAdded', '', 'Se agregó $SITE$.', 'Added $SITE$.', '$SITE$ foi adicionado.', { site: '$1' }],
  ['sitesRemoved', '', 'Se quitó $SITE$.', 'Removed $SITE$.', '$SITE$ foi removido.', { site: '$1' }],
  ['sitesLimit', '', 'La lista ya tiene el máximo de $MAX$ sitios.', 'The list already has the maximum of $MAX$ sites.', 'A lista já tem o máximo de $MAX$ sites.', { max: '$1' }],
  ['sitesCount', '', 'Sitios bloqueados: $COUNT$', 'Blocked sites: $COUNT$', 'Sites bloqueados: $COUNT$', { count: '$1' }],

  ['groupResearch', '', 'Modo investigación', 'Research mode', 'Modo pesquisa'],
  ['researchIntro', '', 'Muestra solo resultados de fuentes confiables de todas las áreas del conocimiento: enciclopedias, revistas científicas, medicina y salud, ciencias naturales y sociales, historia, filosofía, literatura, arte, universidades, bibliotecas, diccionarios y prensa de calidad. Los demás resultados normales se ocultan.', 'Shows only results from trusted sources in every field: encyclopedias, scientific journals, medicine and health, natural and social sciences, history, philosophy, literature, art, universities, libraries, dictionaries and quality press. Other regular results are hidden.', 'Mostra só resultados de fontes confiáveis de todas as áreas do conhecimento: enciclopédias, revistas científicas, medicina e saúde, ciências naturais e sociais, história, filosofia, literatura, arte, universidades, bibliotecas, dicionários e imprensa de qualidade. Os outros resultados normais são ocultados.'],
  ['optResearchName', '', 'Activar el modo investigación', 'Turn on research mode', 'Ativar o modo pesquisa'],
  ['optResearchDesc', '', 'Solo verás resultados de las fuentes de abajo, incluidas las que agregues tú. Además se ocultan todos los recuadros de Google (resúmenes de IA, anuncios, compras, preguntas, videos, imágenes, mapas, foros y búsquedas relacionadas), aunque arriba estén desmarcados.', 'You’ll only see results from the sources below, including the ones you add. All Google boxes are hidden too (AI Overviews, ads, shopping, questions, videos, images, maps, forums and related searches), even if they’re unticked above.', 'Você só verá resultados das fontes abaixo, inclusive as que você adicionar. Além disso, todos os quadros do Google são ocultados (resumos de IA, anúncios, compras, perguntas, vídeos, imagens, mapas, fóruns e pesquisas relacionadas), mesmo que estejam desmarcados acima.'],
  ['researchWarning', '', 'Ojo: este modo no cambia lo que Google encuentra, solo esconde lo que no viene de estas fuentes, así que a veces quedarán pocos resultados. Cuando pase, un recuadro al final de la página te dará opciones para encontrar más, y «Mostrar» (abajo a la izquierda) enseña todo.', 'Note: this mode doesn’t change what Google finds, it only hides what doesn’t come from these sources, so sometimes only a few results will be left. When that happens, a card at the end of the page gives you ways to find more, and “Show” (bottom left) reveals everything.', 'Atenção: este modo não muda o que o Google encontra, só esconde o que não vem destas fontes, então às vezes vão sobrar poucos resultados. Quando acontecer, um quadro no fim da página dará opções para encontrar mais, e “Mostrar” (embaixo à esquerda) exibe tudo.'],
  ['groupFocus', '', 'Modo enfoque', 'Focus mode', 'Modo foco'],
  ['focusIntro', '', 'Para elegir un resultado sin distracciones: los resultados web se muestran como una lista limpia y ordenada, con letra más grande. Puedes hacer clic en cualquier parte de un resultado, no solo en el título. Solo cambia cómo se ve la página de resultados de Google.', 'To pick a result without distractions: web results are shown as a clean, tidy list, with bigger text. You can click anywhere on a result, not just its title. It only changes how Google’s results page looks.', 'Para escolher um resultado sem distrações: os resultados da web aparecem como uma lista limpa e organizada, com letra maior. Dá para clicar em qualquer parte de um resultado, não só no título. Só muda a aparência da página de resultados do Google.'],
  ['optFocusName', '', 'Activar el modo enfoque', 'Turn on focus mode', 'Ativar o modo foco'],
  ['optFocusDesc', '', 'Cada resultado muestra solo el ícono y nombre del sitio, la dirección, el título y su texto. Se quitan todos los recuadros de Google (resumen de IA, anuncios, videos, preguntas, «También se buscó»…), aunque no estén marcados en «Qué ocultar». También se quitan los botones de cada resultado, la columna derecha, el pie de página y las animaciones. «Mostrar», en el aviso de abajo, vuelve a la vista de Google.', 'Each result shows only the site’s icon and name, its address, the title and its text. All of Google’s boxes (AI Overview, ads, videos, questions, “People also search for”…) are removed, even if they aren’t ticked under “What to hide”. So are per-result buttons, the right-hand column, the footer and animations. “Show”, in the notice at the bottom, brings back Google’s view.', 'Cada resultado mostra só o ícone e o nome do site, o endereço, o título e o texto. Somem todos os quadros do Google (visão geral de IA, anúncios, vídeos, perguntas, «Pesquisas relacionadas»…), mesmo que não estejam marcados em «O que ocultar». Também somem os botões de cada resultado, a coluna da direita, o rodapé e as animações. “Mostrar”, no aviso de baixo, volta à visualização do Google.'],
  ['focusSizeLabel', '', 'Tamaño de letra', 'Text size', 'Tamanho da letra'],
  ['focusSizeNormal', '', 'Normal', 'Normal', 'Normal'],
  ['focusSizeLarge', '', 'Grande', 'Large', 'Grande'],
  ['focusSizeXlarge', '', 'Muy grande', 'Extra large', 'Muito grande'],
  ['optDyslexicName', '', 'Letra para dislexia (OpenDyslexic)', 'Dyslexia-friendly font (OpenDyslexic)', 'Letra para dislexia (OpenDyslexic)'],
  ['optDyslexicDesc', '', 'Letras con la base más gruesa y formas distintas entre sí, para que no se confundan ni se den vuelta. Viene dentro de la extensión: no se descarga nada.', 'Letters with heavier bottoms and more distinct shapes, so they’re harder to mix up or flip. It ships inside the extension: nothing is downloaded.', 'Letras com a base mais grossa e formas diferentes entre si, para que não se confundam nem se invertam. Vem dentro da extensão: nada é baixado.'],
  ['focusFontCredit', '', 'OpenDyslexic, de Abbie Gonzalez, con licencia SIL Open Font License 1.1.', 'OpenDyslexic by Abbie Gonzalez, licensed under the SIL Open Font License 1.1.', 'OpenDyslexic, de Abbie Gonzalez, com licença SIL Open Font License 1.1.'],
  ['focusNeedsOn', '', 'Activa el modo enfoque para usar estas opciones.', 'Turn on focus mode to use these options.', 'Ative o modo foco para usar estas opções.'],
  ['focusListRegion', 'Etiqueta accesible de la lista limpia', 'Resultados en vista limpia (Buscar sin IA)', 'Results in clean view (Search Without AI)', 'Resultados em visualização limpa (Busca sem IA)'],
  ['popupFocusName', '', 'Modo enfoque', 'Focus mode', 'Modo foco'],
  ['popupFocusDesc', '', 'Resultados en una lista limpia y fácil de leer.', 'Results in a clean, easy-to-read list.', 'Resultados numa lista limpa e fácil de ler.'],
  ['popupResearchName', '', 'Modo investigación', 'Research mode', 'Modo pesquisa'],
  ['popupResearchDesc', '', 'Solo fuentes confiables: ciencia, enciclopedias…', 'Trusted sources only: science, encyclopedias…', 'Só fontes confiáveis: ciência, enciclopédias…'],
  ['researchTranslateTitle', '', '¿Un resultado en otro idioma?', 'A result in another language?', 'Um resultado em outro idioma?'],
  ['researchTranslateTip', '', 'Ábrelo y deja que Chrome lo traduzca: haz clic derecho en cualquier parte de la página y elige «Traducir al español», o pulsa el ícono de traducir que aparece a la derecha de la barra de direcciones. Para volver al original, usa el mismo ícono.', 'Open it and let Chrome translate it: right-click anywhere on the page and choose “Translate to English”, or click the translate icon on the right of the address bar. To go back to the original, use the same icon.', 'Abra e deixe o Chrome traduzir: clique com o botão direito em qualquer lugar da página e escolha “Traduzir para português”, ou clique no ícone de tradução à direita da barra de endereços. Para voltar ao original, use o mesmo ícone.'],
  ['researchOfficialTitle', '', 'Fuentes oficiales', 'Official sources', 'Fontes oficiais'],
  ['researchOfficialDesc', '', 'Lista revisada por Clariónida. Se actualiza con cada versión de la extensión. Desmarca las que no quieras usar: solo cambia para ti.', 'List reviewed by Clariónida. It’s updated with each version of the extension. Untick the ones you don’t want: it only changes for you.', 'Lista revisada por Clariónida. É atualizada a cada versão da extensão. Desmarque as que não quiser usar: só muda para você.'],
  ['researchCount', '', '$ACTIVE$ de $TOTAL$ fuentes oficiales activas', '$ACTIVE$ of $TOTAL$ official sources on', '$ACTIVE$ de $TOTAL$ fontes oficiais ativas', { active: '$1', total: '$2' }],
  ['researchSearchLabel', '', 'Buscar una fuente', 'Search for a source', 'Buscar uma fonte'],
  ['researchSearchPlaceholder', '', 'por ejemplo, wikipedia o nature.com', 'for example, wikipedia or nature.com', 'por exemplo, wikipedia ou scielo'],
  ['researchMatches', '', 'Coincidencias: $COUNT$', 'Matches: $COUNT$', 'Resultados: $COUNT$', { count: '$1' }],
  ['researchNoMatch', '', '«$QUERY$» no está en la lista oficial.', '“$QUERY$” isn’t on the official list.', '“$QUERY$” não está na lista oficial.', { query: '$1' }],
  ['researchEnableAll', '', 'Activar todas las oficiales', 'Turn on all official sources', 'Ativar todas as oficiais'],
  ['researchCustomTitle', '', 'Tus fuentes', 'Your sources', 'Suas fontes'],
  ['researchCustomDesc', '', 'Agrega sitios que tú consideras confiables. Solo cuentan para ti.', 'Add sites you consider trustworthy. They only count for you.', 'Adicione sites que você considera confiáveis. Só valem para você.'],
  ['researchCustomLabel', '', 'Fuente para agregar', 'Source to add', 'Fonte para adicionar'],
  ['researchCustomPlaceholder', '', 'por ejemplo, misitio.com', 'for example, mysite.com', 'por exemplo, meusite.com'],
  ['researchCustomEmpty', '', 'No hay fuentes propias todavía.', 'No sources of your own yet.', 'Ainda não há fontes próprias.'],
  ['researchAlreadyOfficial', '', '$SITE$ ya está en la lista oficial.', '$SITE$ is already on the official list.', '$SITE$ já está na lista oficial.', { site: '$1' }],
  ['researchSuggest', '', 'Sugerir una fuente para la lista oficial', 'Suggest a source for the official list', 'Sugerir uma fonte para a lista oficial'],
  ['researchSuggestThis', '', 'Sugerir «$QUERY$»', 'Suggest “$QUERY$”', 'Sugerir “$QUERY$”', { query: '$1' }],
  ['researchSuggestHint', '', 'Se abre un formulario en GitHub, en una pestaña nueva (necesitas una cuenta gratuita). Clariónida revisa cada sugerencia.', 'A GitHub form opens in a new tab (you need a free account). Clariónida reviews every suggestion.', 'Abre um formulário no GitHub, em uma nova aba (você precisa de uma conta gratuita). Clariónida revisa cada sugestão.'],
  ['researchSupportText', 'Línea discreta de apoyo al final del modo investigación', 'Mantener esta lista lleva trabajo. Si te sirve,', 'Keeping this list up to date takes work. If it helps you,', 'Manter esta lista dá trabalho. Se ela te ajuda,'],
  ['researchSupportLink', '', 'puedes invitarme un café ☕', 'you can buy me a coffee ☕', 'você pode me pagar um café ☕'],
  ['researchCardRegion', 'Etiqueta accesible del recuadro', 'Buscar sin IA: modo investigación', 'Search Without AI: research mode', 'Busca sem IA: modo pesquisa'],
  ['researchCardNone', '', 'Ningún resultado de tus fuentes en esta página', 'No results from your sources on this page', 'Nenhum resultado das suas fontes nesta página'],
  ['researchCardOne', '', 'Solo 1 resultado de tus fuentes en esta página', 'Only 1 result from your sources on this page', 'Só 1 resultado das suas fontes nesta página'],
  ['researchCardFew', '', 'Solo $COUNT$ resultados de tus fuentes en esta página', 'Only $COUNT$ results from your sources on this page', 'Só $COUNT$ resultados das suas fontes nesta página', { count: '$1' }],
  ['researchCardMore', '', 'Google reparte sus resultados en páginas de unos 10, y casi siempre hay más de tus fuentes en las páginas siguientes. Sigue avanzando para verlos: en cada página, el modo investigación también te mostrará solo tus fuentes.', 'Google spreads its results across pages of about 10, and there are almost always more from your sources on the next pages. Keep going to see them: on every page, research mode will also show only your sources.', 'O Google distribui os resultados em páginas de uns 10, e quase sempre há mais das suas fontes nas próximas páginas. Continue avançando para vê-los: em cada página, o modo pesquisa também vai mostrar só as suas fontes.'],
  ['researchCardNext', '', 'Ver página $PAGE$ →', 'See page $PAGE$ →', 'Ver página $PAGE$ →', { page: '$1' }],
  ['researchCardMainTitle', '', '¿Prefieres páginas llenas de fuentes confiables?', 'Prefer pages full of trusted sources?', 'Prefere páginas cheias de fontes confiáveis?'],
  ['researchCardMainBody', '', 'Esta es otra forma de buscar: repite tu búsqueda pidiéndole a Google que busque solo dentro de $COUNT$ fuentes generales ($LIST$). Así cada página trae resultados solo de ellas. Es útil para temas amplios, aunque deja fuera las demás fuentes de tu lista. En la caja de búsqueda verás tu texto con «site:» agregado; para volver, usa el botón «Volver a la búsqueda normal».', 'This is a different way to search: it repeats your search asking Google to look only within $COUNT$ general sources ($LIST$). Every page then brings results only from them. It’s handy for broad topics, though it leaves out the other sources on your list. You’ll see your text with “site:” added in the search box; to go back, use the “Back to the normal search” button.', 'Esta é outra forma de pesquisar: repete a sua busca pedindo ao Google que procure só dentro de $COUNT$ fontes gerais ($LIST$). Assim, cada página traz resultados só delas. É útil para temas amplos, embora deixe de fora as outras fontes da sua lista. Na caixa de pesquisa você verá o seu texto com “site:” adicionado; para voltar, use o botão “Voltar à pesquisa normal”.', { count: '$1', list: '$2' }],
  ['researchCardMainButton', '', 'Buscar solo en mis fuentes principales', 'Search only my main sources', 'Buscar só nas minhas fontes principais'],
  ['researchCardScholar', '', 'Buscar papers en Google Académico', 'Search papers on Google Scholar', 'Buscar artigos no Google Acadêmico'],
  ['researchCardScholarHint', '', 'Google Académico es otro buscador de Google, solo de artículos científicos, tesis y libros académicos. Se abre en una pestaña nueva.', 'Google Scholar is a separate Google search engine just for scientific articles, theses and academic books. It opens in a new tab.', 'O Google Acadêmico é outro buscador do Google, só de artigos científicos, teses e livros acadêmicos. Abre em uma nova aba.'],
  ['researchCardSiteActive', '', 'Estás buscando solo en tus fuentes principales', 'You’re searching only your main sources', 'Você está buscando só nas suas fontes principais'],
  ['researchCardSiteBody', '', 'Esta búsqueda pide a Google resultados solo de tus fuentes principales. Para buscar en todas tus fuentes, vuelve a la búsqueda normal.', 'This search asks Google for results only from your main sources. To search all your sources, go back to the normal search.', 'Esta busca pede ao Google resultados só das suas fontes principais. Para buscar em todas as suas fontes, volte à pesquisa normal.'],
  ['researchCardBack', '', 'Volver a la búsqueda normal', 'Back to the normal search', 'Voltar à pesquisa normal'],
  ['typeResearch', '', 'Fuera de tus fuentes', 'Outside your sources', 'Fora das suas fontes'],
  ['noticeResearch', '', 'Modo investigación', 'Research mode', 'Modo pesquisa'],
  ['noticeResearchEmpty', '', 'Ningún resultado de esta página es de tus fuentes', 'No result on this page is from your sources', 'Nenhum resultado desta página é das suas fontes'],
  ['advancedIntro', '', 'Estas opciones cambian la dirección de tus búsquedas. Están apagadas de inicio; actívalas solo si sabes lo que hacen.', 'These options change the address of your searches. They start off; turn them on only if you know what they do.', 'Estas opções mudam o endereço das suas buscas. Começam desativadas; ative só se souber o que fazem.'],
  ['optWebOnlyName', '', 'Modo «Solo Web»', '“Web only” mode', 'Modo “Somente Web”'],
  ['optWebOnlyDesc', '', 'Abre tus búsquedas directamente en la vista «Web» de Google: solo resultados con links.', 'Opens your searches straight in Google’s “Web” view: just results with links.', 'Abre suas buscas direto na visualização “Web” do Google: só resultados com links.'],
  ['webOnlyWarning', '', 'Este modo también quita otros paneles, como la ficha de información, mapas, noticias destacadas o el clima. Imágenes, Noticias, Videos, Maps y Shopping siguen igual. Mientras esté activo, la pestaña «Todo» te regresa a «Web».', 'This mode also removes other panels, like info cards, maps, top stories or weather. Images, News, Videos, Maps and Shopping stay the same. While it’s on, the “All” tab takes you back to “Web”.', 'Este modo também remove outros painéis, como o painel de informações, mapas, principais notícias ou o clima. Imagens, Notícias, Vídeos, Maps e Shopping continuam iguais. Enquanto estiver ativo, a guia “Todas” volta para “Web”.'],
  ['optBeforeDateName', '', 'Solo contenido anterior a la IA', 'Only pre-AI content', 'Só conteúdo anterior à IA'],
  ['optBeforeDateDesc', '', 'Agrega un filtro de fecha para ver páginas publicadas antes del día que elijas.', 'Adds a date filter to show pages published before the day you choose.', 'Adiciona um filtro de data para ver páginas publicadas antes do dia que você escolher.'],
  ['beforeDateLabel', '', 'Mostrar resultados anteriores al', 'Show results from before', 'Mostrar resultados anteriores a'],
  ['beforeDateWarning', '', 'Google estima la fecha de cada página a su manera: algunas páginas sin fecha clara pueden desaparecer y otras más nuevas pueden colarse. Si eliges otras fechas con el botón «Herramientas» de Google (debajo de la barra de búsqueda), se usan las de Google y este filtro no las cambia.', 'Google estimates each page’s date its own way: some pages without a clear date may disappear and some newer ones may slip in. If you pick other dates with Google’s “Tools” button (below the search bar), Google’s dates are used and this filter doesn’t change them.', 'O Google estima a data de cada página do jeito dele: algumas páginas sem data clara podem sumir e outras mais novas podem aparecer. Se você escolher outras datas com o botão “Ferramentas” do Google (abaixo da barra de pesquisa), valem as do Google e este filtro não as muda.'],
  ['beforeDateHint', '', '¿Qué fecha poner? ChatGPT salió el 30 de noviembre de 2022 y desde entonces creció mucho el contenido hecho con IA. Para ir a lo más seguro, usa el 1 de enero de 2020, cuando casi no existía.', 'Which date? ChatGPT came out on November 30, 2022, and AI-made content has grown a lot since then. To play it safest, use January 1, 2020, when there was almost none.', 'Que data usar? O ChatGPT foi lançado em 30 de novembro de 2022 e, desde então, o conteúdo feito com IA cresceu muito. Para ir pelo mais seguro, use 1º de janeiro de 2020, quando quase não existia.'],
  ['beforeDateUseChatGPT', '', '30 nov 2022 (salida de ChatGPT)', 'Nov 30, 2022 (ChatGPT launch)', '30 nov 2022 (lançamento do ChatGPT)'],
  ['beforeDateUseSafe', '', '1 ene 2020 (lo más seguro)', 'Jan 1, 2020 (safest)', '1º jan 2020 (o mais seguro)'],
  ['beforeDateInvalid', '', 'Elige una fecha entre el 4 de septiembre de 1998 y hoy.', 'Pick a date between September 4, 1998 and today.', 'Escolha uma data entre 4 de setembro de 1998 e hoje.'],

  ['statsTitle', '', 'Elementos ocultados', 'Items hidden', 'Itens ocultados'],
  ['popupCounterLabel', 'Contador total acumulado (popup y opciones)', 'Elementos ocultados en total', 'Items hidden in total', 'Itens ocultados no total'],
  ['statsTotal', '', 'Total', 'Total', 'Total'],
  ['statsLocalNote', '', 'Este contador se guarda solo en tu navegador y nunca se envía a ningún lado.', 'This counter is stored only in your browser and is never sent anywhere.', 'Este contador fica salvo só no seu navegador e nunca é enviado para lugar nenhum.'],
  ['statsReset', '', 'Reiniciar contador', 'Reset counter', 'Zerar contador'],
  ['statsResetConfirm', '', '¿Reiniciar el contador a cero?', 'Reset the counter to zero?', 'Zerar o contador?'],
  ['typeAiOverview', '', 'Resúmenes de IA', 'AI Overviews', 'Resumos de IA'],
  ['typeAiMode', '', 'Modo IA', 'AI Mode', 'Modo IA'],
  ['typeAds', '', 'Anuncios', 'Ads', 'Anúncios'],
  ['typeShopping', '', 'Compras', 'Shopping', 'Compras'],
  ['typePeopleAlsoAsk', '', 'Otras preguntas', 'People also ask', 'Outras perguntas'],
  ['typeVideos', '', 'Videos', 'Videos', 'Vídeos'],
  ['typeImages', '', 'Imágenes', 'Images', 'Imagens'],
  ['typePlaces', '', 'Mapas y lugares', 'Maps and places', 'Mapas e lugares'],
  ['typeForums', '', 'Debates y foros', 'Discussions and forums', 'Discussões e fóruns'],
  ['typeRelatedSearches', '', 'Búsquedas relacionadas', 'Related searches', 'Pesquisas relacionadas'],
  ['typeBlockedSites', '', 'Sitios bloqueados', 'Blocked sites', 'Sites bloqueados'],

  ['exportBtn', '', 'Exportar configuración', 'Export settings', 'Exportar configuração'],
  ['importBtn', '', 'Importar configuración', 'Import settings', 'Importar configuração'],
  ['resetBtn', '', 'Restablecer valores predeterminados', 'Restore defaults', 'Restaurar padrões'],
  ['dataDesc', '', 'Guarda tus opciones y tu lista de sitios bloqueados en un archivo JSON, o cárgalas en otro navegador.', 'Save your options and your blocked-site list to a JSON file, or load them in another browser.', 'Salve suas opções e sua lista de sites bloqueados em um arquivo JSON, ou carregue em outro navegador.'],
  ['resetConfirm', '', 'Se restablecerán todas las opciones y se vaciará tu lista de sitios bloqueados. El contador no cambia. ¿Continuar?', 'All options will be restored and your blocked-site list will be emptied. The counter stays as is. Continue?', 'Todas as opções serão restauradas e sua lista de sites bloqueados será esvaziada. O contador não muda. Continuar?'],
  ['resetDone', '', 'Listo: se restablecieron los valores predeterminados.', 'Done: defaults restored.', 'Pronto: os padrões foram restaurados.'],
  ['importDone', '', 'Configuración importada.', 'Settings imported.', 'Configuração importada.'],
  ['importError', '', 'No se pudo leer el archivo. Usa un JSON exportado desde esta extensión.', 'Couldn’t read the file. Use a JSON file exported from this extension.', 'Não foi possível ler o arquivo. Use um JSON exportado desta extensão.'],
  ['saved', '', 'Guardado', 'Saved', 'Salvo'],

  ['optionsTitle', '', 'Opciones', 'Options', 'Opções'],
  ['optionsSubtitle', '', 'Elige qué quieres ocultar de tus búsquedas en Google. Los cambios se aplican al instante, también en las pestañas abiertas.', 'Choose what to hide from your Google searches. Changes apply instantly, even in open tabs.', 'Escolha o que ocultar nas suas buscas no Google. As mudanças valem na hora, inclusive nas abas abertas.'],
  ['popupAiOverviewDesc', 'Versión corta para el panel', 'Quita el bloque «Resumen de IA» de arriba.', 'Removes the “AI Overview” box at the top.', 'Remove o bloco “Visão geral criada por IA”.'],
  ['popupModesTitle', '', 'Modos', 'Modes', 'Modos'],
  ['popupMoreOptionsDesc', '', 'Videos, compras, «Otras preguntas» y más', 'Videos, shopping, “People also ask” and more', 'Vídeos, compras, perguntas e mais'],
  ['popupMoreOptions', '', 'Más opciones para ocultar', 'More things to hide', 'Mais opções para ocultar'],
  ['popupMainOptions', 'Título de la sección del popup', 'Qué ocultar', 'What to hide', 'O que ocultar'],

  ['freeNote', '', 'Todo es gratis. Donar es opcional.', 'Everything is free. Donating is optional.', 'Tudo é grátis. Doar é opcional.'],
  ['donateLink', '', '¿Te sirve? Puedes invitarme un café ☕', 'Find it useful? You can buy me a coffee ☕', 'Foi útil? Você pode me pagar um café ☕'],
  ['donatePromptTitle', '', '¡Ya van más de $COUNT$ elementos ocultados!', 'Over $COUNT$ items hidden already!', 'Já são mais de $COUNT$ itens ocultados!', { count: '$1' }],
  ['donatePromptBody', '', 'Es gratis y lo seguirá siendo. Si te ha servido, puedes apoyar con un café.', 'It’s free and will stay free. If it’s helped you, you can chip in for a coffee.', 'É grátis e vai continuar assim. Se foi útil, você pode apoiar com um café.'],
  ['reviewPromptTitle', 'Mensaje único para pedir una reseña', '¿Te está sirviendo Buscar sin IA?', 'Is Search Without AI working for you?', 'O Busca sem IA está sendo útil?'],
  ['reviewPromptBody', '', 'Una reseña en la Chrome Web Store ayuda a que más gente la encuentre. Toma un minuto.', 'A review on the Chrome Web Store helps more people find it. It takes a minute.', 'Uma avaliação na Chrome Web Store ajuda mais pessoas a encontrá-la. Leva um minuto.'],
  ['reviewPromptGo', '', 'Dejar una reseña', 'Leave a review', 'Deixar uma avaliação'],
  ['promptLater', 'Pospone el aviso de donación o de reseña', 'Ahora no', 'Not now', 'Agora não'],
  ['reviewPromptDone', '', 'Ya dejé una', 'I already did', 'Já deixei'],
  ['donateSupport', '', 'Apoyar', 'Support', 'Apoiar'],
  ['donateDismiss', '', 'No volver a mostrar', 'Don’t show again', 'Não mostrar de novo'],
  ['newTabHint', 'Texto para lectores de pantalla', '(se abre en una pestaña nueva)', '(opens in a new tab)', '(abre em uma nova aba)'],
  ['reportLink', '', 'Reportar un problema', 'Report a problem', 'Relatar um problema'],
  ['faqLink', 'Enlace al pie de opciones: abre las preguntas frecuentes del sitio', 'Preguntas frecuentes y ayuda', 'FAQ and help', 'Perguntas frequentes e ajuda'],
  ['reportHint', '', 'Se abre en GitHub, en una pestaña nueva. Necesitas una cuenta gratuita. Solo se envía lo que escribas tú.', 'Opens GitHub in a new tab. You need a free account. Only what you write is sent.', 'Abre o GitHub em uma nova aba. Você precisa de uma conta gratuita. Só é enviado o que você escrever.'],
  ['trademarkNote', 'Atribución de marca exigida por la Chrome Web Store', 'Extensión independiente, sin relación con Google LLC. Google es una marca comercial de Google LLC.', 'Independent extension, not affiliated with Google LLC. Google is a trademark of Google LLC.', 'Extensão independente, sem relação com a Google LLC. Google é uma marca comercial da Google LLC.'],
  ['madeBy', 'Crédito al pie del popup y de opciones', 'Hecho con cariño por Clariónida', 'Made with care by Clariónida', 'Feito com carinho por Clariónida'],
  ['privacyNote', '', 'Sin rastreo: no recopila ni envía ningún dato. Tus opciones se guardan con la sincronización de Chrome.', 'No tracking: no data is collected or sent. Your options are saved with Chrome sync.', 'Sem rastreio: nenhum dado é coletado ou enviado. Suas opções ficam salvas com a sincronização do Chrome.'],

  ['noticeRegion', 'Etiqueta accesible del aviso en Google', 'Buscar sin IA', 'Search Without AI', 'Busca sem IA'],
  ['noticeHiddenOne', '', 'Se ocultó 1 elemento', '1 item hidden', '1 item ocultado'],
  ['noticeHiddenMany', '', 'Se ocultaron $COUNT$ elementos', '$COUNT$ items hidden', '$COUNT$ itens ocultados', { count: '$1' }],
  ['noticeShowingOne', '', 'Mostrando 1 elemento oculto', 'Showing 1 hidden item', 'Mostrando 1 item oculto'],
  ['noticeShowingMany', '', 'Mostrando $COUNT$ elementos ocultos', 'Showing $COUNT$ hidden items', 'Mostrando $COUNT$ itens ocultos', { count: '$1' }],
  ['noticeShow', '', 'Mostrar', 'Show', 'Mostrar'],
  ['noticeHide', '', 'Ocultar', 'Hide', 'Ocultar'],
  ['noticeClose', '', 'Cerrar aviso', 'Close notice', 'Fechar aviso']
];

// Ajustes para portugués de Portugal (el resto se comparte con pt_BR).
const PT_PT = {
  beforeDateWarning: 'O Google calcula a data de cada página à sua maneira: algumas páginas sem data clara podem desaparecer e outras mais recentes podem aparecer. Se escolher outras datas com o botão «Ferramentas» do Google (por baixo da barra de pesquisa), valem as do Google e este filtro não as altera.',
  extDescription: 'Oculte resumos de IA, anúncios e blocos extra no Google. Veja só os resultados com links. Grátis e sem rastreio.',
  optAiModeDesc: 'Remove o separador e o botão “Modo IA”.',
  webOnlyWarning: 'Este modo também remove outros painéis, como o painel de informações, mapas, notícias principais ou o tempo. Imagens, Notícias, Vídeos, Maps e Shopping continuam iguais. Enquanto estiver ativo, o separador “Tudo” volta para “Web”.',
  donateLink: 'É útil? Pode pagar-me um café ☕',
  donatePromptBody: 'É grátis e vai continuar assim. Se lhe foi útil, pode apoiar com um café.',
  newTabHint: '(abre num novo separador)',
  optBeforeDateDesc: 'Adiciona um filtro de data para ver páginas publicadas antes do dia que escolher.',
  statsLocalNote: 'Este contador fica guardado só no seu navegador e nunca é enviado para lado nenhum.',
  privacyNote: 'Sem rastreio: nenhum dado é recolhido ou enviado. As suas opções ficam guardadas com a sincronização do Chrome.',
  sitesEmpty: 'Ainda não há sites bloqueados.',
  dataDesc: 'Guarde as suas opções e a sua lista de sites bloqueados num ficheiro JSON, ou carregue-as noutro navegador.',
  importError: 'Não foi possível ler o ficheiro. Use um JSON exportado desta extensão.',
  optionsSubtitle: 'Escolha o que ocultar nas suas pesquisas no Google. As alterações aplicam-se de imediato, também nos separadores abertos.',
  masterOffDesc: 'Em pausa: o Google aparece como sempre.',
  masterOnDesc: 'A limpar as suas pesquisas.',
  masterOptionsDesc: 'Desative para pausar tudo sem perder a sua configuração.',
  langCode: 'pt-PT',
  popupAiOverviewDesc: 'Remove o bloco «Visão geral criada por IA».',
  researchTranslateTip: 'Abra-o e deixe o Chrome traduzi-lo: clique com o botão direito em qualquer parte da página e escolha «Traduzir para português», ou clique no ícone de tradução à direita da barra de endereço. Para voltar ao original, use o mesmo ícone.',
  reviewPromptDone: 'Já deixei uma',
  focusListRegion: 'Resultados em vista limpa (Pesquisa sem IA)',
  researchCardRegion: 'Pesquisa sem IA: modo investigação',
  researchCardMainTitle: 'Prefere páginas cheias de fontes fiáveis?',
  researchCardMore: 'O Google distribui os resultados por páginas de cerca de 10, e quase sempre há mais das suas fontes nas páginas seguintes. Continue a avançar para os ver: em cada página, o modo investigação também lhe mostrará só as suas fontes.',
  researchCardMainBody: 'Esta é outra forma de pesquisar: repete a sua pesquisa pedindo ao Google que procure só dentro de $COUNT$ fontes gerais ($LIST$). Assim, cada página traz resultados só delas. É útil para temas amplos, embora deixe de fora as outras fontes da sua lista. Na caixa de pesquisa verá o seu texto com «site:» acrescentado; para voltar, use o botão «Voltar à pesquisa normal».',
  researchCardMainButton: 'Pesquisar só nas minhas fontes principais',
  researchCardScholarHint: 'O Google Académico é outro motor de pesquisa do Google, só de artigos científicos, teses e livros académicos. Abre num novo separador.',
  researchCardScholar: 'Pesquisar artigos no Google Académico',
  researchCardSiteActive: 'Está a pesquisar só nas suas fontes principais',
  researchCardSiteBody: 'Esta pesquisa pede ao Google resultados só das suas fontes principais. Para pesquisar em todas as suas fontes, volte à pesquisa normal.',
  reviewPromptTitle: 'O Pesquisa sem IA está a ser útil?',
  reviewPromptBody: 'Uma avaliação na Chrome Web Store ajuda mais pessoas a encontrá-la. Demora um minuto.',
  groupBlocks: 'Outras secções do Google',
  groupData: 'Cópia de segurança e reposição',
  extName: 'Pesquisa sem IA: oculte resumos de IA e anúncios para Google™',
  extShortName: 'Pesquisa sem IA',
  actionTitle: 'Pesquisa sem IA',
  noticeRegion: 'Pesquisa sem IA',
  reportHint: 'Abre o GitHub num novo separador. Precisa de uma conta gratuita. Só é enviado o que escrever.',
  groupResearch: 'Modo investigação',
  popupResearchName: 'Modo investigação',
  focusIntro: 'Para escolher um resultado sem distrações: os resultados da web aparecem como uma lista limpa e arrumada, com letra maior. Pode clicar em qualquer parte de um resultado, não só no título. Só muda o aspeto da página de resultados do Google.',
  optFocusDesc: 'Cada resultado mostra só o ícone e o nome do site, o endereço, o título e o texto. Desaparecem todos os quadros do Google (visão geral de IA, anúncios, vídeos, perguntas, «Pesquisas relacionadas»…), mesmo que não estejam marcados em «O que ocultar». Também desaparecem os botões de cada resultado, a coluna da direita, o rodapé e as animações. «Mostrar», no aviso em baixo, volta à vista do Google.',
  optDyslexicDesc: 'Letras com a base mais grossa e formas diferentes entre si, para que não se confundam nem se invertam. Vem dentro da extensão: não se transfere nada.',
  focusNeedsOn: 'Ative o modo foco para usar estas opções.',
  noticeResearch: 'Modo investigação',
  optResearchName: 'Ativar o modo investigação',
  popupResearchDesc: 'Só fontes fiáveis: ciência, enciclopédias…',
  researchSuggestHint: 'Abre um formulário no GitHub, num novo separador (precisa de uma conta gratuita). Clariónida revê cada sugestão.',
  researchOfficialDesc: 'Lista revista por Clariónida. É atualizada a cada versão da extensão. Desmarque as que não quiser usar: só muda para si.',
  researchCustomDesc: 'Adicione sites que considera confiáveis. Só contam para si.',
  researchSupportText: 'Manter esta lista dá trabalho. Se lhe é útil,',
  researchSupportLink: 'pode pagar-me um café ☕',
  optResearchDesc: 'Só verá resultados das fontes abaixo, incluindo as que adicionar. Além disso, todos os quadros do Google são ocultados (resumos de IA, anúncios, compras, perguntas, vídeos, imagens, mapas, fóruns e pesquisas relacionadas), mesmo que estejam desmarcados acima.',
  researchWarning: 'Atenção: este modo não muda o que o Google encontra, só esconde o que não vem destas fontes, por isso às vezes vão sobrar poucos resultados. Quando acontecer, um quadro no fim da página dá-lhe opções para encontrar mais, e «Mostrar» (em baixo à esquerda) mostra tudo.'
};

function build(col, overrides = {}) {
  const out = {};
  for (const [key, desc, ...rest] of M) {
    const values = rest.slice(0, 3);
    const ph = rest[3];
    const message = overrides[key] ?? values[col];
    const entry = { message };
    if (desc) entry.description = desc;
    if (ph) {
      entry.placeholders = {};
      for (const [name, content] of Object.entries(ph)) entry.placeholders[name] = { content };
    }
    out[key] = entry;
  }
  return out;
}

const targets = { es: build(0), en: build(1), pt_BR: build(2, { langCode: 'pt-BR' }), pt_PT: build(2, PT_PT) };
for (const [loc, data] of Object.entries(targets)) {
  const file = join(ROOT, '_locales', loc, 'messages.json');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
}

// Comprobaciones de longitud que exige la Chrome Web Store.
for (const [loc, data] of Object.entries(targets)) {
  const name = data.extName.message.length, desc = data.extDescription.message.length;
  if (name > 75 || desc > 132) throw new Error(`${loc}: nombre ${name}/75, descripción ${desc}/132`);
  console.log(`${loc}: nombre ${name}/75 · descripción ${desc}/132`);
}
