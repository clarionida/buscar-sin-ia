// Preguntas frecuentes de la página web: fuente única para lo visible y para
// los datos estructurados (FAQPage) en español e inglés.
//   node tools/site-faq.mjs
// Reescribe el bloque entre <!-- FAQ:INICIO --> y <!-- FAQ:FIN --> y el
// <script id="faq-jsonld"> de site/index.html y site/en/index.html.
// Las respuestas admiten <code>, <strong> y <a>; en los datos estructurados se
// guardan como texto plano.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPORT = 'https://github.com/clarionida/buscar-sin-ia/issues/new?template=problema.yml';
// Extensiones de otras organizaciones que combinan bien (no son nuestras; sin enlaces de afiliado).
const UNP = 'https://unpaywall.org/products/extension';
const ZOT = 'https://www.zotero.org/download/connectors';
const CODE = 'https://github.com/clarionida/buscar-sin-ia';
const STORE = 'https://chromewebstore.google.com/detail/buscar-sin-ia-oculta-res%C3%BA/hmbaofnfomhejkchpkagegccghmdhjjc';

// El nombre siempre va como «la extensión Buscar sin IA» y en negritas: así se
// entiende que es un nombre, y cada respuesta tiene sentido por sí sola (las IAs
// y los buscadores suelen citar una respuesta suelta).
const ES = '<strong>Buscar sin IA</strong>';
const EN = '<strong>Search Without AI</strong>';
const PT = '<strong>Busca sem IA</strong>';

const FAQ = {
  es: [
    { title: 'Inteligencia artificial', items: [
      ['¿Cómo quito el resumen de IA de Google?',
        `Instala la extensión gratuita ${ES} en Chrome desde la <a href="${STORE}">Chrome Web Store</a>. Desde ese momento, el bloque «Resumen de IA», «Vista creada con IA» o «Visión general creada por IA» deja de aparecer en tus búsquedas de Google, y el resto de los resultados se queda igual.`],
      ['¿Cómo quito el «Modo IA» de Google?',
        `La extensión ${ES} oculta la pestaña «Modo IA» de la barra de pestañas y su botón junto a la caja de búsqueda. Viene activado desde el inicio.`],
      ['¿Se puede desactivar la IA de Google sin instalar nada?',
        `Google no tiene un botón para apagarla. Puedes elegir la pestaña «Web» en cada búsqueda o crear un buscador personalizado con el parámetro <code>udm=14</code>. La extensión ${ES} lo hace automático y te deja elegir qué ocultar.`]
    ] },
    { title: 'Anuncios y compras', items: [
      ['¿Cómo quito los anuncios de Google?',
        `La extensión ${ES} oculta los anuncios y los resultados patrocinados («Patrocinado», «Resultado patrocinado») de arriba y de abajo de la página de resultados. Viene activado desde el inicio, así que solo ves los resultados normales.`],
      ['¿Es un bloqueador de anuncios como AdBlock o uBlock?',
        `No exactamente. La extensión ${ES} solo limpia la página de resultados de Google: no bloquea anuncios en otros sitios web ni en YouTube. Tampoco bloquea conexiones: solo oculta lo que no quieres ver. Si ya usas un bloqueador de anuncios, puedes usar los dos a la vez.`],
      ['¿Puedo ocultar los productos, precios y tiendas de los resultados?',
        `Sí. En la extensión ${ES}, activa «Ocultar bloques de compras» y desaparecen las cuadrículas y carruseles de productos con precios, aunque no tengan título. La pestaña «Shopping» de Google sigue funcionando normal por si quieres comprar algo.`]
    ] },
    { title: 'Otras secciones de Google', items: [
      ['¿Cómo quito «Otras preguntas de los usuarios» o «Más preguntas»?',
        `En las opciones de la extensión ${ES}, activa «Ocultar «Otras preguntas de los usuarios»». La lista de preguntas desplegables desaparece y los resultados suben.`],
      ['¿Puedo ocultar los videos, las imágenes y los mapas de Google?',
        `Sí. La extensión ${ES} te deja ocultar cada uno por separado: carruseles de videos y videos cortos, recuadros de imágenes entre los resultados, y el bloque «Sitios» con el mapa y los negocios cercanos. Las pestañas «Videos» e «Imágenes» y Google Maps siguen funcionando.`],
      ['¿Cómo quito «También se buscó» o las búsquedas relacionadas?',
        `En la extensión ${ES}, activa «Ocultar «También se buscó»». Desaparecen las sugerencias del final de la página y el recuadro «La gente también busca» que aparece debajo de un resultado al volver atrás. La paginación se queda.`],
      ['¿Cómo quito «Debates y foros» o los resultados de Reddit?',
        `La opción «Ocultar «Debates y foros»» de la extensión ${ES} quita el bloque de conversaciones de Reddit, Quora y otros foros. Si además no quieres ver los resultados normales de Reddit, agrega <code>reddit.com</code> a tus sitios bloqueados.`]
    ] },
    { title: 'Sitios bloqueados', items: [
      ['¿Puedo bloquear sitios como Pinterest en los resultados de Google?',
        `Sí. En la extensión ${ES}, entra a «Mis sitios bloqueados» y escribe el dominio, por ejemplo <code>pinterest.com</code>. Sus resultados desaparecen de tus búsquedas, incluidos los de sus subdominios (es.pinterest.com, ar.pinterest.com…). Puedes agregar hasta 300 sitios y quitarlos cuando quieras.`]
    ] },
    { title: 'Opciones avanzadas', items: [
      ['¿Qué es el modo «Solo Web» (udm=14)?',
        `Es una opción avanzada de la extensión ${ES} que abre tus búsquedas directamente en la vista «Web» de Google, que muestra solo resultados con links. Para eso agrega <code>udm=14</code> a la dirección de la búsqueda. Este modo también quita otros paneles, como la ficha de información o el clima. Imágenes, Noticias, Videos, Maps y Shopping siguen igual. Viene apagado.`],
      ['¿Puedo ver solo páginas anteriores a la IA, por ejemplo de antes de 2023?',
        `Sí. La opción «Solo contenido anterior a la IA» de la extensión ${ES} agrega a tus búsquedas el filtro de fecha de Google para mostrar páginas publicadas antes del día que elijas (de inicio, el 1 de enero de 2023). Google estima la fecha de cada página, así que puede no ser exacto. Viene apagada.`]
    ] },
    { title: 'Lectura y otras extensiones', items: [
      ['¿Hay un modo de lectura o con menos distracciones?',
        `Sí, para los resultados de Google: el «Modo enfoque» de la extensión ${ES} muestra los resultados web como una lista limpia, con solo el ícono y nombre del sitio, la dirección, el título y su texto, y con letra más grande. Se puede hacer clic en cualquier parte de un resultado, no solo en el título. Quita todos los recuadros de Google (como «También se buscó»), la columna derecha, el pie de página y las animaciones. Viene desactivado, y «Mostrar» en el aviso de abajo vuelve a la vista de Google.`],
      ['¿Cómo traduzco un resultado que está en otro idioma?',
        `Ábrelo y deja que Chrome lo traduzca: haz clic derecho en cualquier parte de la página y elige «Traducir al español», o pulsa el ícono de traducir a la derecha de la barra de direcciones. Para volver al original, usa el mismo ícono. Es útil con el modo investigación de la extensión ${ES}, que incluye fuentes en español, inglés y portugués.`],
      ['¿Tiene letra para dislexia?',
        `Sí. Dentro del «Modo enfoque», la extensión ${ES} incluye la letra OpenDyslexic, pensada para que las letras no se confundan ni se den vuelta. Viene dentro de la extensión, no se descarga nada, y la activas o desactivas con una casilla en las opciones.`],
      ['¿Y para leer un artículo sin distracciones en cualquier página?',
        `La extensión ${ES} solo actúa en Google, para no pedir permiso de leer todos tus sitios. Pero ya existe gratis en el navegador. <strong>Chrome:</strong> clic derecho en un artículo → «Abrir en modo de lectura», o menú ⋮ → Más herramientas → Modo de lectura. Se abre a un lado, con la letra, el tamaño y los colores que quieras, y hasta lo lee en voz alta. <strong>Brave:</strong> trae «Speedreader», el ícono que aparece en la barra de direcciones cuando abres un artículo.`],
      ['¿Funciona junto con Unpaywall?',
        `Sí, y combinan muy bien. El modo investigación de la extensión ${ES} te deja solo resultados de fuentes confiables, como revistas científicas y repositorios académicos. Cuando abres un artículo de pago, <a href="${UNP}">Unpaywall</a> busca si existe una copia gratuita y legal (por ejemplo, la que el autor subió a su universidad) y te la muestra con una pestaña verde a un lado. Unpaywall es una extensión gratuita de otra organización, no es nuestra, y ninguna de las dos comparte datos con la otra.`],
      ['¿Qué otra extensión combina bien con el modo investigación?',
        `<a href="${ZOT}">Zotero Connector</a>, gratuita y de código abierto (tampoco es nuestra). Cuando encuentras un buen artículo con el modo investigación de la extensión ${ES}, Zotero lo guarda con un clic junto con sus datos de cita, y después te arma la bibliografía en APA, MLA u otro formato. Se usa con el programa gratuito Zotero o con una cuenta en zotero.org.`]
    ] },
    { title: 'Uso, privacidad y compatibilidad', items: [
      ['¿La extensión Buscar sin IA es gratis?',
        `Sí, la extensión ${ES} es 100 % gratis: sin versión premium, sin funciones bloqueadas y sin anuncios. Las donaciones son opcionales.`],
      ['¿Recopila mis datos o mis búsquedas?',
        `No. La extensión ${ES} no recopila, no envía y no vende ningún dato, no hace peticiones a internet y no tiene analítica. Solo lee la página de resultados de Google en tu navegador para ocultar lo que elegiste.`],
      ['¿Por qué Chrome dice «Procede con cuidado» al instalarla?',
        `Es un aviso que Chrome muestra con las extensiones de desarrolladores nuevos, y solo a quien tiene activada la «Navegación segura mejorada». No significa que la extensión ${ES} tenga un problema: Chrome considera «de confianza» a quien publica después de unos meses cumpliendo las políticas de la Chrome Web Store, y entonces el aviso desaparece. La extensión pasó la revisión de la tienda, no recopila ningún dato y su código es público en <a href="${CODE}">GitHub</a>, así que cualquiera puede revisarlo. Para instalarla, pulsa «Continuar a la instalación». Después, Chrome pide permiso para «leer y modificar tus datos en www.google.com»: es lo que necesita para ocultar bloques en la página de resultados, y no accede a ningún otro sitio.`],
      ['¿Puedo ver lo que se ocultó o pausar la extensión?',
        `Sí. Con la extensión ${ES}, en la página de Google aparece un aviso pequeño, «Se ocultaron N elementos · Mostrar», que te deja ver lo oculto, marcado con un borde punteado. Y con el interruptor del ícono de la barra pausas todo al instante sin perder tu configuración.`],
      ['¿Mi configuración se guarda en todas mis computadoras?',
        `Si usas la sincronización de Chrome, las opciones y los sitios bloqueados de la extensión ${ES} se guardan en tu cuenta y aparecen en tus otras computadoras. También puedes exportarlos a un archivo e importarlos en otro navegador.`],
      ['¿Funciona con Google de mi país?',
        `Sí. La extensión ${ES} funciona en más de 40 dominios de Google, como google.com, google.com.mx, google.es, google.com.ar, google.com.co, google.cl, google.com.pe y google.com.br, con Google en español, inglés o portugués.`],
      ['¿Funciona en Edge, Brave u Opera?',
        `Esos navegadores están basados en Chrome y aceptan sus extensiones, así que la extensión ${ES} debería funcionar, aunque está probada en Chrome. Solo actúa cuando buscas en Google.`],
      ['¿Funciona en el celular?',
        `No. Chrome para Android y para iPhone no admite extensiones, así que la extensión ${ES} funciona solo en Chrome de computadora.`],
      ['¿Qué pasa si Google cambia su página?',
        `Google cambia su página seguido. La extensión ${ES} se revisa cada mes y se actualiza cuando hace falta. Si algo deja de ocultarse, puedes <a href="${REPORT}">reportarlo</a> desde el link «Reportar un problema» de las opciones.`],
      ['¿En qué se diferencia Buscar sin IA de otras extensiones?',
        `La extensión ${ES} está pensada primero en español, no solo quita la IA (también anuncios, compras y otras secciones), te deja elegir qué ocultar una por una, incluye una lista de sitios bloqueados, no rastrea nada y su código es público en GitHub.`]
    ] }
  ],

  pt: [
    { title: 'Inteligência artificial', items: [
      ['Como tiro o resumo de IA do Google?',
        `Instale a extensão grátis ${PT} no Chrome pela <a href="${STORE}">Chrome Web Store</a>. A partir daí, o quadro «Visão geral criada por IA» («AI Overview») deixa de aparecer nas suas pesquisas no Google, e o resto dos resultados continua igual.`],
      ['Como tiro o «Modo IA» do Google?',
        `A extensão ${PT} oculta a guia «Modo IA» da barra de guias e o botão ao lado da caixa de pesquisa. Já vem ativado.`],
      ['Dá para desativar a IA do Google sem instalar nada?',
        `O Google não tem um botão para desligá-la. Você pode escolher a guia «Web» em cada pesquisa ou criar um mecanismo de pesquisa personalizado com o parâmetro <code>udm=14</code>. A extensão ${PT} faz isso automaticamente e deixa você escolher o que ocultar.`]
    ] },
    { title: 'Anúncios e compras', items: [
      ['Como tiro os anúncios do Google?',
        `A extensão ${PT} oculta os anúncios e os resultados patrocinados («Patrocinado») do topo e do fim da página de resultados. Já vem ativado, então você só vê os resultados normais.`],
      ['É um bloqueador de anúncios como o AdBlock ou o uBlock?',
        `Não exatamente. A extensão ${PT} só limpa a página de resultados do Google: não bloqueia anúncios em outros sites nem no YouTube. Também não bloqueia conexões: só oculta o que você não quer ver. Se você já usa um bloqueador de anúncios, pode usar os dois ao mesmo tempo.`],
      ['Posso ocultar os produtos, preços e lojas dos resultados?',
        `Sim. Na extensão ${PT}, ative «Ocultar blocos de compras» e somem as grades e carrosséis de produtos com preços, mesmo sem título. A guia «Shopping» do Google continua funcionando normalmente caso você queira comprar algo.`]
    ] },
    { title: 'Outras seções do Google', items: [
      ['Como tiro «As pessoas também perguntam»?',
        `Nas opções da extensão ${PT}, ative «Ocultar “As pessoas também perguntam”». A lista de perguntas expansíveis some e os resultados sobem.`],
      ['Posso ocultar os vídeos, as imagens e os mapas do Google?',
        `Sim. A extensão ${PT} permite ocultar cada um separadamente: carrosséis de vídeos e vídeos curtos, quadros de imagens entre os resultados e o bloco de lugares com o mapa e os estabelecimentos próximos. As guias «Vídeos» e «Imagens» e o Google Maps continuam funcionando.`],
      ['Como tiro as pesquisas relacionadas?',
        `Na extensão ${PT}, ative «Ocultar “Pesquisas relacionadas”». Somem as sugestões do fim da página e o quadro que aparece embaixo de um resultado quando você volta. A paginação continua.`],
      ['Como tiro «Discussões e fóruns» ou os resultados do Reddit?',
        `A opção «Ocultar “Discussões e fóruns”» da extensão ${PT} remove o bloco de conversas do Reddit, Quora e outros fóruns. Se você também não quiser ver os resultados normais do Reddit, adicione <code>reddit.com</code> aos seus sites bloqueados.`]
    ] },
    { title: 'Sites bloqueados', items: [
      ['Posso bloquear sites como o Pinterest nos resultados do Google?',
        `Sim. Na extensão ${PT}, abra «Meus sites bloqueados» e digite o domínio, por exemplo <code>pinterest.com</code>. Os resultados dele somem das suas pesquisas, inclusive os dos subdomínios (br.pinterest.com…). Você pode adicionar até 300 sites e removê-los quando quiser.`]
    ] },
    { title: 'Opções avançadas', items: [
      ['O que é o modo «Somente Web» (udm=14)?',
        `É uma opção avançada da extensão ${PT} que abre suas pesquisas direto na visualização «Web» do Google, que mostra só resultados com links. Para isso, adiciona <code>udm=14</code> ao endereço da pesquisa. Esse modo também remove outros painéis, como o painel de informações ou o clima. Imagens, Notícias, Vídeos, Maps e Shopping continuam iguais. Vem desativado.`],
      ['Posso ver só páginas anteriores à IA, por exemplo de antes de 2023?',
        `Sim. A opção «Só conteúdo anterior à IA» da extensão ${PT} adiciona às suas pesquisas o filtro de data do Google para mostrar páginas publicadas antes do dia que você escolher (por padrão, 1º de janeiro de 2023). O Google estima a data de cada página, então pode não ser exato. Vem desativada.`]
    ] },
    { title: 'Leitura e outras extensões', items: [
      ['Tem um modo de leitura ou com menos distrações?',
        `Sim, para os resultados do Google: o «Modo foco» da extensão ${PT} mostra os resultados da web como uma lista limpa, só com o ícone e o nome do site, o endereço, o título e o texto, e com letra maior. Dá para clicar em qualquer parte de um resultado, não só no título. Tira todos os quadros do Google (como «Pesquisas relacionadas»), a coluna da direita, o rodapé e as animações. Vem desativado, e «Mostrar» no aviso de baixo volta à visualização do Google.`],
      ['Como traduzo um resultado que está em outro idioma?',
        `Abra e deixe o Chrome traduzir: clique com o botão direito em qualquer lugar da página e escolha «Traduzir para português», ou clique no ícone de tradução à direita da barra de endereços. Para voltar ao original, use o mesmo ícone. É útil com o modo pesquisa da extensão ${PT}, que inclui fontes em português, espanhol e inglês.`],
      ['Tem letra para dislexia?',
        `Sim. Dentro do «Modo foco», a extensão ${PT} inclui a letra OpenDyslexic, pensada para que as letras não se confundam nem se invertam. Vem dentro da extensão, nada é baixado, e você ativa ou desativa com uma caixa nas opções.`],
      ['E para ler um artigo sem distrações em qualquer página?',
        `A extensão ${PT} só age no Google, para não pedir permissão de ler todos os seus sites. Mas isso já existe grátis no navegador. <strong>Chrome:</strong> clique com o botão direito num artigo → «Abrir no modo de leitura», ou menu ⋮ → Mais ferramentas → Modo de leitura. Abre ao lado, com a letra, o tamanho e as cores que você quiser, e até lê em voz alta. <strong>Brave:</strong> traz o «Speedreader», o ícone que aparece na barra de endereços quando você abre um artigo.`],
      ['Funciona junto com o Unpaywall?',
        `Sim, e combinam muito bem. O modo pesquisa da extensão ${PT} deixa só resultados de fontes confiáveis, como revistas científicas e repositórios acadêmicos. Quando você abre um artigo pago, o <a href="${UNP}">Unpaywall</a> procura se existe uma cópia gratuita e legal (por exemplo, a que o autor publicou na universidade) e mostra com uma aba verde ao lado. O Unpaywall é uma extensão gratuita de outra organização, não é nossa, e nenhuma das duas compartilha dados com a outra.`],
      ['Que outra extensão combina bem com o modo pesquisa?',
        `O <a href="${ZOT}">Zotero Connector</a>, grátis e de código aberto (também não é nosso). Quando você encontra um bom artigo com o modo pesquisa da extensão ${PT}, o Zotero salva com um clique junto com os dados de citação, e depois monta a bibliografia em ABNT, APA ou outro formato. Funciona com o programa gratuito Zotero ou com uma conta em zotero.org.`]
    ] },
    { title: 'Uso, privacidade e compatibilidade', items: [
      ['A extensão Busca sem IA é grátis?',
        `Sim, a extensão ${PT} é 100% grátis: sem versão premium, sem funções bloqueadas e sem anúncios. As doações são opcionais.`],
      ['Ela coleta meus dados ou minhas pesquisas?',
        `Não. A extensão ${PT} não coleta, não envia e não vende nenhum dado, não faz requisições à internet e não tem análise de uso. Só lê a página de resultados do Google no seu navegador para ocultar o que você escolheu.`],
      ['Por que o Chrome mostra um aviso de «prosseguir com cuidado» ao instalar?',
        `É um aviso que o Chrome mostra para extensões de desenvolvedores novos, e só para quem usa a proteção mais alta da Navegação segura. Não quer dizer que a extensão ${PT} tenha um problema: o Chrome passa a considerar quem publica como confiável depois de alguns meses seguindo as políticas da Chrome Web Store, e aí o aviso desaparece. A extensão passou pela revisão da loja, não coleta nenhum dado e o código é público no <a href="${CODE}">GitHub</a>, então qualquer pessoa pode conferir. Para instalar, continue a instalação. Depois, o Chrome pede permissão para ler e alterar seus dados em www.google.com: é o que ela precisa para ocultar blocos na página de resultados, e não acessa nenhum outro site.`],
      ['Posso ver o que foi ocultado ou pausar a extensão?',
        `Sim. Com a extensão ${PT}, aparece um aviso pequeno na página do Google, «N itens ocultados · Mostrar», que deixa você ver o que foi ocultado, marcado com uma borda pontilhada. E o botão do ícone na barra pausa tudo na hora, sem perder sua configuração.`],
      ['Minha configuração fica salva em todos os meus computadores?',
        `Se você usa a sincronização do Chrome, as opções e os sites bloqueados da extensão ${PT} ficam salvos na sua conta e aparecem nos seus outros computadores. Você também pode exportá-los para um arquivo e importá-los em outro navegador.`],
      ['Funciona com o Google do meu país?',
        `Sim. A extensão ${PT} funciona em mais de 40 domínios do Google, como google.com.br, google.pt, google.com, google.es e google.com.mx, com o Google em português, espanhol ou inglês.`],
      ['Funciona no Edge, Brave ou Opera?',
        `Esses navegadores são baseados no Chrome e aceitam as extensões dele, então a extensão ${PT} deve funcionar, embora tenha sido testada no Chrome. Ela só age quando você pesquisa no Google.`],
      ['Funciona no celular?',
        `Não. O Chrome para Android e para iPhone não aceita extensões, então a extensão ${PT} funciona só no Chrome do computador.`],
      ['O que acontece se o Google mudar a página?',
        `O Google muda a página com frequência. A extensão ${PT} é revisada todo mês e atualizada quando necessário. Se algo deixar de ser ocultado, você pode <a href="${REPORT}">relatar</a> pelo link «Relatar um problema» nas opções.`],
      ['Qual a diferença entre o Busca sem IA e outras extensões?',
        `A extensão ${PT} foi pensada primeiro para quem fala espanhol e português, não tira só a IA (também anúncios, compras e outras seções), deixa você escolher o que ocultar um por um, inclui uma lista de sites bloqueados, não rastreia nada e tem o código público no GitHub.`]
    ] }
  ],

  en: [
    { title: 'Artificial intelligence', items: [
      ['How do I remove the AI Overview from Google?',
        `Install the free ${EN} extension in Chrome from the <a href="${STORE}">Chrome Web Store</a>. From then on, the “AI Overview” box no longer appears in your Google searches, and the rest of the results stay the same.`],
      ['How do I remove Google’s “AI Mode”?',
        `The ${EN} extension hides the “AI Mode” tab and its button next to the search box. It’s on by default.`],
      ['Can I turn off Google’s AI without installing anything?',
        `Google has no switch to turn it off. You can pick the “Web” tab on every search or set up a custom search engine with the <code>udm=14</code> parameter. The ${EN} extension does it automatically and lets you choose what to hide.`]
    ] },
    { title: 'Ads and shopping', items: [
      ['How do I remove ads from Google search results?',
        `The ${EN} extension hides ads and sponsored results (“Sponsored”) at the top and bottom of the results page. It’s on by default, so you only see regular results.`],
      ['Is it an ad blocker like AdBlock or uBlock?',
        `Not exactly. The ${EN} extension only cleans up the Google results page: it doesn’t block ads on other websites or YouTube, and it doesn’t block connections, it just hides what you don’t want to see. If you already use an ad blocker, you can use both at the same time.`],
      ['Can I hide products, prices and stores from the results?',
        `Yes. In the ${EN} extension, turn on “Hide shopping blocks” and product grids and carousels with prices disappear, even when they have no heading. Google’s “Shopping” tab still works normally if you want to buy something.`]
    ] },
    { title: 'Other Google sections', items: [
      ['How do I remove “People also ask”?',
        `In the ${EN} extension’s options, turn on “Hide “People also ask””. The list of expandable questions disappears and the results move up.`],
      ['Can I hide Google’s videos, images and maps?',
        `Yes. The ${EN} extension lets you hide each one separately: video and short-video carousels, image boxes between results, and the places block with the map and nearby businesses. The “Videos” and “Images” tabs and Google Maps keep working.`],
      ['How do I remove “People also search for” or related searches?',
        `In the ${EN} extension, turn on “Hide “People also search for””. The suggestions at the bottom of the page disappear, and so does the box that shows up under a result when you go back. Pagination stays.`],
      ['How do I remove “Discussions and forums” or Reddit results?',
        `The ${EN} extension’s “Hide “Discussions and forums”” option removes the block of threads from Reddit, Quora and other forums. If you also don’t want regular Reddit results, add <code>reddit.com</code> to your blocked sites.`]
    ] },
    { title: 'Blocked sites', items: [
      ['Can I block sites like Pinterest from Google results?',
        `Yes. In the ${EN} extension, open “My blocked sites” and type the domain, for example <code>pinterest.com</code>. Its results disappear from your searches, subdomains included. You can add up to 300 sites and remove them anytime.`]
    ] },
    { title: 'Advanced options', items: [
      ['What is “Web only” mode (udm=14)?',
        `It’s an advanced option of the ${EN} extension that opens your searches straight in Google’s “Web” view, which shows just results with links, by adding <code>udm=14</code> to the search address. It also removes other panels, like info cards or weather. Images, News, Videos, Maps and Shopping stay the same. It’s off by default.`],
      ['Can I see only pre-AI pages, for example from before 2023?',
        `Yes. The ${EN} extension’s “Only pre-AI content” option adds Google’s date filter to your searches to show pages published before the day you choose (January 1, 2023 by default). Google estimates each page’s date, so it may not be exact. It’s off by default.`]
    ] },
    { title: 'Reading and other extensions', items: [
      ['Is there a reading mode or a less distracting view?',
        `Yes, for Google results: the ${EN} extension’s “Focus mode” shows web results as a clean list, with just the site’s icon and name, its address, the title and its text, and bigger text. You can click anywhere on a result, not just its title. It removes all of Google’s boxes (such as “People also search for”), the right-hand column, the footer and animations. It’s off by default, and “Show” in the notice at the bottom brings back Google’s view.`],
      ['How do I translate a result in another language?',
        `Open it and let Chrome translate it: right-click anywhere on the page and choose “Translate to English”, or click the translate icon on the right of the address bar. To go back to the original, use the same icon. It’s handy with the ${EN} extension’s research mode, which includes sources in English, Spanish and Portuguese.`],
      ['Does it have a dyslexia-friendly font?',
        `Yes. Inside “Focus mode”, the ${EN} extension includes the OpenDyslexic font, designed so letters are harder to mix up or flip. It ships inside the extension, nothing is downloaded, and you turn it on or off with a checkbox in the options.`],
      ['What about reading an article without distractions on any site?',
        `The ${EN} extension only works on Google, so it doesn’t have to ask to read all your sites. But your browser already does this for free. <strong>Chrome:</strong> right-click an article → “Open in reading mode”, or menu ⋮ → More tools → Reading mode. It opens on the side with the font, size and colors you like, and it can even read aloud. <strong>Brave:</strong> has “Speedreader”, the icon that shows up in the address bar when you open an article.`],
      ['Does it work alongside Unpaywall?',
        `Yes, and they go together well. The ${EN} extension’s research mode leaves only results from trusted sources, such as scientific journals and academic repositories. When you open a paywalled article, <a href="${UNP}">Unpaywall</a> checks whether a free, legal copy exists (for example, one the author posted at their university) and shows it with a green tab on the side. Unpaywall is a free extension from another organization, not ours, and neither shares data with the other.`],
      ['What other extension goes well with research mode?',
        `<a href="${ZOT}">Zotero Connector</a>, free and open source (not ours either). When you find a good article with the ${EN} extension’s research mode, Zotero saves it in one click along with its citation data, and later builds your bibliography in APA, MLA or another style. It works with the free Zotero app or a zotero.org account.`]
    ] },
    { title: 'Usage, privacy and compatibility', items: [
      ['Is the Search Without AI extension free?',
        `Yes, the ${EN} extension is 100% free: no premium version, no locked features and no ads. Donations are optional.`],
      ['Does it collect my data or my searches?',
        `No. The ${EN} extension doesn’t collect, send or sell any data, makes no network requests and has no analytics. It only reads the Google results page in your browser to hide what you chose.`],
      ['Why does Chrome say “Proceed with caution” when I install it?',
        `It’s a notice Chrome shows for extensions from new developers, and only to people who have “Enhanced Safe Browsing” turned on. It doesn’t mean something is wrong with the ${EN} extension: Chrome treats a publisher as trusted after a few months of following the Chrome Web Store policies, and then the notice goes away. The extension passed the store’s review, collects no data, and its code is public on <a href="${CODE}">GitHub</a> for anyone to check. To install it, continue with the installation. Chrome then asks for permission to read and change your data on www.google.com: that’s what it needs to hide blocks on the results page, and it doesn’t access any other site.`],
      ['Can I see what was hidden or pause the extension?',
        `Yes. With the ${EN} extension, a small notice on the Google page says “N items hidden · Show” and lets you see what was hidden, outlined with a dashed border. The switch in the toolbar icon pauses everything instantly without losing your settings.`],
      ['Are my settings saved across my computers?',
        `If you use Chrome sync, the ${EN} extension’s options and blocked sites are saved to your account and show up on your other computers. You can also export them to a file and import them in another browser.`],
      ['Does it work with my country’s Google?',
        `Yes. The ${EN} extension works on more than 40 Google domains, such as google.com, google.co.uk, google.ca, google.com.au, google.es and google.com.mx, with Google in English, Spanish or Portuguese.`],
      ['Does it work in Edge, Brave or Opera?',
        `Those browsers are based on Chrome and accept its extensions, so the ${EN} extension should work, although it’s tested in Chrome. It only acts when you search on Google.`],
      ['Does it work on my phone?',
        `No. Chrome for Android and iPhone doesn’t support extensions, so the ${EN} extension works only in desktop Chrome.`],
      ['What happens if Google changes its page?',
        `Google changes its page often. The ${EN} extension is reviewed every month and updated when needed. If something stops being hidden, you can <a href="${REPORT}">report it</a> with the “Report a problem” link in the options.`],
      ['How is Search Without AI different from other extensions?',
        `The ${EN} extension is Spanish-first, it doesn’t just remove AI (ads, shopping and other sections too), it lets you choose what to hide one by one, it includes a blocked-sites list, it tracks nothing and its code is public on GitHub.`]
    ] }
  ]
};

const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const indent = (s, n) => s.split('\n').map((l) => (l ? ' '.repeat(n) + l : l)).join('\n');

function visible(groups) {
  return groups.map((g) => [
    `<h3>${g.title}</h3>`,
    ...g.items.map(([q, a]) => `<details>\n  <summary>${q}</summary>\n  <p>${a}</p>\n</details>`)
  ].join('\n')).join('\n');
}

function jsonld(groups) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: groups.flatMap((g) => g.items.map(([q, a]) => ({
      '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plain(a) }
    })))
  };
  return JSON.stringify(data, null, 2);
}

for (const [lang, file] of [['es', 'site/index.html'], ['en', 'site/en/index.html'], ['pt', 'site/pt/index.html']]) {
  const path = join(ROOT, file);
  let html = readFileSync(path, 'utf8');
  const groups = FAQ[lang];
  const vis = /(<!-- FAQ:INICIO -->)[\s\S]*?(\s*<!-- FAQ:FIN -->)/;
  const ld = /(<script type="application\/ld\+json" id="faq-jsonld">)[\s\S]*?(<\/script>)/;
  if (!vis.test(html) || !ld.test(html)) throw new Error(`${file}: faltan los marcadores de preguntas frecuentes`);
  html = html.replace(vis, (_, a, b) => `${a}\n${indent(visible(groups), 8)}${b}`);
  html = html.replace(ld, (_, a, b) => `${a}\n${indent(jsonld(groups), 2)}\n  ${b}`);
  writeFileSync(path, html);
  const n = groups.reduce((s, g) => s + g.items.length, 0);
  console.log(`${file}: ${n} preguntas en ${groups.length} grupos`);
}
