# Aero

Um site simples, em tela cheia, para mostrar fotos (e alguns vídeos) de animais, frutas, legumes e veículos para uma criança pequena — feito para usar no celular, na cama, sem distrações.

## Como usar

1. Abra o site no celular.
2. **Instale como app** (é isso que dá tela cheia de verdade):
   - **iPhone (Safari):** Compartilhar ⬆️ → *Adicionar à Tela de Início*. Abra sempre pelo ícone.
   - **Android (Chrome/Firefox):** menu ⋮ → *Instalar app* / *Adicionar à tela inicial*.
3. Toque em **Começar** e escolha uma categoria.

Na tela da foto:

- **Tocar na foto** → o nome é falado em voz alta (com um som, tipo "Au au!") e a foto pula.
- **Arrastar para o lado** ou usar as setas ‹ › → próxima / anterior.
- **▶ vermelho** → vídeo daquele animal.
- **🏠** → precisa **segurar 1 segundo** para voltar ao menu (assim a criança não sai sem querer).

Na tela inicial há a opção **Modo noite** (tela mais escura e quente) e para ligar/desligar a voz.

### Para a criança não sair do app

- **iPhone:** *Acesso Guiado* — Ajustes → Acessibilidade → Acesso Guiado. Com o app aberto, clique 3× no botão lateral.
- **Android:** *Fixar app* — Configurações → Segurança → Fixar app; depois, em Recentes, toque no ícone do app → Fixar.

Depois do primeiro acesso, as fotos ficam guardadas no aparelho e o app funciona sem internet (os vídeos precisam de internet).

## Conteúdo

O conteúdo fica em [`content.json`](content.json). Para adicionar um item, inclua uma linha com `id`, `name` (nome em português), `say` (o que a voz fala depois do nome) e `wiki` (título do artigo na Wikipedia em inglês, de onde vem a foto) e rode:

```sh
python3 tools/fetch_images.py <id>      # baixa a foto e atualiza credits.json
```

Fotos e vídeos são do [Wikimedia Commons](https://commons.wikimedia.org/), sob licenças livres — veja [créditos](credits.html).

## Rodando localmente

```sh
python3 -m http.server 8000
```
