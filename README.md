# Magna Carta Tattoo — Official Website & Digital Monograph

Website oficial de alta fidelidade artística do estúdio **Magna Carta Tattoo**, localizado no Passeio dos Cruzados, Parque das Nações, Lisboa.

---

## 🏛️ Sobre o Projeto

Design inspirado em monografias de arte suíças, alta-relojoaria e ateliers europeus privados, baseado no novo design system refinado:
- **Branding:** Magna Carta Tattoo
- **Estética:** Tipografia editorial (*Bodoni Moda* / *Playfair Display* e *Inter*), geometria de ângulo reto (zero radius), linhas finas de bronze e paleta carvão/marfim.
- **Multilingue (i18n):** PT, EN (UK), ES, FR com seletor compacto dropdown.
- **Modos de Visualização:** Modo Escuro (*Atelier Noir*) e Modo Claro (*Monografia Ivoire*), alternáveis com ícone minimalista de Sol ☀️ e Lua 🌙.
- **Dossiê dos 5 Artistas Residentes:** Suarez (Fundador), Cat, Patrícia, Marta e Ferraz — com fotografias reais de ação no estúdio, manifesto estético, ficha técnica cirúrgica e galeria de portfólio.
- **Zona de Destaque Dinâmica:** Módulo para Guest Artists internacionais em residência e presenças em convenções.
- **O Protocolo do Estúdio:** Os 4 passos de rigor e segurança (Triagem Anatómica, Desenho Exclusivo, Execução & Biosegurança Hospitalar, Kit de Cura & Auditoria).
- **Proteção de Pré-Visualização Privada:** Ecrã de entrada com password para testes confidenciais com o cliente na VPS.

---

## 🔒 Acesso de Pré-Visualização Privada

Para testes na VPS e apresentação prévia ao cliente (Suarez):
- **Password padrão:** `magnacarta2026` (ou `magna`)
- O acesso é gravado na sessão e não volta a pedir enquanto a janela estiver ativa.

---

## 📁 Estrutura de Ficheiros

```
PRJT MagnaCarta/
├── assets/
│   ├── images/
│   │   ├── artists/          # Fotos reais dos 5 residentes (suarez, cat, patricia, marta, ferraz)
│   │   ├── portfolio/        # Imagens de alta resolução e capturas do Stitch
│   │   └── studio/           # Atmosfera do estúdio
├── css/
│   └── styles.css            # Design System completo (Light / Dark mode, hairlines, zero radius)
├── data/
│   ├── artists.json          # Base de dados JSON dos artistas (API-Ready para o futuro Backoffice)
│   └── highlights.json       # Base de dados JSON dos destaques / convidados
├── locales/
│   ├── pt.json               # Dicionário Português
│   ├── en.json               # Dicionário Inglês
│   ├── es.json               # Dicionário Espanhol
│   └── fr.json               # Dicionário Francês
├── js/
│   ├── theme.js              # Gestor de tema Claro / Escuro (Sol / Lua)
│   ├── i18n.js               # Motor de tradução dinâmica e dropdown
│   ├── preview-auth.js       # Ecrã de password confidencial
│   ├── fallback-data.js      # Dados de contingência para execução offline / file://
│   ├── fallback-i18n.js      # Contingência de idiomas
│   └── app.js                # Lógica principal, dossiês modais e formulário
├── index.html                # Landing Page Principal
├── artists.html              # Página dedicada do Coletivo Residente
├── contact.html              # Página de Contactos, Mapa e Formulário
├── Design stitch/            # Referências e arquivos originais exportados do Stitch
└── _legacy_backup/           # Backup dos ficheiros antigos (Novembro 2025)
```

---

## 🚀 Como Executar Localmente

### Opção 1: Servidor Local (Recomendado)
```bash
# Com Python 3
python -m http.server 8000
# Abrir http://localhost:8000
```

### Opção 2: Abertura Direta
Basta abrir o ficheiro `index.html` em qualquer navegador (totalmente suportado graças aos fallbacks embutidos).

---

## 📍 Localização & Horários Reais

**Magna Carta Tattoo**  
Passeio dos Cruzados, Loja 8C (ou n.º 11)  
Parque das Nações, 1990-070 Lisboa, Portugal  
*(A 5 min. da Estação do Oriente e C.C. Vasco da Gama)*

**Horário:**  
Terça a Sábado: 10:00 — 18:00  
Domingo e Segunda: Fechado (Sessões Privadas)

**Redes:**  
Instagram: [@magnacartatattoo](https://www.instagram.com/magnacartatattoo/)  
Instagram do Fundador: [@suarez.tattoos](https://www.instagram.com/suarez.tattoos/)
