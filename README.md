# Aero

🇧🇷 Português · 🇦🇹 [Deutsch](#-deutsch)

Um site simples, em tela cheia, para mostrar fotos (e alguns vídeos) de animais, frutas e legumes, objetos e cores para uma criança pequena — feito para usar no celular, na cama, sem distrações.

## Como usar

1. Abra o site no celular.
2. **Instale como app** (é isso que dá tela cheia de verdade):
   - **iPhone (Safari):** Compartilhar ⬆️ → *Adicionar à Tela de Início*. Abra sempre pelo ícone.
   - **Android (Chrome/Firefox):** menu ⋮ → *Instalar app* / *Adicionar à tela inicial*.
3. Toque em **Começar** e escolha uma categoria.

Na tela da foto:

- **Tocar na foto** → toca o som de verdade (latido, mugido, mar, floresta, relógio…) e a foto pula. Itens sem gravação fazem um "plim" suave. O app não usa a voz do celular.
- **Arrastar para o lado** ou usar as setas ‹ › (no celular em pé, ficam embaixo, fora da foto) → próxima / anterior.
- **▶ vermelho** → vídeo daquele animal.
- **🏠** → precisa **segurar 1 segundo** para voltar ao menu (assim a criança não sai sem querer).
- **🔊 / 🔇** → **segure 1 segundo** para desligar ou ligar o som (também na tela das categorias).

Na tela inicial há a opção **Modo noite** (tela mais escura e quente) e para ligar/desligar os sons.

### Para a criança não sair do app

- **iPhone:** *Acesso Guiado* — Ajustes → Acessibilidade → Acesso Guiado. Com o app aberto, clique 3× no botão lateral.
- **Android:** *Fixar app* — Configurações → Segurança → Fixar app; depois, em Recentes, toque no ícone do app → Fixar.

Depois do primeiro acesso, as fotos ficam guardadas no aparelho e o app funciona sem internet (os vídeos precisam de internet).

## Conteúdo

O conteúdo fica em [`content.json`](content.json). Todo o app existe em **português do Brasil** e **alemão austríaco** (na tela inicial: 🇧🇷, 🇦🇹 ou os dois). Para adicionar um item, inclua uma linha com `id`, `name` / `name_de` (nome em português / alemão austríaco), `sound_src` (opcional: arquivo de som no Commons, baixado com `python3 tools/fetch_sounds.py`) e `wiki` (título do artigo na Wikipedia em inglês, de onde vem a foto) e rode:

```sh
python3 tools/fetch_images.py <id>      # baixa a foto e atualiza credits.json
```

Fotos, sons e vídeos são do [Wikimedia Commons](https://commons.wikimedia.org/), sob licenças livres — veja [créditos](credits.html).

## Rodando localmente

```sh
python3 -m http.server 8000
```


---

## 🇦🇹 Deutsch

Eine einfache Vollbild-Website, um einem kleinen Kind Fotos (und ein paar Videos) von Tieren, Obst, Gemüse, Sachen und Farben zu zeigen — fürs Handy gemacht, zum Anschauen im Bett, ohne Ablenkung. Die ganze App gibt es auf **Portugiesisch (Brasilien)** und **Deutsch (Österreich)**; auf der Startseite wählt man 🇧🇷, 🇦🇹 oder beide (dann stehen die Namen in beiden Sprachen da).

### So geht's

1. Die Seite am Handy öffnen.
2. **Als App installieren** (nur so gibt es echten Vollbildmodus):
   - **iPhone (Safari):** Teilen ⬆️ → *Zum Home-Bildschirm*. Immer über das Symbol öffnen.
   - **Android (Chrome/Firefox):** Menü ⋮ → *App installieren* / *Zum Startbildschirm hinzufügen*.
3. **Los geht's** tippen und eine Kategorie wählen.

Beim Foto:

- **Aufs Foto tippen** → ein echtes Geräusch ertönt (Bellen, Muhen, Meer, Wald, Uhr …) und das Foto hüpft. Einträge ohne Aufnahme machen ein sanftes „Pling“. Die App verwendet keine Computerstimme.
- **Zur Seite wischen** oder die Pfeile ‹ › (am Handy hochkant unten, außerhalb des Fotos) → nächstes / voriges Bild.
- **Roter ▶-Knopf** → Video zu diesem Tier.
- **🏠** → **1 Sekunde gedrückt halten**, um zurück ins Menü zu kommen (damit das Kind nicht aus Versehen rauskommt).
- **🔊 / 🔇** → **1 Sekunde gedrückt halten**, um den Ton aus- oder einzuschalten (auch bei den Kategorien).

Auf der Startseite gibt es den **Nachtmodus** (dunkler, wärmerer Bildschirm) und einen Schalter für die Geräusche.

### Damit das Kind die App nicht verlassen kann

- **iPhone:** *Geführter Zugriff* — Einstellungen → Bedienungshilfen → Geführter Zugriff. In der App 3× die Seitentaste drücken.
- **Android:** *App anpinnen* — Einstellungen → Sicherheit → App anpinnen; dann in der Übersicht aufs App-Symbol tippen → Anpinnen.

Nach dem ersten Öffnen sind die Fotos am Handy gespeichert und die App funktioniert auch ohne Internet (Videos brauchen Internet).

### Inhalte

Die Inhalte stehen in [`content.json`](content.json). Jeder Eintrag hat `name` (Portugiesisch), `name_de` (österreichisches Deutsch: Paradeiser, Erdapfel, Kukuruz …). Neue Inhalte immer in beiden Sprachen eintragen. Fotos, Geräusche und Videos stammen von [Wikimedia Commons](https://commons.wikimedia.org/) unter freien Lizenzen — siehe [Bildnachweise](credits.html).
