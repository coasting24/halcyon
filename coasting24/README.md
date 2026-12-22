# Coasting24 für Halcyon

Eigene Ergänzungen zu Halcyon, getrennt vom Original-Code, damit der Fork sich weiter mit `M1ck0/halcyon` abgleichen lässt.

| Ordner | Inhalt |
| --- | --- |
| `translations/de.json` | Vollständige deutsche Übersetzung aller Kartentexte |
| `integration/de.json` | Deutscher Einrichtungs- und Optionsdialog der Integration |
| `themes/` | Glas-Themes im GlassHome-Stil: Teal, Sage, Lavender, Amber, Blue |
| `www/halcyon-coasting-bg.js` | Modul für Seitenhintergrund, Karten-Glas, Theme-Menü und den Filter auf allen Raum-Tabs |

## Deutsche Übersetzung

`translations/de.json` nach `<config>/halcyon/translations/de.json` kopieren und die Seite neu laden. Halcyon liest die Datei für alle, deren HA-Profil auf Deutsch steht.

`integration/de.json` nach `<config>/custom_components/halcyon/translations/de.json` kopieren und Home Assistant neu starten. Achtung: Jedes Halcyon-Update ersetzt diesen Ordner und löscht die Datei, danach erneut kopieren.

## Themes

1. Beide Dateien aus `themes/` in den Theme-Ordner von Home Assistant legen und die Themes neu laden.
2. Das Modul einbinden, und zwar früh über `configuration.yaml`, sonst blitzt beim Laden kurz der Standard-Look auf:

   ```yaml
   frontend:
     themes: !include_dir_merge_named themes/
     extra_module_url:
       - /local/halcyon-coasting-bg.js?v=1
   ```

   `www/halcyon-coasting-bg.js` nach `<config>/www/` kopieren und HA neu starten. Nach jeder Änderung am Modul die Zahl hinter `?v=` erhöhen.
3. Im Theme-Menü von Halcyon erscheinen die Varianten mit ihrem Farbnamen und darunter klein „Coasting24“.

Die Themes erwarten Hintergrundbilder unter `/local/halcyon-bg.webp` und `/local/halcyon-bg-<farbe>.webp` (sage, lavender, amber, blue). Die Bilder liegen nicht im Repo; ohne sie bleibt der Verlauf ohne Foto.

Schalter in den Themes:

- `coasting24: "on"`: schaltet das Modul für dieses Theme ein. Andere Themes bleiben unberührt.
- `coasting24-snow: "off"`: eine Schneehaube auf den Karten (Versuch, standardmäßig aus).

## Filter auf allen Raum-Tabs der Geräte-Karte

Das Modul versteht in der Geräte-Karte die Option `all_rooms: true` pro Eintrag. Ein solcher Eintrag erscheint auf jedem Raum-Tab: auf „Alle“ als erster, auf einem Raum als letzter, damit sich die Reihenfolge der Tabs nicht verschiebt.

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

Das CSS setzt den Schalter als Pille rechts neben die Raum-Tabs.

Getestet mit Halcyon 1.9.0 und Home Assistant 2026.12.
