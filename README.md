# ⚔️ Dungeon Escape

> Um Game 2D de dungeon crawl para navegador — 100% vanilla, zero dependências.
> Refinamento dos prompts feito pelo Opus 4.7

Theron, um herói sem memória, está preso em uma dungeon de 4 andares. Explore, lute, encontre loot e derrote os chefões para escapar — ou morra tentando. **Permadeath ativado.**

---

## 📦 Versões

- **Diretório Codex**: Criado no Codex utilizando modelo GPT 4.5.
- **Diretório Qwen**: Criado no VS Code com Plugin Cline utilizando modelo Qwen3.6-27B-Q4 executando localmente.

---

## 🎮 Sobre o Jogo

- **4 andares** gerados proceduralmente (60×60 tiles)
- **Combate por turnos** com habilidades, poções e fugas
- **Inventário** com equipamentos, consumíveis e itens-chave
- **12 inimigos comuns** + **12 inimigos elite** + **4 chefões** (um por andar)
- **Sistema de dificuldade**: Fácil, Normal, Difícil
- **Fog of war** com minimapa
- **Santuários** para salvar, restaurar HP/MP e respawnear inimigos
- **Dev mode** interno para testes (Ctrl+Alt+D+V)

---

## 🛠️ Tech Stack

| Camada | Tecnologia |
|--------|-----------|
| Estrutura | HTML5 |
| Estilo | CSS3 (CSS custom properties para tema) |
| Lógica | JavaScript ES2020+ (puro, sem frameworks) |
| Renderização | `<canvas>` 2D |
| Persistência | `localStorage` |
| Fonte | Google Fonts (Press Start 2P) |

**Zero dependências externas.** Sem npm, sem Webpack, sem Vite, sem backend.

---

## 📦 Instalação

**Nada para instalar.** O jogo roda em qualquer navegador moderno (Chrome, Firefox, Safari, Edge).

---

## ▶️ Como Rodar

Abra `index.html` diretamente no navegador. Funciona, mas ES modules podem ter problemas de CORS em alguns navegadores.

---

## 🎮 Controles

### Exploração

| Tecla | Ação |
|-------|------|
| `WASD` / `Setas` | Mover |
| `Espaço` / `Enter` | Interagir (santuário, baús, NPCs) |
| `I` | Inventário |
| `Esc` / `P` | Pausa |

### Batalha

| Tecla | Ação |
|-------|------|
| `1` | Atacar |
| `2` | Habilidade |
| `3` | Item |
| `4` | Fugir |
| `V` | Voltar (submenu) |

### Inventário

| Tecla | Ação |
|-------|------|
| `I` / `Esc` | Fechar |
| `D` | Descartar item hoverado |
| **Drag & Drop** | Arrastar item fora da grid = descartar (com confirmação) |

---

## ⚙️ Recursos

### Dificuldade

| Modo | XP | Dano | Recebido | Inimigos |
|------|----|------|----------|----------|
| Fácil | +25% | +15% | -25% | Normal |
| Normal | 1.0x | 1.0x | 1.0x | Normal |
| Difícil | -65% | -25% | +50% | +20% |

### Dev Mode (Ctrl+Alt+D+V no title screen)

- Save isolado (não afeta saves normais)
- Dano ×3 recebido, ÷3 dado (mínimo 1)
- XP e ouro ×3
- Todas as skills desbloqueadas desde nível 1
- Permite pular bosses e subir andares
- Mapa 100% revelado (sem fog of war)
- Debug console (F1), export JSON (F2), regenerar andar (F3)

### Sistema de Save

- **Normal:** `dungeon_escape_save_v1`
- **Dev:** `dungeon_escape_dev_save_v1` (isolado)
- Auto-save em santuários  em  mudança de andar
- Permadeath: morte apaga o save permanentemente

---

## 🎨 Sprites

Os sprites de inimigos e herói são definidos como **pixel art inline** em JavaScript, usando uma palette de 32 cores. Inimigos comuns: 16×16. Bosses: 32×32.

