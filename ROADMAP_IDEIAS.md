# Magna Carta Tattoo — Roadmap de Ideias

Ideias guardadas para implementar depois de concluídos os ajustes atuais do site.

---

## 1. Gerador de Vídeos "Papel → Pele" no Backoffice (`/admin`)

Ferramenta privada no Backoffice (só acessível à equipa autenticada) para criar vídeos animados com transição orgânica de qualquer par de imagens:

- **Upload de 2 fotos**: desenho original (ex.: Procreate, folha, carvão) + fotografia da tatuagem real.
- **Alinhamento visual interativo**: controlos simples de rotação, escala e posição (X/Y) com vista de sobreposição a 50% para encaixar o traço exatamente sobre a tatuagem.
- **Papel de atelier automático (opcional)**: limpeza suave do fundo branco + aplicação de textura de papel de algodão/washi em modo *multiply*, preservando o traço e as cores originais.
- **Exportação & Publicação**:
  - `4:5` (`1080×1350`, `.webm`) pronto para Instagram / WhatsApp / Reels.
  - `16:9` (`1920×1080`, `.webm`) panorâmico limpo (sem legendas embutidas) com fusão suave à esquerda para o Carrossel Hero do site — publicação direta em 1 clique.
  - Suporte opcional para juntar várias peças num **Reel sequencial**.
- **Limpeza da vista pública**: manter a experiência interativa em `webgl-morph-demo.html`, mas retirar os botões de exportação da versão pública para clientes.

---

## 2. Simulador / Try-On de Tatuagem na Pele (Backoffice `/admin`)

Ferramenta de consulta e pré-visualização para ajudar o cliente a imaginar como ficará a tatuagem antes da sessão:

- **Escolha da base anatómica**:
  - **Upload de foto real do cliente** (braço, antebraço, ombro, costas, peito, coxa, gémeo, etc.).
  - **Biblioteca de modelos pré-definidos** (braço, antebraço, costas, ombro, perna, peito) para testes rápidos em estúdio.
- **Upload do desenho** (PNG transparente ou fundo branco/claro).
- **Sobreposição realista na pele**:
  - Modo de mistura *multiply* (integra a tinta com a textura e sombras reais da pele).
  - Controlos de posição, escala, rotação, opacidade e ajuste ligeiro de curvatura/perspetiva.
  - Opcional: filtro suave de tom "cicatrizado" vs "tinta fresca" e comparação antes/depois.
- **Partilha**: guardar/descarregar a pré-visualização para enviar ao cliente ou anexar diretamente ao pedido de orçamento no Backoffice.
- *(Fase futura opcional)*: versão simplificada pública para os clientes experimentarem no próprio site e enviarem a simulação junto com o pedido de orçamento.

---

## 3. Caixa de Texto Livre & WYSIWYG no Editor do Carrossel (`/admin`)

Evolução do editor de enquadramento do Carrossel Inicial para substituir as 4 zonas fixas por uma experiência fiel ao ecrã final:

- **Caixa única arrastável e redimensionável**: poder arrastar a caixa da frase para qualquer ponto do ecrã e ajustar largura/altura com pegas nos cantos/bordas (independente para **Computador 16:9** e **Telemóvel 4:5**).
- **Pré-visualização 100% fiel (WYSIWYG)**: mostrar o texto exatamente como fica no site público — com quebra de linha real, escala exata da fonte e sombra de leitura aplicada na zona da caixa, em vez de espremer numa linha só.
- **Controlos completos de tipografia**:
  - **Alinhamento horizontal**: Esquerda, Centro, Direita, Justificado.
  - **Alinhamento vertical**: Cima, Centro, Baixo.
  - **Tipo de letra**: escolha entre as fontes do estúdio (Editorial *Cormorant Garamond*, Display *Cinzel*, Sans *Inter*, etc.) e tamanho.

---

## 4. Corrigir Largura / Overflow Horizontal no Telemóvel

- **Problema observado na captura de telemóvel (`magnacartatattoo.com`):** existe algum elemento na página mais largo que o ecrã do telemóvel, o que força o browser a fazer zoom out para mostrar o cabeçalho completo e deixa uma margem creme vazia à direita do carrossel e do texto "Sobre Nós".
- **A fazer:** identificar o elemento que ultrapassa `100vw` no mobile (header/nav, grid ou secção abaixo), garantir `max-width: 100%` / `overflow-x: clip` sem cortes e validar num ecrã `390×844`.
