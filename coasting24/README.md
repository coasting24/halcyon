# Coasting24 für Halcyon

Eigene Ergänzungen zu Halcyon, getrennt vom Original-Code, damit der Fork sich weiter mit `M1ck0/halcyon` abgleichen lässt.

| Ordner | Inhalt |
| --- | --- |
| `translations/de.json` | Vollständige deutsche Übersetzung aller Kartentexte |
| `themes/` | Glas-Themes im GlassHome-Stil: Teal, Sage, Lavender, Amber, Blue |
| `www/coasting24-cards.js` | Zwei eigene Karten: Begrüßung und Wetter im Coasting24-Look. Die Karten von Halcyon bleiben unverändert |
| `www/halcyon-coasting-bg.js` | Modul für das, was ein Theme allein nicht kann: Hintergrundbild, Wetterband, Wettersymbole, Feinschliff einzelner Karten und den Filter auf allen Raum-Tabs |

## Deutsche Übersetzung

`translations/de.json` nach `<config>/halcyon/translations/de.json` kopieren und die Seite neu laden. Halcyon liest die Datei für alle, deren HA-Profil auf Deutsch steht. Stand: alle 1779 Texte von Halcyon 1.15.0, einschließlich Theme-Editor. Ältere Versionen ignorieren Texte, die sie nicht kennen.

## Eigene Karten

`www/coasting24-cards.js` nach `<config>/www/` kopieren und unter Einstellungen > Dashboards > Ressourcen als JavaScript-Modul eintragen: `/local/coasting24-cards.js?v=6`. Danach stehen beide Karten in „Karte hinzufügen“.

| Karte | Unterschied zu Halcyon |
| --- | --- |
| `custom:coasting24-welcome-card` | Glasrand wie bei den übrigen Karten, hellerer Himmel, quadratisches Cover |
| `custom:coasting24-weather-card` | Ohne Kasten, der Wetterfilm läuft als Band hinter dem Dashboard, gezeichnete Wettersymbole, auch im Popup |

Bei der Begrüßung kommt `only_active: true` dazu: Fenster, Alarm, Schlösser oder Personen erscheinen nur, wenn etwas offen, scharf oder jemand da ist. Messwerte wie Temperaturen stehen immer da. Es wird nur eine Reihe gezeigt, Wichtiges also nach vorn. In Halcyons eigenem Zuhause-Dashboard geht die Karte über `cards: welcome: type: custom:coasting24-welcome-card`.

Beide nehmen dieselben Optionen wie `halcyon-welcome-card` und `halcyon-weather-card`. Bei der Wetterkarte kommt `band: false` dazu: dann bleibt der Film in der Karte. Bei mehreren Wetterkarten auf einer Seite bekommt die erste den Film. Der Film passt sich dem Modus an: im hellen aufgehellt mit dunkler Schrift und blaugrauen Wolken, im dunklen abgedunkelt mit heller Schrift. Nachtfilme bleiben auch im hellen Modus dunkel, solange die Karte oben auf der Seite liegt. Halcyon muss installiert sein, das zusätzliche Modul brauchen die Karten nicht.

## Themes

1. Beide Dateien aus `themes/` in den Theme-Ordner von Home Assistant legen und die Themes neu laden.
2. Optional das Modul einbinden, und zwar früh über `configuration.yaml`, sonst blitzt beim Laden kurz der Standard-Look auf. Ohne Modul bleiben Farben, Glas, Begrüßung und Vorhersage wie im Theme, es fehlen Hintergrundbild, Wetterband und eigene Wettersymbole:

   ```yaml
   frontend:
     themes: !include_dir_merge_named themes/
     extra_module_url:
       - /local/halcyon-coasting-bg.js?v=1
   ```

   `www/halcyon-coasting-bg.js` nach `<config>/www/` kopieren und HA neu starten. Nach jeder Änderung am Modul die Zahl hinter `?v=` erhöhen.
3. Im Theme-Menü von Halcyon erscheinen die Varianten als Farbkacheln, zum Beispiel „Teal by Coasting24“. Den Zusatz bildet Halcyon aus `halcyon-author`.

Die Themes erwarten Hintergrundbilder unter `/local/halcyon-bg.webp` und `/local/halcyon-bg-<farbe>.webp` (sage, lavender, amber, blue). Die Bilder liegen nicht im Repo; ohne sie bleibt der Verlauf ohne Foto.

Schalter in den Themes:

- `coasting24: "on"`: schaltet das Modul für dieses Theme ein. Andere Themes bleiben unberührt.
- `coasting24-wxband: "on"`: der Wetterfilm läuft als breites Band hinter dem Dashboard, die Wetterkarte wird durchsichtig.
- `coasting24-wxicons: "on"`: gezeichnete Wettersymbole statt der einfarbigen.

## Filter auf allen Raum-Tabs der Geräte-Karte

Das Modul versteht in der Geräte-Karte die Option `all_rooms: true` pro Eintrag. Ein solcher Eintrag erscheint auf jedem Raum-Tab: immer vor den Geräten des Tabs, damit er nicht unter die Zeilenbegrenzung fällt. Die Reihenfolge der Tabs bleibt gleich.

So entsteht ein Schalter „Aktive“, der nur eingeschaltete Geräte zeigt (`input_boolean.nur_aktive_gerate` vorher als Helfer anlegen):

```yaml
type: custom:halcyon-devices-card
title: Geräte
style: compact
tabs: always
columns: 5
rows: 4
entities:
  - entity: input_boolean.nur_aktive_gerate
    name: Aktive
    icon: mdi:filter-variant
    all_rooms: true
  - entity: light.beispiel
    visibility:
      - condition: or
        conditions:
          - condition: state
            entity: input_boolean.nur_aktive_gerate
            state: "off"
          - condition: state
            entity: light.beispiel
            state_not: [off, unavailable, unknown, closed, docked, idle, paused]
css: >-
  ha-card { position: relative; }
  nav.tabs { anchor-name: --halcyon-tabs; max-width: calc(100% - 132px); overflow-x: auto; scrollbar-width: none; }
  ha-card:not(:has(nav.tabs)) label.sb { margin-right: 112px; }
  .tog.k-input_boolean { position: absolute; top: anchor(--halcyon-tabs top, 17px); margin: 4px 0 0 0; height: 40px; right: 21px; width: 100px; min-height: 0; padding: 0; border-radius: 999px; overflow: hidden; }
  .tog.k-input_boolean .bubble { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; border-radius: 999px; background: transparent; display: flex; align-items: center; justify-content: flex-start; padding: 0 0 0 14px; --mdc-icon-size: 18px; }
  .tog.k-input_boolean .tx { pointer-events: none; position: absolute; inset: 0; margin: 0; padding: 0 0 0 40px; display: flex; flex-direction: row; align-items: center; }
  .tog.k-input_boolean .tx b { font-size: 13px; white-space: nowrap; margin: 0; }
  .tog.k-input_boolean .tx small { display: none; }
  .head > .muted { display: none; }
```

Das CSS setzt den Schalter als Pille rechts neben die Raum-Tabs. Bei `style: large` sind die Kacheln anders aufgebaut, dort zusätzlich:

```css
.tog.k-input_boolean .dt { position: absolute; inset: 0; margin: 0; opacity: 1; }
.tog.k-input_boolean .bubble { pointer-events: none; }
.tog.k-input_boolean .sw { position: absolute; inset: 0; width: 100%; height: 100%; background: transparent; box-shadow: none; border-radius: 999px; }
.tog.k-input_boolean .sw i { display: none; }
.tog.k-input_boolean .dm { pointer-events: none; position: absolute; inset: 0; padding: 0 0 0 40px; justify-content: center; }
.tog.k-input_boolean .dn { font-size: 13px; margin: 0; }
.tog.k-input_boolean .ds { display: none; }
```

Getestet mit Halcyon 1.15.0 und Home Assistant 2026.12.
