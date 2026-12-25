# Changelog

What changed in each release. Halcyon needs Home Assistant 2026.6 or newer.

## Unreleased

### Added

- **More settings for a theme of your own:** the page behind the cards in the glass style (`halcyon-page`), the shade and the blurred cover behind a player (`halcyon-media-shade`, `halcyon-media-blur`), the shadow of mode buttons and the chosen room (`halcyon-button-shadow`) and the line around an offline tile (`halcyon-offline-line`). Themes that leave them out look as before. See [Make your own theme](docs/themes/your-own-theme.md#skies-photos-players-and-kinds-of-device).

## 1.15.0 (2026-12-25)

### Added

- **Canvas card: build a card from basic elements.** Shapes (circle, half circle, triangle, arc, star and more), progress as a bar, steps, ring, half circle or gauge, loaders and tables, next to text and lines. They take your colours, gradients and outlines, and can follow a device. See [Build a card from basic elements](docs/cards/canvas.md#build-a-card-from-basic-elements).
- **Fluid cards: a switch that lets a card change its layout with its size.** On the Canvas card, a button in a tall space puts its icon above its name, a slider stands up and a forecast becomes a list, for the whole card or for one piece. The Media, Modes, Security, Weather and seven other cards stand up when they are narrow. It is `fluid: true`. It is on for new Canvas cards, and cards you already have stay as they are. See [Cards that change with their size](docs/cards/canvas.md#cards-that-change-with-their-size) and [Fluid cards](docs/cards/shared-options.md#fluid-cards).
- **Canvas card: text sizes and colours for a Device panel piece**, such as the target temperature, and **Take it apart** to turn that one into pieces you can each change. See [Take a device panel apart](docs/cards/canvas.md#take-a-device-panel-apart).
- **Canvas card: a text can show the value of any device.** Select **Add a value** on a Text element, pick a device or sensor, and choose its state, a detail, its name or when it last changed. In YAML it is `{sensor.x}`, `{climate.x.temperature}` or `{sensor.x:1}` for decimals. See [Text with the values of your devices](docs/cards/canvas.md#text-with-the-values-of-your-devices).
- **Canvas card: weather that moves.** Rain, snow, clouds, sun, stars, lightning and fog over a photo or a colour, which follow your weather or show what you pick. See [Moving weather](docs/cards/canvas.md#moving-weather).
- **Canvas card: put anything of yours on it.** Drop or paste a picture, a GIF, a video or a drawing from Figma on the card in the editor. An address can hold a device, so each state shows its own file. See [Your own file](docs/cards/canvas.md#your-own-file).
- **Canvas card: the weather on video.** Real footage of the weather now behind your own pieces. An empty card offers a whole one, **The weather, on video**. See [The weather on video](docs/cards/canvas.md#the-weather-on-video).
- **Canvas card: any piece can change with a device.** Another colour, text, picture, drawing, icon or movement while a door is open, it rains or a number is above another, and **Try it** shows it in the editor. See [Pieces that change with a device](docs/cards/canvas.md#pieces-that-change-with-a-device).
- **Canvas card: any piece can move.** Spin, swing, float, slide, pulse, shake or blink, always or only while its device is on. See [Pieces that move](docs/cards/canvas.md#pieces-that-move).
- **Canvas card: pieces up to the card's edges, and a forecast in rows with icons in colour.** `edges: true` on a shape, picture, file of yours or moving weather, and `layout: rows` and `icons: color` on a Weather piece.
- **Canvas card editor: show a piece only while a device says something**, such as rainy or pouring. See [Show a piece only sometimes](docs/cards/canvas.md#show-a-piece-only-sometimes).
- **Canvas card editor: pick a device's values instead of typing them.** Progress, Reading, Callout, Graph and Ring list the device's details and its other sensors with what each one says now, and the numbers for empty, full and goal come from the device too. See [Progress](docs/cards/canvas.md#progress).
- **Canvas card editor: a menu for every piece.** Right-click a piece, or select its three dots, to change it into another kind, pick all of its kind and more. See [The menu of a piece](docs/canvas-editor/README.md#turn-it-into-something-else).
- **Canvas card editor: write right on the card.** Double-click a text or a name, or press Enter.
- **Canvas card editor: copy a look, and change several pieces at once.** Give one piece's colours, corners and text to others, or use the new **Look** tab with several pieces picked.
- **Canvas card editor: find anything, and save your own pieces.** One search for pieces and devices, and **Saved** keeps pieces you made for your other cards. See [Save pieces to use again](docs/canvas-editor/README.md#save-pieces-to-use-again).
- **Canvas card editor: try the card without leaving the editor.** See [Try the card while you edit](docs/canvas-editor/README.md#try-it).
- **Canvas card editor: ten styles for the whole card**, and the colours you already used wherever you pick a colour. See [A style in one tap](docs/canvas-editor/README.md#pick-a-style).
- **Docs: the Canvas editor, shown in short clips.** A page of its own, with a numbered picture of the editor and a clip for each thing it can do. See [The Canvas editor](docs/canvas-editor/README.md).
- **Docs: seven Canvas cards to copy, with a video.** See [Canvas cards to copy](docs/canvas-showcase/README.md).
- **Canvas card: Step up or down as a tap**, to make your own plus and minus for a temperature, brightness, volume or number. See [Buttons that go up or down](docs/cards/canvas.md#buttons-that-go-up-or-down).
- **Canvas card: finer text settings.** An exact weight, space between letters, and the size of the small text.
- **Canvas card: place pieces freely.** Choose **Free** at the top of the editor and pieces go exactly where you drop them, also on top of each other, with soft lines when edges meet and a handle to turn a piece. The arrangement keeps its shape at every width. In YAML it is `layout: free`. **Grid** works as before and stays the default. See [Place pieces freely](docs/cards/canvas.md#place-pieces-freely).
- **Canvas card editor: several pieces at once, and groups.** Drag a box around pieces or hold Shift to pick several, then move, resize, copy, lock or remove them together, line up their edges or give them the same space and size. Groups stay together. See [Several pieces at once](docs/canvas-editor/README.md#line-up-several-pieces).
- **Canvas card editor: rows, columns and grids that keep in line.** With **Free**, give a few pieces a layout and they make room by themselves when you reorder, resize, add or remove one. See [Rows, columns and grids](docs/cards/canvas.md#rows-columns-and-grids-that-keep-in-line).
- **Canvas card editor: zoom, copy and paste, and exact places.** Zoom with Ctrl and the scroll wheel, move around with Space, copy pieces from one card to another, drag a copy with Alt, type a piece's place and size, and change what lies on top by dragging in the list.
- **Canvas card editor: faster and more fluid.** Moving, resizing or turning a piece no longer draws the whole card again, so letting go of one, the arrow keys and Undo stay smooth on a busy card. Zoom glides, a piece eases onto a line instead of jumping, the outline where it lands slides along, and with **Free** the card grows as you drag a piece below it.
- **Canvas card editor: a question before going from Free back to Grid**, as that takes your free arrangement apart. It doesn't ask when nothing would change.
- **Canvas card editor: outlines sit exactly on the pieces** on the grid, also in a theme with tighter spacing.
- **Canvas card editor: rooms of a home map make room for each other** on the grid. Make one larger and its neighbour gets smaller, or move one onto another and they trade places.
- **Canvas card editor: a piece's outline follows its own corners**, and opening a device list no longer makes the settings scroll sideways.
- **Diagram card: a tap on a device shows what is known about it.** A device from a list opens a window with its status, uptime or when it was last seen, IP and MAC address, host name and maker, and an **Open** button when it has a page. `url: "http://{ip}"` in `items_from` gives every device the address of its own page, and `details: true` on the card does the same for services such as Pi-hole, with **More about it** for their entity. See [What a tap shows](docs/cards/diagram.md#what-a-tap-shows).
- **Diagram card: when an away device was last seen.** With `uptime: true`, a device in a list from an entity that is offline shows "Seen 3 h ago" from its `seen`, `last_seen` or `last_online` time. A list entry's state can also be called `on`. See [How long it has been up](docs/cards/diagram.md#how-long-it-has-been-up).
- **Diagram card: how long each device has been up.** `uptime: true` puts "Up 3 d 4 h" under every box and item whose device is up. A box or item can take its own sensor (a time it started or a number of seconds, such as the router's uptime), count from when its own entity turned on, or read it from a list from an entity (`uptime_key`). A device that is off or down, or that has no real uptime to read, shows none. See [How long it has been up](docs/cards/diagram.md#how-long-it-has-been-up).

### Changed

- **Canvas card editor: dragging is smoother.** A piece follows the pointer without the card being drawn again on every step, the others slide out of the way, also while you drag a new piece in, and the view scrolls when you reach its edge. Undo and redo slide pieces back to their places. With reduced motion on, nothing slides. The whole card's **Size** tab is now called **Layout**.

### Fixed

- **Canvas card: a free card looks the same on the dashboard, in the preview and in the editor.** Text with its own size, corners, borders and bars kept their pixels while the rest of the card grew or shrank, so a big number was cut off on a narrow card and tiny on a wide one. See [Place pieces freely](docs/cards/canvas.md#place-pieces-freely).
- **Canvas card: an album cover works as your own file.** `src: "{media_player.den.entity_picture}"` stayed empty.
- **Canvas card: the small text of a Weather piece follows your colour**, so it can be read on a photo.
- **Canvas card editor: a photo up to the card's edges stays there** while you drag a new piece onto a free card.
- **Canvas card: words stay readable on a background colour of your own**, in light and dark themes, and so do the icons of devices that are off and the number on a slider over a dark gradient.
- **Canvas card editor: space between fields that touched**, such as those under Visibility, and a camera is no longer offered as a reading to compare.
- **Canvas card: a forecast shows right away.** A Weather piece could say "No forecast yet" until its weather entity next changed.
- **Diagram card canvas: the dots on the bar between tiles move away from the box.** On the line that joins a row or column of tiles, the dots all ran one way along it, so some seemed to flow towards the box. They now run out from where the box's own line meets the bar, to both ends.

## 1.14.2 (2026-12-24)

### Fixed

- **Card editor preview: the screen size buttons work again.** When you added or edited a card, the Mobile, Tablet, Desktop and Wide buttons above the preview did nothing (the browser console showed "store is not defined"), so the preview stayed at one size. Your choice is now applied and remembered, as before 1.12.0.
- **Canvas card editor: no sideways scroll in the left column.** With a wide font, as in the Mission and Dot themes, the piece buttons under **Add to the card** were wider than the column and it scrolled sideways. The column is a little wider and the buttons now fit in every theme, light and dark.
- **Adaptive card editor: the Pi-hole blocks were missing from the Blocks list.** With a Pi-hole as the device, the list now offers the ad blocking blocks (status, numbers, queries by hour, top lists, busiest devices, answers and lookups) with names, and keeps the ones a card already has. They are listed on the Blocks page.

## 1.14.1 (2026-12-24)

### Fixed

- **Energy distribution card: the ring around Home is whole again.** With Halcyon's look on, Home Assistant's own energy distribution card, on the Energy page and on dashboards, drew the coloured ring around Home shifted and cut off, and the flow lines didn't meet the circles. Both sit where they should now.

## 1.14.0 (2026-12-24)

### Documentation

- **What Halcyon reads, stores and sends.** A new page in Reference says how the ad blocking cards get Pi-hole's top lists (they reuse the address and app password the Pi-hole integration already has, read only, to your own Pi-hole), what Halcyon keeps in Home Assistant's storage, what it can send to your phone, the few sites a card can ask, and that any custom integration can read the logins Home Assistant has saved. SECURITY.md and the ad blocking setups link to it.

### Added

- **Canvas card: a Timeline piece.** A row for each day with a 24 hour track, and every stretch of time something was on drawn from its start to its end: a fast, the heating, a charger, a night's sleep. One that crosses midnight carries on in the next row, and the one running is striped. It reads the history of a switch or a template of your own, can colour each bar by the stage it reached, and shows the average and the longest. See [A timeline of stretches of time](docs/cards/canvas.md#a-timeline-of-stretches-of-time).
- **The card editor tells you what a card reads or asks.** Under **What this card needs**, a **Good to know** line appears when an Adaptive or Page card uses Pi-hole's top lists (read from your Pi-hole with the login the Pi-hole integration saved) and when a Media, Welcome or Adaptive card has poster lookup on (titles go to TVmaze, Wikipedia, Wikidata and MetaHub). Each links to what it reads.

### Fixed

- **The bottom bar on phones stays when "Style Home Assistant's own pages" is off.** That option took the bar away too, though it belongs to your dashboard. Now it stays, both the bar of `phone_nav` and the tabs with icons, while Home Assistant's own pages go back to their normal look. See [Turn off the page styling for everyone](docs/reference/integration-options.md#turn-off-the-page-styling-for-everyone).

## 1.13.2 (2026-12-24)

### Fixed

- **Update pop-up: release notes showed `[object Object]`.** Newer Home Assistant sends the release notes together with warnings about the update. Halcyon now shows the notes, with any warning in front of them.

## 1.13.1 (2026-12-24)

### Added

- **Arrange my home on any dashboard.** It was only on the two ready-made dashboards. Now each person can also move, hide and pin things on a dashboard built card by card, or made by the setup wizard: press the palette button, then **More settings**, **Arrange my home**. On a page with sections you move and hide whole sections, or press one to move and hide its cards. Each page has its own arrangement, saved on the person's account. The dashboard itself isn't changed, and edit mode always shows the real page. See [Arrange my home](docs/dashboards/arrange-my-home.md#on-a-dashboard-you-built-yourself).
- **Shutters card.** All the shutters, blinds or curtains of a room on one card in the look of the Climate card: a dial that shows how far open they are, up, stop and down for all of them, Open, Shade and Close, and a row for each one. `dial: ticks` gives it the ring of ticks, `list: false` keeps the rows behind a tap on the name, and an open door in `windows` can keep its shutter up. See [Shutters card](docs/cards/shutters.md).
- **Modes card: icons that follow a state.** A button can show a small icon that says whether something else is on, such as the automation a script turns on and off: `indicator: automation.night_lights`. It is a tick while on and an empty circle while off, or your own with `indicator_icon` and `indicator_icon_off`. `icon_on` changes the button's own icon while it is on. All of them, and the plain `icon`, can now be picked in the visual editor under **Icons**, for each button and for each option of a dropdown. See [Icons](docs/cards/modes.md#icons-and-a-small-icon-that-shows-whether-something-is-on).

### Fixed

- **Room card: the shutters line counts right with a mix of shutters.** One that is offline counted as open, and one that can't tell its position was left out of the average. Offline ones are left out now, and one without a position counts as 0% while closed and 100% while open.

## 1.13.0 (2026-12-24)

### Added

- **To-do card.** A to-do list or a shopping list from Home Assistant on your dashboard: tap an item to tick it off, type to add one, and find the done ones behind a tap, with **Remove done items** to clear them out. An item ticked by mistake stays in its place for a moment, so the same tap undoes it. Due dates show under an item, and an overdue one turns amber; `sort: name` or `sort: due` changes the order. It works with every list Home Assistant has, and a to-do list tapped on another card opens the same way in the pop-up. See [To-do card](docs/cards/todo.md).
- **Scrollbars, if you want them.** Halcyon hides every scrollbar. A new option, **Show scrollbars**, brings them back as slim bars in the theme's colours on pages, lists and pop-ups. Find it under **Configure** on the Halcyon integration. It is off unless you turn it on, so nothing changes by itself. See [Show or hide scrollbars](docs/reference/integration-options.md#show-or-hide-scrollbars).

### Changed

- **A smaller download over HTTPS.** Halcyon now keeps a second, smaller copy of each script and of the style sheet, packed with brotli, for the browsers that ask for it. They do over HTTPS, so through Home Assistant Cloud or your own `https://` address a page downloads about 260 KB the first time instead of 340 KB. That is what 1.9.0 weighed, before the cards that came since. Over plain `http://` at home nothing changes. See [Performance](docs/reference/performance.md#what-gets-downloaded).
- **More of the cards can be in your language.** More than 400 English phrases were written into the Energy page, the Network card and the Adaptive card's device panels (thermostats, fans, covers, the vacuum, the TV remote, ad blocking, a device's energy), with a few on the Favourites and Remote cards. They are in the language file now, so your own file in `halcyon/translations` can change them. The names of modes, such as "Quiet" and "Turbo", are among them. In English nothing reads differently, and a file you already have keeps working: the new texts show in English until you add them. See [Languages](docs/reference/languages.md#what-you-can-translate).
- **Phone alerts in your own words.** The message about an offline smoke, gas or leak sensor or lock was English only. A file in `halcyon/translations` changes it now, and with it the setup wizard's place in the menu and its notice. They follow the language of Home Assistant itself, since there is no profile to ask when no page is open. See [Languages](docs/reference/languages.md#phone-alerts-and-the-setup-wizards-notice).
- **Three more themes, as files to import.** Volt (lime on near-black), Breeze (sky blue) and Meadow (soft greens with orange) are in the docs, each with a light and a dark mode. Download one and import it in the theme editor. See [More themes to import](docs/themes/gallery.md).
- **Favourites card: one list for the whole dashboard.** A Favourites card with no favourites of its own now shows the dashboard's list: the list of the first Favourites card that has one, or `halcyon: { favorites: ... }` in the dashboard's configuration. A second card needs only its speakers, and the editor says where its list comes from. See [One list for the whole dashboard](docs/cards/favorites.md#one-list-for-the-whole-dashboard).
- **Adaptive card: power right now.** A new block, `flow: true`, shows what your solar panels make, what the battery does, what you buy or sell and what the home uses at this moment, with a bar of where the home's power comes from. It takes the sensors from Home Assistant's Energy settings by itself, or you name your own. See [Power right now](docs/adaptive-card/blocks.md#power-right-now).
- **Sensor tiles on a device panel are named by Home Assistant.** A tile says what it measures, such as "Temperature" or "Humidity", in Home Assistant's own words, so it follows the language of your profile with no file of your own. A few names read better in English too, such as "PM2.5", which was "Pm25".
- **Less work in the background.** The Adaptive card drew itself again every 5 seconds, changed or not. Now it draws when one of its devices changes, once a minute for its times, and every 5 seconds only while something plays. The page styling's own checks wait while the tab is hidden.
- **The Health card also watches the backup and Home Assistant's repairs.** It says so when Home Assistant's automatic backup failed, or when the last good one is older than 8 days (`backup_after`), and it lists what Home Assistant asks you to repair, each with its own title. "I know about this" works on both: on the backup until the next good one, and on a repair as Home Assistant's own Ignore. Nothing shows if you never set up automatic backups. `repairs: false` and `backup_after: 0` turn them off, and a card for some rooms leaves both out. See [Backups and repairs](docs/cards/health.md#backups-and-repairs).

### Fixed

- **Light card on a touch screen.** Swiping up or down from the brightness slider scrolls the dashboard without changing the light. Tap the slider or drag sideways to set the brightness.
- **Numbers follow your profile.** Readings were written the way the browser's language does, so the same person could see 21,5 on one device and 21.5 on another. They now follow **Number format** in your Home Assistant profile, as Home Assistant's own cards do. See [the FAQ](docs/help/faq.md#how-are-numbers-dates-and-times-written).
- **Devices card with a keyboard or a screen reader:** a large tile was one button with its switch inside it, which a screen reader can't tell apart. The tile is now a group with two buttons side by side: the switch, and the name, which opens the device. It looks the same, and a tap anywhere on the tile still opens the device.
- **Canvas card:** a piece you can tap said only its name to a screen reader. It now says its name and its value.
- **"NaN%"** for a brightness or a volume that a device reports as something other than a number, on the Devices, Media and Adaptive cards. It is left out.
- **Hour labels where the clock is half an hour off.** In India, Nepal, central Australia and similar places an hour's bar starts at half past, and the label under it now says so ("6:30", not "6").
- **A picture's address with a quote or a bracket** broke the styling of the card it was on. It can't any more.
- **Adaptive card:** a thermostat or a vacuum that is offline said "Unavailable" on its Mode or Battery tile. It says "Offline", as the rest of the panel does.
- **Energy page:** "Estimated from 1 devices" is "Estimated from 1 device".

## 1.12.0 (2026-12-23)

### Added

- **Health card.** One calm line that says whether everything is working, or how many things need a look: devices that are offline and batteries that run low. A tap opens the list, with the room, since when and what to try. It needs no settings, shows a whole hub as one line, puts smoke and leak sensors first and leaves out lamps that are only switched off at the wall. **I know about this** silences a line for everyone at home until it is fixed (administrators only). On the ready-made dashboards, turn on **Health check at the top** in the dashboard's settings, or use `health: true`. Beside a Right now card, `safety: false` leaves safety sensors to that one. See [Health card](docs/cards/health.md).
- **Phone alerts for safety sensors and locks.** Halcyon can tell your phone when a smoke, gas or leak sensor or a lock is offline, with no dashboard open: which device, since when and what to try. One message for each outage and for a whole hub. It goes away once the device is back, or when you press **I know about this**. Off until an administrator turns it on under **Configure** on the Halcyon integration. See [Phone alerts](docs/cards/health.md#phone-alerts).
- **Today card.** What happened at home today, in plain words and newest first: who came home or left, doors that opened and locks that were unlocked, the alarm, a leak, a washing machine or vacuum that finished, and devices that went offline and came back. The same thing more than once is one row, and a restart of Home Assistant isn't mistaken for news. It needs no settings; `people: false` leaves people out, for a screen that guests can see. On the ready-made dashboards, turn on **Today at home, at the top** in the dashboard's settings, or use `today: true`. See [Today card](docs/cards/today.md).
- **Halcyon Porcelain, an eleventh theme.** Pale grey panels without outlines on a white page, a navy accent and soft pastels, in light and dark. See [Themes](docs/themes/README.md).
- **A page with photos, to copy.** Your living room with its readings on the photo, a list of rooms, the vacuum, a lamp and a speaker. See [A page with photos](docs/dashboards/example-layouts.md#a-page-with-photos).
- **Canvas card: start with a whole card.** An empty card now offers a room with its photo, a list of rooms, a robot vacuum, lamps and a speaker, filled with your own devices. See [Start with a whole card](docs/canvas-editor/README.md#open-it).
- **Canvas card: four new pieces.** A **Switch**, a **Player** with its picture in a circle and a ring for the progress, a **Callout** that points at a part of a photo, and a **Device switcher** with arrows and a drop-down that the whole card follows. See [Cards with photos](docs/cards/canvas.md#cards-with-photos).
- **Canvas card: more looks for the pieces you know.** Pictures in a circle or cut out, dimmed while the device is off (`shape`, `when_off`, `shade`), pill buttons (`look: pill`, `soft_pill`), a solid slider (`look: solid`), light chips for on a photo (`background: chip_light`), and rooms as rows of a list (`layout: row`). See [A list of rooms](docs/cards/canvas.md#a-list-of-rooms).
- **Gradients behind a card.** Two or three colours, from the theme or your own, on the Canvas card (`gradient`) and on every other card but the camera (`look: gradient`), with text that stays readable. See [A gradient behind the card](docs/cards/canvas.md#a-gradient-behind-the-card).
- **Page card: cards side by side with different widths.** `cards` and `widths: 2, 1, 1`; they stack on a phone. See [Cards side by side](docs/cards/page.md#cards-side-by-side).

### Changed

- **The setup wizard puts what matters now at the top of the home page.** A dashboard it makes from now on starts with the [Right now card](docs/cards/right-now.md), in all five layouts. Turn it off with **Show what matters now at the top** on the wizard's last page. A dashboard you already have stays as it is until you run the setup again. See [What matters now](docs/dashboards/setup-wizard.md#what-matters-now).
- **The setup wizard also shows whether everything still works.** The [Health card](docs/cards/health.md) is beside the Right now card, in one row, in all five layouts. Turn it off with **Show whether everything still works** on the wizard's last page. A dashboard you already have stays as it is until you run the setup again. See [Whether everything still works](docs/dashboards/setup-wizard.md#whether-everything-still-works).

### Fixed

- **Security card: a lock, door or window that is offline.** The card said **All secure** and **Everything is closed** while a lock or a door sensor in its list was offline, unknown or no longer in Home Assistant, so nobody knew. It now says how many need a look and that they can't be checked, and their rows turn amber. Your own line (`message`) can also be a template when the card has an alarm. See [A lock or sensor that is offline](docs/cards/security.md#a-lock-or-sensor-that-is-offline).
- **Right now card: a smoke, gas or leak sensor that is offline.** The card said that nothing was going on while such a sensor couldn't warn you. It now shows after 5 minutes. See [What it shows](docs/cards/right-now.md#what-it-shows).
- **A browser that keeps nothing between visits.** In a private window, a kiosk app with storage turned off or a tablet with a full disk, Home Assistant's own pages lost Halcyon's look and the theme menu didn't show. Both work there now; such a browser only forgets what Halcyon keeps in it, such as the glance screen and simple mode for that device. See [Which browsers does it need?](docs/help/faq.md#which-home-assistant-versions-and-browsers-does-it-need)
- **Cards that stayed in memory.** A Right now, Health or Today card that left the page, for example when you opened another view, stayed in the browser's memory with the home as it last saw it, sometimes until the page was reloaded. A wall tablet that moves between views all day now lets them go.
- **Halcyon turned off or removed.** Home Assistant's start page kept Halcyon's loading screen and fetched its scripts until the next restart. It is Home Assistant's own again from the next page load. See [Turn it off](docs/getting-started/install.md#turn-it-off).
- **Canvas card with a keyboard:** Enter and Space now work on every piece that does something when you tap it.
- **Charts by the hour where the clock is half an hour off.** In India, Nepal, central Australia and other places whose time is half or three quarters of an hour off, a temperature's last 24 hours showed one bar, and the 24 hour curves of a device's energy and of the grid's carbon were empty. They now show every hour. On the Canvas card, each bar by the hour showed the hour before it, in every time zone. A temperature sensor with no reading for a day says "No readings", where it had a scale from Infinity° to -Infinity°.
- **Weather that is offline, and readings a service doesn't give.** The Welcome card said that it was "unavailable outside", with a dash for the temperature. It now leaves that sentence out, and the Weather card and its pop-up say "Offline" with a dash. A forecast without a low shows the high alone, where the pop-up said "NaN°". A reading just below zero is 0°, not -0°. See [When something doesn't work](docs/cards/weather.md#when-something-doesnt-work).
- **Two buttons a screen reader couldn't name:** the picture of what plays on the Media card and on the Welcome card's player. They now say the player's name.

## 1.11.0 (2026-12-22)

Make your own theme without YAML, arrange the ready-made dashboards your own way, and see at a glance what needs you. The new features were tested in desktop browsers, also at phone size, but not yet on a real phone. If something is off on yours, [report it](docs/help/report-a-problem.md).

### Added

- **A theme editor, no YAML needed.** Press the **+** after the styles in the theme menu (administrators only). Start from any theme, change colours, corners, spacing, letters, shadows, glass and more, and see it at once on real cards and pop-ups, in light and dark, on a phone and a desktop. It has undo, resets, and a warning with a fix when text gets hard to read. A saved theme is in Home Assistant's theme list right away, and stays through restarts and updates. See [The theme editor](docs/themes/theme-editor.md).
- **Export and import themes.** The theme editor saves a theme as an ordinary Home Assistant theme file and reads such files, also ones that weren't made for Halcyon. It leaves out settings that aren't safe, tells you which, and asks before it replaces a theme. A theme can carry its author's name (`halcyon-author`), which the theme menu shows.
- **Arrange my home.** Move and hide the blocks of your home page and pin your favourite devices at the top, only for yourself: press the palette button, then **More settings**, **Arrange my home**. Drag, or use the arrows. It is kept on your account, so everyone at home can have their own order, and new devices still appear by themselves. It needs no administrator rights and no YAML. It works on the two ready-made dashboards while they fill themselves in, so not on a dashboard you built yourself or took control of. See [Arrange my home](docs/dashboards/arrange-my-home.md).
- **Right now card.** Only what matters at this moment: a leak, a door or window left open, a window open while the room heats, a lock left unlocked, an appliance with its time left, how many lights are on, what plays, a vacuum at work. It finds these by itself and is one calm line when nothing goes on. A tap opens the device or a list and never switches anything; the list of lights has **Turn all off**. Timers show only when you turn them on (`timers: true`), since many belong to automations. You can choose rooms and kinds and add your own items. On the ready-made dashboards, turn on **Right now at the top** in the dashboard's settings, or use `right_now: true`. See [Right now card](docs/cards/right-now.md).
- **Lights in their own colour.** On the Room and Devices cards, a light that's on can take the colour the lamp gives, softer when it's dimmed, and a room glows softly in the colours of its lamps. The text stays readable on every colour. It's off until you turn it on: **Lights in their own colour** in the card's editor (`lamp_colors: true`), or `halcyon-lamp-colors` in a theme of your own. See [Lights in their own colour](docs/cards/room.md#lights-in-their-own-colour).
- **More for your own theme to set.** The shade over photos, the forecast strip, each drawn sky, the sun and moon, the colour of each kind of device, a player without a picture, the shadow of round buttons, the font and thickness of big numbers, and the colours of Home Assistant's menu. The ten themes look as before. See [Skies, photos, players and kinds of device](docs/themes/your-own-theme.md#skies-photos-players-and-kinds-of-device).

### Changed

- **A much smaller theme menu.** The palette button now opens on light or dark and the styles, each a small tile in its own colours and corners. It is less than a third as tall as before. Gradients, Simple mode, the glance screen, **Hide the header buttons** and **Set up my dashboard** are one tap away under **More settings**. Everything you had chosen stays as it was. See [Pick a theme](docs/themes/README.md#pick-a-theme).

### Fixed

- **Scrolling on an iPhone:** the dashboard no longer jumps back up, often to the top, a few seconds after you scroll.
- **Setup wizard, "I don't know, look for me":** it now ticks what is already connected to Home Assistant, and says so. Before, in a home where everything was connected, it said that nothing showed up and ticked nothing.
- **`halcyon-zoom` works.** It was in the theme files, but no card read it. It now sizes everything on Halcyon's cards, and Halcyon Condensed looks as before. **If your own theme is a copy of Condensed** with `halcyon-zoom: "0.9"`, its cards get 10% smaller: set it to `"1"` to keep them as they were.

## 1.10.0 (2026-12-22)

### Added

- **A setup wizard for your dashboard.** After you install Halcyon, open **Halcyon setup** in the menu on the left. It asks what you have, connects it, puts it in rooms, makes one-tap buttons for Home, Movie, Good night and Away, lets you try each look and five layouts, and makes a finished dashboard with a page for each part of your home. It's made for people who are new to all this: it can look for your devices itself, says what to check when one doesn't connect, suggests shorter names, lets you try a button for ten seconds, shows a square to scan with your phone, gives a few tips on the new dashboard, and asks for a room when you add a device later. Pick Simple for a few easy questions or Detailed to choose everything, and switch at any moment. Run it again whenever you like, from the palette button: your answers are filled in, a dashboard you changed yourself is never replaced without asking, and the version from before can be put back. See [The setup wizard](docs/dashboards/setup-wizard.md).
- **Diagram card.** Boxes in a tree, joined by lines that draw themselves: a map of your home network (the internet, the router, a server with its machines and services, and every device), your house, or anything made of parts. A box can show whether its device is up, off or down (the line to it turns red and dashed when it is down), readings such as CPU and memory, boxes inside it, and a list of items, from your own list or from an entity's attribute. A tap opens its address, a page or more about it. On a phone it becomes a list. A switch turns it into a canvas: the boxes as tiles on a board you can drag and zoom, spread around the first box, with moving dots on the lines to devices that are up. Items and boxes show their address under the name, a device from a list that isn't online is faded rather than red, `distance` moves a box further out on the canvas and `exclude` leaves entries out of a list. See [Diagram card](docs/cards/diagram.md).
- **Canvas card, Choice: pills from a template.** `options_template` makes the pills from a template that answers a JSON list of `{ name, icon, data }`, so they can follow your data, such as the foods you eat often. A tap runs the piece's `tap_action` with the pill's `data` added. See [Pills made from a template](docs/cards/canvas.md#pills-made-from-a-template).
- **Canvas card: colour steps as a percent of the goal.** A Ring or Days piece with `stage_colors: [{ percent: 0, color: green }, { percent: 80, color: orange }, { percent: 100, color: red }]` changes colour as it fills, whatever the goal is, and the bars of a number such as calories take the same steps. See [Rings and stages](docs/cards/canvas.md#rings-and-stages).
- **Canvas card, Ring: the colour of the stage it is in.** Set `stage_colors: true` on a Ring and it, and its marks, take the `color` of the stage a Stages piece in the same card is at. A list of `{ from, color }` works too. See [Rings and stages](docs/cards/canvas.md#rings-and-stages).
- **Canvas card, Days: colours.** A Days piece takes `color` for its bars, or `stage_colors: true` to colour each bar with the stage its fast reached. Pieces with a colour behind them (`background: blue`) now keep their padding, like a soft box does. See [Beside a ring, and the days before](docs/cards/canvas.md#beside-a-ring-and-the-days-before).
- **Canvas card, Stages: a colour for each stage.** Give a stage a `color` and its part of the bar, its icon and its "Now" line use it, so a fast can run from blue to green to orange. See [Rings and stages](docs/cards/canvas.md#rings-and-stages).
- **Canvas card: a Choice piece, your own words for a state, and chips.** A **Choice** is a row of pills for the options of a select or a dropdown helper, a thermostat's modes, fan speeds, swing or presets, a fan's presets, a humidifier's modes or a water heater's modes. The one it is on now is lit in the piece's colour and a tap picks another. It can be a grid or a drop-down, leave options out (`hide`) and rename them (`names`, `icons`). With `options` the pills are your own, each with its own tap action and an `active` condition that lights it. A reading or a button takes `states`, your own word for each state such as "Camera on", and `background: chip` makes a name, text, reading, clock or button a small, fully rounded pill. All three are in the editor. See [Pick a mode or an option](docs/cards/canvas.md#pick-a-mode-or-an-option).
- **Canvas card: graphs with several lines, and bars.** A Graph piece takes `entities` and draws a line for each on one scale, with their names, colours and values on top. With `style: bars` it draws a bar for each hour, day, week or month from long-term statistics (`period`, `count`, `stat`): for an energy meter, how much it used in each. A new Bars piece shows readings side by side as bars across, sorted, against the largest or your own `max`; with one reading it is a meter. In the editor: Style, More lines, each one's name and colour, and a Bars tile.
- **Canvas card: a Weather piece.** It shows a weather entity: the sky's icon, the temperature now and the sky in words with today's high and low, or with `show: hours` or `show: days` a strip of the next hours or days from Home Assistant's forecast, `count` of them, with each day's low and the chance of rain. It uses the Weather card's icons, at night too. In the editor it has its own tile and settings. See [Weather](docs/cards/canvas.md#weather).
- **Room card: climate and shade.** One panel under a room's devices with a line for each job. The climate line shows the temperature, the target and what it does, with − and +. The shutters line moves all of the room's shutters at once with up, stop and down, has Open, Shade and Closed below (`shade_position` sets Shade), and a tap on it lists each shutter. An open window or door shows as an orange dot on these lines, and "Window open · heating wasted" while it heats or cools. A door linked to its shutter with `cover` keeps that shutter up while it is open, so it can't close onto it. Options `climate`, `shutters`, `windows`, `shade_position` and `shutter_presets`, under Climate and shade in the visual editor. See [Climate and shade](docs/cards/room.md#climate-and-shade).
- **Shutters and valves with up, stop and down.** In the Room and Devices cards, a cover or valve with `controls: true` is a row with its name and its state with the position ("Open · 70%") on the left, and up, stop and down on the right. Up greys out once it is fully open, down once it is closed, and only the buttons it can do are shown. The Adaptive card takes `actions_inline: true` to put the same buttons in its head, so with `sections: [head]` it is a single row. In the visual editors: **Up, stop and down**. See [Shutters and valves](docs/cards/room.md#shutters-and-valves-with-up-stop-and-down) and [Up, stop and down in the head](docs/adaptive-card/blocks.md#up-stop-and-down-in-the-head).
- **Canvas card: a home map.** Three new pieces build a map of your home, a floor plan or a map of your network. A **Room** is a shape with its name, temperature, how many lights are on and motion: give it an `area` and it finds those itself, lights up while its lights are on, can be coloured by its temperature or a device, and a tap opens a pop-up with what is in it. A **Spot** marks one device: it lights up while on, pulses with motion, shows a sensor's number and turns red when the device is down. A **Line** joins pieces or draws a wall, follows a device (dashed while off, red while down) and can move along with `flow`. Pieces on a room move with it, and a map keeps its shape on a phone. On an empty card, **A map of my rooms** starts one with a room for each area. See [A home map](docs/cards/canvas.md#a-home-map).
- **Canvas card: Field and List pieces.** A **Field** is a box to type a number or words into. It sets a number or text helper when you press Enter or leave the box, can empty itself for the next one, can have a button to set it, and can run an action right after, such as a script that adds the number to a total. What you type isn't lost when the card draws again. A **List** shows rows of words with a value on the right, from your own rows, a template or an attribute that holds a list, newest first if you like. See [Type in a number or words](docs/cards/canvas.md#type-in-a-number-or-words) and [A list](docs/cards/canvas.md#a-list).
- **Canvas card: Days of a number.** A Days piece can now draw each day's value of a number, such as the calories eaten, the steps walked or a weight: the day's last value, or its highest or lowest, with a goal line that a day can reach by staying under it (`under_goal`). See [Days of a number](docs/cards/canvas.md#days-of-a-number).
- **Canvas card: a text size that stays the same.** `text_size` sets a piece's text in pixels, so it no longer grows with a tall piece or shrinks in a narrow one. In the editor it is under Look.
- **Adaptive card: your own colours for a box.** A box in `groups` takes `color_on`, `color_off` and `color_down`, the colour of its dot (and its icon) while on, off and down. A window contact can now be green while closed and orange while open, like the Security card. Its line under the name already followed the state with `text` and `off_text`, which can be templates. See [Boxes](docs/adaptive-card/blocks.md#boxes-a-line-and-a-dot-that-follow-an-entity).

### Fixed

- **Canvas card:** a button's `background` now fills the button. Before, the button's own grey covered it, so the colour didn't show. From a strength of 60 the text takes a colour that reads on it. The editor offers a background for buttons too.

### Changed

- **Adaptive card, covers and valves:** the line under the name now says the position too, such as "Open · 70%".
- **Canvas card: the same space inside as the other cards.** A Canvas card, and so the fasting and calories cards built from one, had 12 px between its edge and its pieces, while the Energy card and the rest have 22. It now has 22, and `look.padding` still changes it. In a pop-up it stays 12, because a pop-up has its own space. A card you have already built grows by 20 px in height; its pieces keep their cells.

## 1.9.0 (2026-12-20)

### Added

- **Canvas card: Ring and Stages pieces.** A **Ring** fills toward a goal. It counts a number, such as a battery, or the time since something started, such as a fast or a wash, with hours, minutes and seconds, how long is left, marks along the ring and a colour for when it reaches the goal. It can count down too. A **Stages** piece shows what the stage you are in says, with an icon and a source link, under a bar of all the stages that fills as time or the number goes on. Tap a stage to read it. Both have their own settings in the editor. See [Rings and stages](docs/cards/canvas.md#rings-and-stages).
- **Canvas card: a Days piece, and more for rings.** A **Days** piece draws a bar for each of the last days of how long something was on, from its history, with a goal line, a streak, the average and the longest. A Stages piece with `view: now` shows only the stage you are in and when the next starts. A reading can show a template's `value` and, with `format: time`, a moment as "Tomorrow 1:00 PM", with a small `label_icon` by its name. Any piece can ask `confirm: twice`, so the first tap only asks. A ring can change its name once it reaches the goal (`name_done`) and draws its line in two tones. See [Beside a ring, and the days before](docs/cards/canvas.md#beside-a-ring-and-the-days-before).
- **Energy card in your own language.** The range buttons, the change since last week, the cost line and the notices for a meter without history come from the language table now, so a file in `halcyon/translations` can change them.

### Fixed

- **Modes card, `style: chips`:** `look.corners` and `look.roundness` now change the pills. Before, nothing in the card could show them: the pills were always fully round and there is no panel. `corners` is now each pill's radius in px and `roundness` scales it; a pill's ends are fully round at 19 px and above. See [A row of pills for a phone](docs/cards/modes.md#a-row-of-pills-for-a-phone).
- **Date and time fields in pop-ups and forms** (such as an `input_datetime`, "Fasting started"): the hour, minute and AM/PM tiles overlapped, a stray underline showed under the colon and the AM/PM tile was cut off. The date and the time are now one even row of tiles, 56 px tall, in every theme, light and dark. On a phone the time takes its own full-width row under the date.
- **Canvas card, and every slider that doesn't run from 0 to 100:** while you drag a slider, the coloured fill now follows the handle. Before, a slider such as a fasting goal of 12 to 72 hours, or a thermostat from 7 to 30 degrees, drew the fill at the raw number (31 hours showed 31 per cent), so it seemed to lag behind your pointer and jumped to the right place when you let go.

### Changed

- **Halcyon's header and theme menu now stay on Halcyon's dashboards.** The pill bar of views, the round header buttons and the theme menu button used to show on every dashboard, including your own plain ones. They now show only on dashboards with a `halcyon:` key, a Halcyon dashboard strategy or a Halcyon card; other dashboards keep Home Assistant's own header. To get the old behaviour on every dashboard, turn on the new **Style every dashboard** [option](docs/reference/integration-options.md#which-dashboards-get-halcyons-header). Two more options name dashboards by address: ones that always get Halcyon's header, and ones that never do. A dashboard you opened before the update is judged by its configuration, so the first load of a plain dashboard may show Halcyon's header for a moment.
- **Halcyon loads faster, most of all on a slow connection.** The first load is about 260 KB instead of 470 KB. The visual editors load only when you open one, the style sheet is now sent compressed, and browsers get the files without their comments and indentation. On a low-end phone on slow 4G, the first visit takes about 0.7 seconds less. Nothing looks or works differently. [Performance](docs/reference/performance.md) has all the numbers.
- **Less work while a page is open.** In a home with thousands of entities, a change anywhere in the house costs the Adaptive and Control cards a fraction of what it did, a card whose templates answer together draws once instead of once per answer, and sliders no longer make the browser lay the page out again and again as they appear.
- **If you edit `halcyon-ui.css` yourself,** reload Halcyon (**Settings > Devices & services > Halcyon > ⋮ > Reload**) before you refresh the page, as with the scripts.

## 1.8.1 (2026-12-20)

### Added

- **Cameras say what they're doing.** While a camera connects, the Camera card, and the camera in a pop-up or an Adaptive card, show a loader. When something goes wrong they say what: the camera isn't answering, it is offline, its link has expired, it can't be found, live video didn't start, or Home Assistant can't be reached. **Retry** tries again at once, and Halcyon keeps trying by itself. The **Live** badge shows only while there is a picture. See [What you see while it connects](docs/cards/camera.md#what-you-see-while-it-connects).

### Fixed

- **Camera card, and the camera in pop-ups and Adaptive cards:** the browser's broken-picture icon no longer shows while a camera connects or when it fails. A picture that can't load on any other card, such as a person's photo or an album cover, is now hidden too.
- **Camera card:** the next picture replaces the last one only once it has loaded, and a slow camera isn't asked for another in the meantime.

## 1.8.0 (2026-12-20)

### Added

- **New card: Canvas. Build your own card by dragging.** Put names, readings, buttons, sliders, graphs, text, pictures, clocks and parts of a device's panel where you want them, in a full-screen editor with undo, and pull a corner to resize. Each piece has its own look, what a tap does and when it shows. A picture or a camera can fill the card, with the pieces on top, and pieces dropped on a picture move with it. The card can be see-through, frosted glass or no card at all. A tap can open a pop-up you design in the same editor, or run any action, found by searching. Phones can have their own layout, and you can edit on the phone too. See [Canvas card](docs/cards/canvas.md).

- **New card: Energy tips.** Your energy use today, over the last seven days and this month, and tips worked out from your own history by fixed rules, each with the numbers behind it and what to do: this month's forecast (days without readings count as usual days, never as zero), how much you use at the cheap rate and what moving some saves, the best time for the dishwasher by price and grid carbon, your busiest hours, what is always on and what it costs a year, a day or a device above usual, heating or cooling against the outdoor temperature, and how much of your solar power you use. A tip only shows when the data backs it up. It takes the Energy card's `tariff` and grid carbon, finds your meter, devices and solar panels in the Energy settings, and has a visual editor. See [Energy tips card](docs/cards/energy-tips.md).

- **Energy card: how clean your grid power is.** With Home Assistant's Electricity Maps integration, the card shows the CO₂ for each kWh, the low-carbon share, and about how much CO₂ your home's use adds up to today, with green, amber and red levels you can change. A tap opens its history over 24 hours, 7 days or 30 days and the time of day that is usually cleanest. A whole page (`detail: true`) shows it by itself; `carbon: true` adds it to the small card and `carbon: false` hides it. See [How clean your grid power is](docs/cards/energy.md#how-clean-your-grid-power-is).

- **Show any item only sometimes.** A button, a mode, a device in a list, a tile or a row can take `visibility:` with Home Assistant's own conditions (state, numeric_state, time, screen, user, location, template, and, or, not), the same ones a whole card takes. It hides while they fail, such as a **Group** button that shows only while a speaker plays alone and an **Ungroup** button only while it is in a group. A whole block of the Adaptive card can take them too. See [Show an item only sometimes](docs/cards/shared-options.md#show-an-item-only-sometimes).

- **Adaptive card example: [Bambu Lab printer](docs/adaptive-card/examples/bambu-lab-printer.md).** A card for a printer from the ha-bambulab integration, with the live camera and the progress over it, the nozzle and bed temperatures, the AMS spools, pause and resume, the speed modes and the chamber light. Paste it and change the entity IDs to your printer's.

- **Beta versions:** new features now come out as betas first. Turn on **Show beta versions** for Halcyon in the Marketplace or HACS to get them early. See [Try the beta](docs/getting-started/install.md#try-the-beta).

- **Drag and drop in the visual editor.** In the preview, drag a device onto another to change their order, on the Room, Devices, Modes, Security and People cards and anywhere else a card lists devices. On the Adaptive card, whole parts such as the target, the tiles and the modes can be dragged up and down too, which saves their order in `sections`. On a phone or tablet, hold for a moment, then drag. The tip above the preview says what can be dragged on the card you are editing. Each list of devices in the form now has a handle on every row to drag it up or down too, and so does **Rooms** in the ready-made dashboards' settings, where changing the order used to mean removing rooms and adding them back. See [Drag to change the order](docs/dashboards/visual-editor.md#drag-to-change-the-order).

- **Adaptive card:** style your picture without CSS. `picture_style` (`inline`, `banner`, `background`, `framed`, `arch` or `round`) sets how it sits, and `picture_focus`, `picture_dim`, `picture_fade` and `picture_height` change what stays in view, how dark it is, whether it fades into the card and how tall it is. The visual editor has them under **Picture**, and the Sauna example no longer needs CSS for its photo.

- **Adaptive card:** the top button can depend on another entity. `head_actions` is a list of actions, each with an optional `entity` and `state` or `not_state`, and the first one that holds is used, ahead of `head_states`, `head_action_on` and `head_action`. One button can turn a printer's power on while its plug is off, then pause and resume the print. See [Another entity first](docs/adaptive-card/buttons-and-actions.md#another-entity-first).

- **Adaptive card and vacuum pop-up:** `done` puts a check on a button, or on a vacuum's room, such as one that was cleaned today. See [A check for what's done](docs/adaptive-card/buttons-and-actions.md#a-check-for-whats-done).

- **Pop-up for updates:** an update now shows the version you have and the new one, its summary and release notes, and has **Install** and **Skip** buttons, so you no longer need Home Assistant's own dialog. Where the update can make a backup, a **Back up first** switch sits above Install; while it installs, a bar shows how far along it is. A skipped update says so and has **Show again**.

- **Group speakers:** a player's pop-up lists the speakers that can play in step with it, with a check on the ones in its group. A tap adds one or takes it out. `group: true` puts the same list on the [Media card](docs/cards/media.md#group-speakers).

- **Turn off the restyled pages for everyone.** If a Home Assistant update makes a page look broken, turn off **Style Home Assistant's own pages** in the [integration's options](docs/reference/integration-options.md#turn-off-the-page-styling-for-everyone). The themes and cards stay.

- **Works on Home Assistant 2026.6 and newer,** where it used to ask for 2026.12. On releases before 2026.12 its scripts now wait until Home Assistant is ready for them, which prevents "Timeout waiting for strategy element" on some page loads.

- **Ready-made dashboards:** a label named `halcyon-hide` on an entity, a device or an area leaves it out. `rooms` sets which devices come first in a room and adds your own cards after it. Garage doors and gates now show on the Security card, and CO2 and radon beside temperature and humidity. See [Dashboard options](docs/dashboards/dashboard-options.md#change-one-room).
- **Devices card:** `hide` leaves devices out of the list it finds by itself.
- **Modes card:** show a button only at some times, with `after` and `before`, or while something is in a state, with `when` and `when_entity`, such as "Open all shutters" before 9:00. See [A button only at some times, or in some states](docs/cards/modes.md#a-button-only-at-some-times-or-in-some-states).

- **Modes card:** `style: compact` makes slim buttons with the icon beside the name, so the card takes far less room on a phone. Without it, a row of buttons in a tall card no longer stretches into tall blocks. See [Slim buttons for a phone](docs/cards/modes.md#slim-buttons-for-a-phone).
- **Brightness by keyboard:** the bar on the Light card and in a light's pop-up now works with the arrow keys, Page Up, Page Down, Home and End. See [With the keyboard](docs/cards/light.md#with-the-keyboard).
- **Screen readers** now hear the new state of a device you change, such as "Front door: Unlocked".

- **Devices card:** hold a tile for something else than a tap. `hold_action`, on the card or on one device, takes Home Assistant's own actions, or opens a pop-up of your own. See [Hold a tile](docs/cards/devices.md#hold-a-tile).
- **Adaptive card:** buttons can use `fire-dom-event`, for example to open another pop-up.

- **Glance screen for wall tablets.** After 2, 5 or 15 minutes without a touch, a tablet can show only the time, the date, the weather and what needs a look, such as a low battery or a waiting update. It is dark at night and moves a few pixels every minute against burn-in. A touch brings the dashboard back, and so can a motion sensor. Turn it on per device in the theme menu, or for a dashboard in kiosk mode with `halcyon_glance:`. See [Wall tablets](docs/dashboards/wall-tablets.md#4-show-a-glance-screen-when-nobody-uses-it).

- **Favourites in a player's pop-up:** `favorites` on the Adaptive card, or under `popups`, shows playlists and stations under the player. One tap plays there. See [Favourites under a player](docs/popups/your-own.md#favourites-under-a-player).

- **Simple mode for family and guests.** A new choice in the theme menu, for one device or for your account, hides the add, search, Assist and edit buttons, Settings in the sidebar, the buttons at the top of a device's window, and **All settings** in Halcyon's pop-ups. It is for convenience, not security: anyone can turn it off again. See [Simple mode](docs/dashboards/simple-mode.md).

- **Your own texts on the cards, in any language:** Halcyon comes in English. Change any text on the cards, or put them in your own language, with a file in your config folder, such as `halcyon/translations/fr.json`. Each person sees the one for the language in their Home Assistant profile, and what your file leaves out shows in English. It needs no new release and no restart, and updates leave it alone. This covers the Welcome, Weather, Room, Climate, Media, Favourites, People, Security, Light, Agenda, Vacuum, Devices and Remote cards, the pop-up with its update page, and the glance screen; the Adaptive card's device panels, the Energy and Network cards, the theme menu and the editors can't be changed yet. `Halcyon.strings()` in the browser console lists every text with its key. See [Languages](docs/reference/languages.md).

- **Welcome card on a phone:** `phone_media: true` shows a row for each player that plays, instead of the large player or nothing. It works with `phone_now` too. See [A short list of what's playing on a phone](docs/cards/welcome.md#a-short-list-of-whats-playing-on-a-phone).

### Fixed

- **Security card:** in a card taller than its list, such as in the Home layout, the doors and locks now share the height. They sat at the top with an empty block under them.

- **Welcome card on a phone:** with `phone_now`, the card is now as tall as its "now" card. A height set for the greeting on a computer, such as `rows: 7`, left an empty dark block under it.

- **Pop-ups:** the icons now follow the device's state. A lamp that is off had the icon of one that is on, and locks, covers and fans could show a bookmark.
- **Pop-ups:** a button inside a pop-up that opens Home Assistant's own dialog now opens it. Before, nothing happened.
- **Pop-ups on phones:** the back button or gesture closes an open pop-up, or a favourite's speaker list, instead of leaving the dashboard.
- **Pop-ups on phones:** in a tall pop-up, the last buttons no longer end up under the phone's own navigation bar.

- **Welcome card on a phone, and the glance screen:** waiting updates now show only to administrators, as open repairs already did. Nobody else can install them.
- **Ready-made dashboards:** devices under **Leave out** no longer show in the Devices block.
- **Ready-made dashboards:** the Security card always keeps room for garage doors and gates. With six or more locks they didn't show.

- **Colour buttons** of a light each have their own name for screen readers, in place of "Colour" six times.
- **Keyboard:** a card that redraws no longer loses the button you were on.
- **Page card:** tapping a device in a card under `more:`, or in the main card or side panel, no longer throws "this._more is not a function" in the browser console. The page card also stops acting on taps that belong to the cards inside it, so a scene, script or button among them runs once instead of twice, and a link opens one tab.
- **Adaptive card and vacuum pop-up:** the browser console no longer says the card doesn't know `picks` or the other vacuum options (`parts`, `water`, `mop`, `room`, `duration`, `suction_names`, `picks_title`, `picks_run`) and `auto`. They always worked; only the warning was wrong.
- **Docs:** `picks_title` on the vacuum pop-up, and `secondary` for a line under one button on the Modes card, are now documented.

### Changed

- **Security card:** it is now as tall as its list, so every door and lock shows. At the old default of 4 rows, the fourth one could be out of sight, even while it was open. A height you set yourself, with `rows` in `grid_options`, stays as it is.
- **Vacuum pop-up:** the rooms, to clean one or to pick several, are now an even grid with the same corners as the buttons around them, instead of pills of different widths.
- **Less work for wall tablets and old phones.** Cards off the screen no longer redraw each time a device changes; they catch up just before you scroll to them. The weather video loads and plays only while its card is near the screen, and isn't downloaded at all with "reduce motion" on.

## 1.7.0 (2026-12-19)

### Added

- **Hide the header buttons with a click.** **Hide the header buttons** at the bottom of the theme menu folds the theme, add, search, Assist and edit buttons into a small arrow, and the arrow brings them back. The tabs and the sidebar stay. Each device remembers its own choice, so a wall tablet can hide them while your computer keeps them.

## 1.6.0 (2026-12-19)

### Added

- **TV pop-up:** a switch above the remote turns the arrows into a touchpad. Swipe to move, tap for OK, and hold near an edge after a swipe to keep moving. A swipe keeps to its direction, and keys reach the TV one at a time, in order. On a computer, the clicked pad takes the arrow keys. Each phone or browser remembers its choice; `touchpad: false` leaves the switch out.
- **TV pop-up:** a keyboard that types into the search box on the TV, with Send, Enter and Delete. It needs the Android TV Remote integration, found by itself in the TV's area or named with `keyboard: remote.x`.
- **TV pop-up:** on an Android or Google TV that can't type yet, the keyboard button says what typing needs and offers to add the Android TV Remote integration. The pop-up docs list what a TV needs for each part of the remote.
- **Card editor:** a **What this card needs** box above the form says what a card needs to do everything, checked against your own devices: a TV remote Halcyon knows, ADB debugging, the Android TV Remote integration for typing, Pi-hole, a phone and its location permission for people, or a camera that streams. Admins get a link to add a missing integration.
- **New guide: [Set up your TV](docs/devices/tv.md).** Which integration to add for the arrows, apps, typing and what's playing, when you need ADB, what a `now` sensor holds, and what the editor checks.
- **Two new dashboards to copy**: [an evening tablet](docs/dashboards/example-layouts.md#an-evening-tablet) with a heating dial, music and a page for the car, and [a phone app](docs/dashboards/example-layouts.md#a-phone-app) with four pages and a floating bar. The docs now open with a picture of both.

### Fixed

- **Pop-up on a phone:** it slides up from the bottom as it opens and back down as it closes, and you can pull it down to close it. The handle was only drawn before. Pull from the top at any time, or from anywhere in the pop-up that isn't scrolled; a short pull settles back, and sliders and the TV touchpad keep their own gestures. With "reduce motion" on, it opens and closes without the slide.
- **Remote card:** at a narrow width, such as a phone's half-width column or the card editor's preview, the arrow pad stays round and the OK button stays a circle. The back, home and mute keys and the volume each get their own centred line, so nothing is cut off.
- A pop-up whose `look` sets `corners` now has those corners, so it is as round as its card. Before, every pop-up kept the theme's dialog corners.
- **Adaptive card:**
  - Lights, fans, numbers and locks can go in `rows`. A light keeps its bulb icon, and a lock locks or unlocks: it used to call `lock.toggle`, which doesn't exist.
  - In `groups`, a closed valve or a switched-off washer shows a grey dot with its own words, not a green one or a red "Not responding". Red is kept for a device that's down.
  - A button with `tap_action: more-info` opens the same pop-up as a tile, with the card's `popups` for that entity. `more_info: home-assistant` still opens Home Assistant's own.
  - A pop-up of `card: adaptive` takes the background and text colour from its `look`.
  - `buttons_title: ""` and `rows_title: ""` leave the heading out, as `links_title: ""` does.
  - A tile's words that don't fit one line, such as "Cottons 40°", wrap to a second line before they are cut off.
  - A pin or reading with `format: short` and a unit reads "7.4 kW", not "7.4kW".
- A Halcyon Home or Halcyon dashboard no longer shows "Timeout waiting for strategy element ll-strategy-dashboard-halcyon-home to be registered" on a slow first load. Home Assistant waits only 5 seconds for a dashboard layout, and the layouts were in the large cards file; they're now registered at once from a small file and wait for the cards.
- **Remote card and TV pop-up:** the arrows, OK and mute work on a TV whose remote comes from the Android Debug Bridge integration. They sent key names that integration doesn't know, so nothing happened.
- An on switch in Home Assistant's own pages and dialogs shows its knob in every theme. In Mono light it was a plain black pill, and in Tactile the knob was nearly the colour of the track; the knob is now the theme's ink on the accent, also on hover and focus.
- **Welcome card:** on a phone, the player with its remote open no longer scrolls inside itself, down to an empty strip of its blurred background. A swipe on it scrolls the page.
- **Bottom bar on phones** (`phone_nav`): on the page the Welcome card's bell opens, such as Repairs, the bar's buttons could lead to a blank screen. They now go back to the dashboard. The bar no longer turns up on other Settings pages, and a wrong one kept in the browser is removed.
- The browser console no longer says a card doesn't know `look` or `colors`. Both always worked; the spelling check just didn't list them.

### Docs

- **The docs are rewritten and reorganised,** so it's quicker to find what you need. [Start here](docs/README.md): a table of what you might want to do, and every section.
  - Every card has a page of its own with a picture, an example to copy, every option and what to check when it doesn't work. The help link in Home Assistant's card editor opens that page.
  - The Adaptive card, pop-ups and themes each have a section, and each of the twelve Adaptive card examples has a page.
  - New pages: [Getting started](docs/getting-started/README.md), [Wall tablets](docs/dashboards/wall-tablets.md), [Integration options](docs/reference/integration-options.md), [The TV pop-up](docs/popups/tv.md), and [Common problems](docs/help/README.md).
  - Old addresses still work. Each says where its sections went.
- The readme has links to each part under the picture at the top, three install routes (Marketplace, HACS, by hand) under their own headings, the cards grouped by what they're for, and a line on what the restyled pages cover.
- The readme says how to install from HACS, shows the version, Home Assistant version, check status and licence at the top, and splits the guides into where to start and the rest. It no longer says Night has a light mode: it's dark only.
- A table of [common problems](docs/help/README.md#common-problems), and what to do about each.
- **New:** [Questions people ask](docs/help/faq.md), a basic example of every card in [Cards](docs/cards/README.md#pick-a-card), and a table in [The Adaptive card](docs/adaptive-card/entities.md#why-is-it-there) of why an entity lands where it does.
- **New:** [Adaptive card examples](docs/adaptive-card/examples/README.md), twelve cards from the demo home with their YAML: an electric car, solar panels, a heat pump, a thermostat dial, an air conditioner, a wine cellar, laundry, a 3D printer, a pool, a sauna, a garden and a garage. Each has its own pop-ups in its own look.
- [Your own pop-ups](docs/popups/your-own.md) has whole examples to copy, each with a before and after GIF, and [what to check](docs/popups/not-showing.md) when a pop-up of your own doesn't show, such as `tap_action: null` and buttons hidden by `when`.
- Pictures of one card, a pop-up or the editor are smaller, so a page no longer takes a long scroll past each one.
- The ready-made dashboards guide says what happens when you don't have a device it shows, the FAQ's answer on speed is more careful, and the maintainer's working notes are out of the docs index.
- **Docs are checked against the code** on every pull request: every link, and every YAML example loaded in the real cards. [Example layouts](docs/dashboards/example-layouts.md) say what each layout needs. The readme describes each theme, says how the pop-up and the Adaptive card relate, and that the ready-made dashboards work best with your devices in areas. For AI agents, a [card reference](docs/card-reference.json) generated from the card editors, and an `llms.txt` at the top of the repository.
- **A guide for AI agents** that build dashboards with Halcyon: every card's options read from its editor, which card to pick, the Adaptive card for anything without a card of its own, sizes, gotchas, how to check the result, and when an agent may open an issue. See [For AI agents](docs/ai-agents/README.md), and `AGENTS.md` at the top of the repository.
- The Adaptive card guide named its Style setting `style`; it's `look`, with `color` and `color_ink` beside it.
- Smaller fixes across the guides: per-device colours are on the Devices card too, not only the Room card; the readings list names `short` and `since`; the shared options list `gradients` and the `theme` value for shadow and font; and a card of your own can use `data-act="url"`.

## 1.5.0 (2026-12-17)

### Adaptive card

- **The Control card is now the Adaptive card**, and it works out a panel for any device. Pick a device and each of its entities finds a place: the main control at the top, readings as tiles, settings as rows, problem and leak sensors as an alert while they're on, other on/off sensors as chips, and the rest folded under **More**. `halcyon-control-card` still works, so your dashboards need no change.
- **Change anything it picked.** `entities` moves an entity to another place, hides it, renames it or gives it an icon, and `auto: false` shows only what you list. In the visual editor, **What it shows** has every entity of the device with **Show as**, a name and an icon, and saves only what you change.
- **Ventilation units with heat recovery** get a picture of the air flow, with the four air temperatures and how much heat the unit keeps. The card spots them from the names of their temperatures, in six languages, and `profile` and `role` fix it when it doesn't.
- **Your own picture.** Upload an image in the editor, or give a link, and pin live readings onto it with sliders for where each one goes. A tap on a pin opens the entity.
- **An editor that shows what the card did.** What it shows sorts entities by where they really are, with **Show as** on each one and a line saying why when one moved (no room for another tile, a block left out, already on your picture). Pins are edited beside the preview with sliders. More settings only lists what the kind of device uses, and every block can be picked in Blocks.
- **Long tile names wrap** onto a second line beside the tile's picture, and a long value with its unit gets smaller to fit.
- **Your own actions.** Buttons and the top button take Home Assistant's own tap actions, picked in the editor, and a button can show only in some states. The top button can do one thing, another while the device is on, and its own thing in any state you list, such as clean a favourite area, pause, then resume.
- **Covers, valves and locks** get open, stop and close (only what the device supports), or lock and unlock.

### Favourites card

- **A new card for your favourite music.** Playlists, stations and albums as pictures. A tap asks which speaker plays it, with what each one plays now, so you keep one list instead of a copy per speaker. Pick several speakers or play it everywhere, grouped so they play in step where the speakers allow it. Pick favourites from your media in the editor, and the picture comes with them. It has [a guide of its own](docs/cards/favorites.md).
- **Apps and links on TVs.** A favourite can be a link or ID you type, or an app to open on a TV. Each TV gets it its own way: Cast, Android TV, ADB, Apple TV, Roku, Samsung, LG and TVs with an app list. YouTube links start the video or playlist where the TV allows it. A favourite without a picture shows its platform's logo.
- **The editor says what a player needs.** A note above the settings tells you when a player works over ADB, can't play, or can't open the app a favourite asks for.

### Visual editor

- **Simple and All settings.** The editor opens with the settings most people need, Style, and any part you've already set. **All settings** shows the rest, and the choice is kept in your browser.
- **Click the preview to edit.** Click a device, a reading or a title in the preview and the editor opens and outlines its setting.
- On the Adaptive card, clicking a reading or button in the preview now opens that entity's own row under What it shows, not the Main control field.
- **New editor guide.** The visual editor page now walks through the whole editor with pictures in the Modern, Tactile and Mission themes, and lists what each card's editor has. Short GIFs show clicking the card to find a setting, switching a part between its states, and Now, On and Off. The pop-up page shows it opening on a computer and on a phone, and the Favourites page shows a favourite going from a tap to playing. The Adaptive card page has a section on its editor and on adding it.
- **See a part in each state.** Opening a part such as the Welcome card's Now playing outlines it in the preview and lets you see it with nothing playing, with everything playing, or turned into the player.
- A banner above the preview says you can click the card. The bar with the editor's parts is now a rounded tray.
- In the Add card list, the Adaptive card says what it does instead of showing one thermostat.
- **Plain words.** Labels and help lines no longer say entity, template, sensor, script or YAML where everyday words work, and give an example where one helps.
- Text boxes of several lines, such as the Welcome card's message, look like the other fields instead of a greyed-out box.
- The People card's Zones and its own styles had the label "People". They now have their own names.
- Glass: opening a list in a picker no longer blurs the whole screen, and the list itself is frosted so it stays readable.
- The Welcome card's player no longer puts the progress bar over the poster when the card is short.
- On a phone, the editor's preview shows the whole card again. It was sized while the dialog was still opening, and before the tip banner was counted, so the bottom of a tall card was cut off.
- The TV view's app logo is centred again, and the Media card's cover shows the middle of a tall poster, not its top.

### Style

- **Style only offers colours a card can show.** The Weather card no longer lists Accent, Text on the accent or Text, which did nothing on the sky. The same goes for the Welcome card outside its phone header, Camera (only the background and border are left), Media, People and Page. Each card was drawn with every colour picked, as it is and with everything on and off, to find which ones change it. A colour you already set stays listed, so you can clear it.

### Themes

- **Gradients in every style.** A soft shine on buttons and tiles in colour, now the same on every coloured part. It's on by default in Modern and Night, as before, and off in the other styles. **Gradients** in the theme menu turns it on or off for every style, kept on your account, and **Gradients** in a card's Style does it for one card. On cards with Now, On and Off it sits under Style > When on.

### Fixes

- The pause icon sits in the middle of the big play button.
- A thermostat in heat mode with the room already warmer no longer says it's cooling. It says it waits, and the other way round for cooling.
- The dot on a temperature scale stays on the bar when the reading is past either end.
- The 24-hour chart under a temperature shows hours only ("6 AM"), so the labels fit on a phone, and the day's low and high fit their tile.
- An entity named like its device ("Robot Robot") shows the name once.
- Entities without an icon of their own show one for their kind, such as a bulb or a camera, instead of the same placeholder.
- The energy card no longer starts a line with a stray dot.

### Docs

- **The readme now shows the Adaptive and Favourites cards**, and the device panels guide is now called The Adaptive card.
- **An accessibility statement** in [ACCESSIBILITY.md](ACCESSIBILITY.md): what Halcyon aims for, what works by keyboard today, the barriers we know about with workarounds, and how to report one. A new issue form, **Accessibility barrier**, asks for what's needed without asking about disabilities.
- **The pull request checklist** asks for a keyboard check, a focus ring, names for controls, and reduced motion.
- **A guide to setting up ADB** in [Set up ADB on an Android TV](docs/devices/android-tv-adb.md), for anyone new to it: developer options, the prompt on the TV, and what to do when it stops working. The editor's ADB note links to it.

## 1.4.0 (2026-12-17)

### First install

- **The Home layout stays level on a new home.** Without a mode helper, scenes or scripts there is no Modes card, so the weather takes its place with the five-day forecast, and the right column ends with the devices beside it instead of leaving a gap under Climate.
- **The Energy card says why it's empty.** A new meter shows a dash and "No use recorded yet" until Home Assistant has recorded its first hour, instead of 0.00 kWh over seven empty bars. A sensor Home Assistant keeps no history for says so, and asks for a meter in kWh that only counts up.
- **Simpler install steps in the readme.** The Marketplace now offers to set Halcyon up right after Install, with no restart.

### Docs

- **A new guide to the visual editor**: the jump bar, the preview sizes, Style, lists you edit as rows, and what still needs YAML.
- **New screenshots of the editor** in Halcyon Modern: adding the dashboard, its settings, Take control, edit mode, the Devices card's form, and the Welcome card's form on a tablet.
- **New pictures of the four layouts**: the wall tablet, phones, rooms and control room.
- **New theme galleries**: the home page, cards, pop-ups and Home Assistant's own pages in all ten themes, light and dark, on a computer and a phone.

### Bug reports

- **`Halcyon.report()` leaves out more.** Addresses, locations, host names, links, IP addresses and media IDs are removed now, under any name ("Postal Code", `postalCode` or `postal_code`), and so is any text with a link or `token=` in it. A phone's geocoded location sensor shows only its name, since its state is the street address.
- **Fewer settings removed by mistake.** A name has to match a whole word, so `mac` removes `mac_address` but keeps `machine_state` and `macro`, and `accessory_mode` stays.
- **It says when it can't copy.** On plain `http://` pages, or while the console has focus, it warns, prints the report to copy by hand and suggests `copy(Halcyon.report())`, instead of leaving the old clipboard to be pasted.
- **The issue form:** the report no longer shows half as code and half as page, it is optional for problems only in the phone or tablet app, and a new field takes the app version and the phone or tablet model.

### Editing cards

- **Every option is in the editor.** Each card's editor ends with **More settings**: every other option the card reads (pop-ups, custom CSS, colour, tariffs, header buttons, titles), as a switch, a number, a text box or a small YAML box. No option needs the code editor anymore.
- **Switches show what the card does.** An option that is on when left out (Weather video, Next five days, Search field) shows as on, and turning it back on leaves it out of the YAML again. "A tab for each room" is a choice: Always, Only on a phone or Never.
- **The preview is the real size.** The preview draws the card at the width it has on the page and scales it to fit, so a card that shows 3 tiles a row on the page shows 3 in the preview too, at its own height. **Mobile**, **Tablet**, **Desktop** and **Wide** above it switch between Home Assistant's own screen sizes, the same as the Screen condition: under 768 px, 768 to 1023, 1024 to 1279, and 1280 and up. Each shows a typical screen of its size (390, 820, 1200, 1600 px, less the sidebar), or your own screen's width when you are on that size; the tooltip says which.
- **Editing on a phone:** the preview sits above the form, at a little under half the screen, with the whole card scaled into it, and the page buttons step aside so Home Assistant's own tab bar (with "+") is the only one at the bottom. Beside the form on a wider screen, the preview is never taller than the dialog.
- **Long YAML boxes scroll inside themselves** in the editor instead of making the form several screens long.

### Editing a dashboard

- **The page you are on can be edited again.** Its tab holds a drag handle and a pencil (the page's settings); both were drawn in the accent colour on the accent pill, so they could not be seen. They now take the pill's text colour, on a phone, a tablet and a wide screen.
- **Calmer frames.** Sections are framed by a soft solid line tinted with the theme's accent instead of dashes, and the frame firms up under the pointer or while a card in it has keyboard focus. The title and badge area matches.
- **Buttons say what they do.** "Add card" is a full-width button at the end of each section and "Create section" shows its name, both in your language (taken from Home Assistant's own label), instead of a lone "+" or icon. "Add title" and "Add badge" read in the theme's text colour.
- **Bigger targets.** A section's move handle and menu are 34px round buttons, a card's menu 36px, the card pencil 44px.
- **Keyboard:** a focused card shows a solid accent frame with a ring (Home Assistant removes the outline); the add buttons, page tabs and section menus show a focus ring too.
- **Fonts follow the theme everywhere in edit mode.** "Add title", "Add badge" and "Add footer" were drawn in Arial.
- **Readable hints on dark themes.** Field hints ("This value will become part of the URL"), the small "Icon" or "Area" label above a picked value and a radio under the pointer used Home Assistant's light-page greys; they take the theme's muted colour now. Inactive tabs in the editors and the preview size switch use the theme's second text colour instead of its muted one. Checked: no text in the page, view, card, section or Add card dialogs below 4.5:1 in Halcyon Night and Modern; the tabs and the preview switch at 6.7:1 or more in all ten themes.
- **Phones:** the page bar scrolls under a soft fade at its end instead of cutting the last tab in half.
- **The dashboard's name while editing** ends in "…" when long, with its pencil (rename) whole after it, instead of the pencil being cut off.
- **The arrow to more tabs** shows its chevron (Home Assistant drew it in a transparent colour, an empty circle), sits centred in the bar and frosts the tab names that scroll under it.

### Layout

- **Sizes follow the space, not the screen.** Paddings and big numbers (energy, power, network, weather, the control and page cards) scale smoothly with the card's width (`clamp()` and container units) instead of jumping at one screen width; the power card's two columns fold to one when they don't fit; the page card moves its header button under the title when the card, not the screen, is narrow. Checked at 360, 430, 600, 820 and 1440px.
- **The devices card grows on any narrow section** (a phone, or the phone preview), so it never scrolls inside itself and traps the page's scroll.
- **Tablets:** a one-column section left alone on the last row, after a full-width one, takes the whole row instead of half.

### Fixes

- **The devices card's switch turns an air conditioner or thermostat on and off** (back in the mode it had), and starts a vacuum or sends it home, instead of opening the details.
- **Style any card without YAML.** Every card's editor has a **Style** section:
  - **Colours:** accent, text on the accent, card background, tiles and fields, text, secondary text and border.
  - **Shape and spacing:** card corners, inner corners, padding, spacing, border width and shadow.
  - **Text:** font, weight and size.
  - **Back to the theme's look** clears it all.
  - **Start from:** Compact, Airy, Flat, Outlined, Soft and round, or Bold sets a few settings at once; change any of them after.
  - Each of the three groups can go back to the theme's on its own.
- **A modern editor.** The card editors and settings take the clean, quiet shape of today's UI kits, in each theme's own colours, corners and weights:
  - Text fields, pickers and dropdowns are outlined boxes on a faint fill, with a soft accent ring when focused.
  - A list of entities (Devices, Chips) is one bordered box with a hairline between rows; "Add entity" is a dashed row below it.
  - Switches are a compact pill (the accent when on); sliders have a 6px track and a knob outlined in the accent; number boxes sit level with their slider.
  - Groups are cards with a hairline; Config, Visibility and Layout are a segmented control; Cancel is an outlined button beside Save.
  - Dropdown menus are a panel with rounded rows and a check beside the chosen one.
  - Settings sit closer together.
- **Almost every setting has a field.** Settings that used to need the code editor are now fields in the visual editor:
  - Lists, such as a panel's buttons, bars, alerts, links, ranked lists and boxes, show as rows you add, edit, drag and delete. A plain entity ID in such a list becomes `{entity: ...}`, which means the same.
  - Settings that hold a few values, such as the energy tariff, the cost sensors, the page's header button, the remote's keys, the weather videos, the welcome card's play action and phone summary, open as a group of fields.
  - The device panel's editor has a "Your own blocks" group, and its camera and icon sit under Linked devices.
  - The page card's shape is a list (16/9, 4/3 and more, or your own), and the network card's look is a list.
  - A value richer than its fields, such as a key that runs a script, still opens in YAML, so nothing is lost.
  - A tariff price typed in the editor works like a number.
- **Colour fields side by side have room to breathe.** Two colours on a row sit further apart, and the quick colours under each fit on one line, so it's clear which dots belong to which colour.
- **The Network card's Today, This week and This month open the whole period.** The pop-up used to show only the download sensor, in GiB with six decimals and under its raw ID. It now has the period's name and total, then what was received and sent, each with its history, written the same way as on the tile.
- **Style on and off.** Cards with things that turn on and off group their colours into **When on** and **When off**, and off tiles can have their own text colour. The preview can show the card with everything on or everything off (**Now**, **On**, **Off**), without touching your devices.
- **A colour for each kind of device.** On the Room and Devices cards, Style > When on > Each kind sets the colour of heating, fan, vacuum, TV and lock tiles. Before, those colours were fixed. The Room and Devices cards add **Each device**, a colour for a single tile, and both now reach tiles that show a status line, which kept their own colour before.
- **Colours while off.** Style > When off now has Each kind and Each device too, so a tile can have one colour while on and another while off. The Off preview shows every tile off, even one with a status line.
- **The editor preview stays steady.** While you drag a colour, other tiles no longer flash a different colour or briefly show their real state.
- **Use theme takes a device's colour off.** In Each device, Use theme now removes that device's own colour, and a device with its own colour no longer shows Theme. A light colour picked for a tile gets dark text without being asked.
- **Colours stay as you pick them.** On a Mac the editor read colours back slightly off (#DD1133 came back as #DB1031) and pushed that into the colour picker while you dragged, so the picker fought you. Colours are now kept exactly as picked, and the picker is left alone while it's open.
- **Style lists only what a card can show.** Options a card has no part for are left out of its editor, such as text on the accent on the Weather card, or tile colours on the Camera card.
- **The Media card's accent works.** The play button on artwork, the power button while the TV is off, and the big Play on the media page now take the accent and its text colour.
- **Padding and Spacing work on every card.** Spacing used to reach only a few cards, and the Vacuum, Room, Light, Sensor, Agenda and People cards ignored Padding. On the Welcome and Weather cards, a tile or secondary text colour picked under Style now reaches the glass on the sky too.
- **An easier Add card.** Previews are drawn at a card's usual width and kept short, so a page card no longer runs for several screens. Four fit in a row where three did, the group with the Halcyon cards comes right after the suggestions, and the group titles stay on top while you scroll.
- **Every part of the example pages can be added on its own.** Search **Add card** for All devices, Home greeting, Wall clock, Compact weather, Network totals, Network page, Ad blocking, Ad blocking page, Server or Server page. Each fills in what it can from your own devices and saves as the usual Halcyon card, so the editor works as before.
- **Tiles and buttons stand out from their card in every theme.** In nine themes the fill used for tiles, buttons and switches inside a card was almost the same colour as the card, so off tiles, mode buttons and the network totals nearly disappeared. Those fills are now a little stronger, about as strong as the rows of a device panel, and keep each theme's tint. Modern, Night, Mission, Tactile, Minimal, Condensed and Monochrome changed; Glass and Mono already stood out.
- **Network details matches the rows around it.** The link at the bottom of the Network card had a solid fill that almost disappeared on some cards. It now has the same light wash as All statistics.
- **Page columns start level.** On a page with a column on the right (Server, Ad blocking), the right column started a little lower than the main one. Both now line up and still stay in view as you scroll.
- **A new Control card takes the whole section width.** It used to start at half a section, which squeezed its rows of buttons into a narrow column. You can still make it narrower in the Layout tab.
- **No stray line under an empty entity list.** "Leave out" in the layout settings, and other lists of entities, showed an empty box as a thin line until you added one.
- **The preview size switch fits on a tablet.** When the preview is too narrow for the names, the switch shows icons only (the names stay in the tooltip and for screen readers) instead of cutting off "Wide".
- **A new colour field.** A swatch that opens the colour picker, the hex code to type or paste, a row of quick colours (the theme's own first), and "Use theme" to go back. Theme colours that are see-through, such as a faint border, show as they look on the card. The fields follow a theme change while the editor is open.
- **Jump to any part of a card's settings.** A bar at the top of the form lists its parts (Basics, Now playing, Style, More settings...) and stays in view while you scroll; a tap opens that part and brings it up. A number shows how many settings each holds.
- **Settings groups say what's inside.** A closed group shows how many of its settings are set, such as "Now playing · 6 set", so you know where to look.

  The fields start at the card's current look, and only changed values are saved, under `look:` (the accent stays `color:` / `color_ink:`). Each value sets the theme's own variables inside that card, so every part of it follows. An accent with no text colour set now gets dark or light text, whichever reads better (before, always dark).
- **The editor preview stays in view.** On a wide screen the preview beside a long form no longer scrolls away.
- **Settings groups inside settings groups open fully.** An open group kept the height it had when it opened, so a group opened inside it spilled over what came next.
- **Switching a device shows that it is working.** Tapping a switch (a device tile, a card's power button, a mode, a switch in a pop-up) puts a soft veil and a spinner over that tile, or over the whole card when the control has no tile, until the device reports its new state (at most 15 seconds). Before, the switch stayed off for a few seconds and then jumped. A second tap while it waits does nothing, so it can't undo the first; a refused command clears the spinner at once.
- **The theme button shows with the header.** When its file loaded after the dashboard header had already drawn, the button waited for the next redraw, which comes only when some device changes (6 to 14 seconds measured in a quiet home); headers already on screen are now redrawn as soon as it loads.
- **An offline device is readable.** Its tile in the devices card was faded as a whole, leaving the name and "Offline" near 2:1; now the icon and switch fade, the tile becomes an outline, and the text stays at 5:1 or better in every theme.
- **Tip lines are readable on dark themes.** The second line under a tip ("Holding the temperature", the weather pop-up's day tip) used the muted colour on a tinted box (3.9:1 in Night); it takes the theme's second text colour, 6.4:1 or better in every theme.
- **The weather pop-up shows its sky** (video or picture) behind the day's banner again; it was drawn behind the banner's own background.

## 1.3.0 (2026-12-16)

### Easier to read

- **Easier to read in every theme.** Text now meets the WCAG AA contrast level (4.5:1 for normal text, 3:1 for large text) in all ten themes, light and dark, on dashboards, Home Assistant's own pages, the Halcyon pop-up and Home Assistant's dialogs.
- **What changed to get there:** grey secondary text is darker in light themes and lighter in dark ones. Tactile, Dot and Condensed write dark text on their bright accent buttons. The coloured tiles in the pop-ups are a shade deeper. Warning text has its own darker yellow (`halcyon-warn-text`), and badges have a text colour that suits each theme (`halcyon-badge-ink`). The welcome card's sky has a darker veil behind the words, and its greeting stops before the sun or moon.
- **Glass dialogs are more solid,** so the dashboard behind them no longer shows through their text. A new token, `halcyon-glass-fill`, sets how solid they are. The Halcyon pop-up in Glass is a clear pane with a sheen and a strong frost (44 px), over a page that darkens towards the bottom instead of blurring.
- **Dialogs in the glass style** keep the page behind them sharp. `halcyon-scrim-filter` brings the frosting back.
- **Removed settings that did nothing:** `halcyon-ambient` and `halcyon-kit`. A theme of your own that still sets them works as before; Halcyon ignores them.

### Themes and loading

- **A theme per dashboard.** In Halcyon's options, give a dashboard its own theme (`halcyon-home=Halcyon Glass`). It shows that way for everyone, in their own light or dark, while other pages keep each person's theme.
- **No Halcyon styling on other themes while the page loads.** Before, if you had used a Halcyon theme in that browser, Halcyon's look covered your current theme for the first few seconds after a reload. It now checks the theme Home Assistant saved in the browser from the first frame.
- **No jump on reload:** a dashboard with its own theme draws with that theme from the first frame, so cards no longer grow a moment after they appear.
- **Faster first draw:** Halcyon's scripts download alongside Home Assistant's own instead of after them.
- **Plays well with other themes' add-ons:** the theme menu steps aside when another theme menu is in the header, and the loading-screen colours are added to any other start-page change instead of replacing it.
- **Follow each person's style:** `halcyon-home=match` in the options shows a dashboard in each person's own Halcyon theme, or in the Halcyon theme with the same style name when they use a theme from another set. The theme menu then changes what the dashboard shows.
- **Font weights follow the theme in every card:** `halcyon-weight-shift` now reaches the cards too, and big numbers on device tiles take `halcyon-num-font`, `halcyon-num-weight` and `halcyon-num-spacing`.
- **`halcyon-less: on`** in a theme of your own hides the extra lines the way Minimal does; it used to be tied to the Minimal style name.
- **Busy tiles match their look:** a busy tile takes the colour of its kind, or the theme's art colour in the styled looks, and switches use the ink colour (the accent in Tactile).

### Phones

- **An app-like phone layout:** `halcyon: { phone_nav: [...] }` in a dashboard's configuration hides the top bar on phones and adds a floating bar of views at the bottom.
- **Welcome card header on phones:** `phone_head: true` puts the date, greeting, theme menu, a bell (`bell`: a page, with a dot while repairs are open) and your initials above the card.
- **A "now" card on phones:** `phone_now` shows inside and outside, what runs, what needs a look and the recent titles as posters while nothing plays.
- **More in the "now" card:** `notes` (rows of your own from a template, such as an AC cleaning itself), `comfort` (colder or warmer than you set it while the AC is off) and `while` on an alert (only while a vacuum is docked, say).
- **No top bar flash:** on a phone the top bar is hidden from the first frame instead of after a moment.
- **A compact player on phones:** a small poster, one line per fact, a thin bar and one row of controls.
- **Fits on phones:** the devices card keeps two readings per tile, page and control cards use less padding, a page card's named button moves under its title, the energy tiles fit their numbers, and a picture slot without `aspect` takes 62% of the screen height.
- **Phones:** when a dashboard's pages have icons, the tabs move to a bar of icons at the bottom, in reach of a thumb. On a computer those tabs show the name only. The page card keeps its card's shape on a phone (`aspect`).
- **Page tabs on a computer show only the name;** the icons stay for the bar at the bottom on a phone.

### Cards

- **Welcome card:** a greeting from a template, recently watched shows from a sensor when nothing plays, and a picture for each part of the day.
- **The welcome card plays:** `player: true` turns it into the player of whatever is on, with the remote beside it. On a phone the remote folds behind a button.
- **Welcome card plays apps too:** `now` (a sensor whose state is the title an app plays, with `status`, `app_id`, `subtitle` and `position` or `anchor`), `now_apps` (`[{id, name, icon, logo}]`) and `now_seek` (a script that returns an app's length and seeks in it). With `lookup: true` the player shows the poster, year, genres, rating, the episode's picture and name, and what comes next. `locale` also sets the clock (`en-GB` gives 24 hours).
- **Welcome card:** a chip takes `path`, so it opens a page instead of a pop-up.
- **Modes card:** runs your scripts and lights the button the dropdown helper points to; `options` renames a dropdown's options.
- **Modes card:** `style: chips` is one sideways row of pills without a panel, for the row under the player on a phone.
- **Devices card:** `colors: false` keeps one accent colour, and a tile can show what its player is playing.
- **Devices card:** `tabs: phone` shows the room tabs on phones only, and a device's written `room` name now groups it when it has no area of its own.
- **Network card:** `lead: speedtest` puts the speed test first.
- **Network card:** `style: totals` (data used per period, received and sent, with `upload` per row) and `style: cards` with `detail: true` (the line with its speed test, traffic over 1 hour, 24 hours or 7 days, data used, and a card of other sensors: `test_every`, `traffic_title`, `traffic_note`, `entities_title`, `entities_path`).
- **Security card:** the button takes `icon` and `icon_on` (shown while it is on).
- **Devices card:** `busy_color` gives a tile its own colour while it is busy, and the switches say what they do to screen readers ("Turn the TV off"); an offline device's switch is dimmed and can't be pressed.
- **Devices card `looks`:** a tile can change its icon and busy colour with its state, such as a pause icon, an app's icon or purple while a vacuum goes home.
- **Time left on an app:** `format: remaining` on a reading from the welcome card's `now` sensor shows the minutes left in the episode or film.
- **Camera card can open a page** (`navigation_path`, or a `tap_action` that navigates, which it used to ignore).
- **Readings as Home Assistant shows them,** with its rounding and units, and `format: bytes`, `format: duration`, `scale`, `precision` and `states` (`{0: OK}`) for sensors that give raw numbers. A device that drops off says "Offline".
- **Names everywhere:** energy devices, network data and the security button take `{entity, name}`.
- **Times follow your profile** (12 or 24 hours) everywhere.

### Whole pages

- **Whole pages from one card:** the energy card with `detail: true` (tiles, day and cheap rate, Today, Week and Month, where it went) and the people card with `detail: true` (the map, a route of 0 to 24 hours, people and places).
- **Whole pages from one card:** `halcyon-page-card` puts any card (a camera, a 3D plan, a device panel) next to a device panel, with a header and a status line.
- **Page card:** `joined` (the side cards share one panel), `button: {style: pill}` (an On or Off pill), `long` and sticky columns. Device panels: a `title` section with an On or Off pill, and `format: short` (9.6k, 1.3M) for any reading.
- **Energy page:** rows and the side panel sized like the rest of the page; the side panel no longer stretches to the bottom; `foot` takes a template.
- **Media page:** the media card with `detail: true` shows what you watched last with Resume, Mark watched and Remove, filters by kind, and Continue watching and Watched.
- **Media page:** `lookup`, `now`, `now_app`, `subtitle`, `status_on`, `status_off`, `play_where`, `icon` and `locale`. The page leads with what is on the TV, with its backdrop, logo and details, then Continue watching with each episode's picture.
- **Media page says what happened.** Play shows "Starting on TV" on its button and a short line at the bottom of the page, and so do Mark watched and Remove (`toast`, `busy`, `toast_off`). `confirm` takes your own words, and `when_watched` changes an action for titles already watched.
- **Looking things up:** `lookup: true` (media card and welcome card) sends titles from this browser to TVmaze, Wikipedia, Wikidata and metahub. Nothing is sent without it. Answers are kept in the browser (the newest 60).
- **Ad blocking page:** device panel blocks `pi_head`, `pi_hint`, `pi_tiles`, `pi_chart` (queries by hour), `pi_lists` (most blocked and most visited), `pi_devices`, `pi_answers` and `pi_types`, plus `watch` (`watch_title`, `watch_note`). They read the new `halcyon/pihole_stats` command, which needs one Home Assistant restart after updating; until then `pihole: {queries, ads, percent, cached, domains}` sensors fill the tiles.
- **Pi-hole lists are gentle on Pi-hole:** one session, logged out when Home Assistant stops, and a pause when Pi-hole says all its sessions are taken.

### Device panels and pop-ups

- **Device panels for anything:** `buttons` (any action, such as pausing ad blocking for 5 minutes), `bars` (readings as bars) and `alerts` (a line while a condition holds).
- **Device panels:** links to other apps, waiting updates, top lists from Pi-hole, machine groups, headings, number steppers, alerts over several sensors, an all-clear line, and tiles that count or show a share.
- **Device panels:** a `camera` section (the live picture), `icon` and `status` for the head, quiet fan speeds first, and targets without a needless ".0".
- **Device panels:** `rooms` (one tap cleans that room with its script, under **Clean one room**), `humidity` (a humidity tile that stays, with a dash, while the sensor is away), and `icon` and `status` for the head of any device. A purifier with a Manual mode shows its speeds only in that mode.
- **A room's temperature:** a device panel for a temperature sensor shows the reading on a comfort scale with the day's low and high, what to do about it, humidity, outside, today and the heater or air conditioner tiles, the last 24 hours as coloured bars with the hours it ran, and a button to its pop-up. Options: `climate`, `climate_name`, `climate_short`, `comfort` (`[20, 24]`), `scale` (`[14, 32]`), `humidity`, `humidity_off`, `locale`. Its blocks are `scale`, `chart` and `control`. Give the sensor `card: control` in `popups` to use it as the pop-up.
- **Icons that fit:** a switch in a device panel without an icon of its own gets one from its name (a leaf for Eco, a lock for Child lock, a monitor for Display, a coil for Extra heat), instead of a plain toggle. An icon you set, or one set in Home Assistant, still comes first.
- **Switches say what they do** ("Turn Air conditioner off" in place of "On or off"), and a device that is away keeps its switch, dimmed.
- **Vacuum parts can be reset.** Each part has a reset button when the vacuum offers one, found by name or set with `reset:`, and it asks first.
- **Page buttons have a name.** A round button without words is read out as "Power" (or your `label`) instead of "Button".
- **Pop-ups of your own:** `popups` on any card (entity to device panel options), `popup` on an `entities` item, `halcyon_popup_options` on a `fire-dom-event` and `Halcyon.popup(id, options)`. A switch or camera with options opens a device panel, and `css` styles one pop-up.
- **TV pop-up:** a hero with what is on in the app's colours, app tiles with logos (`apps` as `{id, name, icon, logo, color}`, `app_icons`, `apps_style: chips`), a lit D-pad and a volume bar. `now`, `now_seek` and `now_apps` show and seek what an app plays.
- **Weather pop-up:** the full forecast (a banner for the day you open, the hours, humidity, sun, wind and rain tiles, and the week). The weather card takes `detail`, `close` and `locale`.
- **Pop-up footer:** a quiet **All settings** line at the end that scrolls with the panel, so it no longer covers the last buttons. `footer: false` hides it, or give it your own words.
- **Pop-ups:** `footer_icon` sets the icon of the line at the end.
- **Device energy panel.** A device on the energy card opens a panel of its own: today and its share of the home, the cost of running it now, a curve over 24 hours, 7 days or 30 days, and the week, month, typical day and peak, with a button to its controls (`control`, `control_path`).
- **Energy devices find their power sensor** by name, so their panel shows the live use and its cost.
- **People and places** open Home Assistant's own dialog with their map and history, unless you give them options.

### Editing cards

- **Card editors are easier to read.** Each option has a short name with a line of help under it, instead of long names with notes in brackets. Related options fold away in groups (such as Now playing, Blocks, Speed test), and pairs sit side by side.
- **Nothing in the editor breaks on richer settings.** Chips and tiles with their own name or icon show their device and keep those settings when you add, remove or reorder them (they used to show "[object Object]"). A setting richer than its field, such as a background for each part of the day, opens as a small YAML box. A message with a template gets a code box that scrolls inside itself.
- **The page card's main card and side panel can be edited** in its editor, as YAML.
- **Editing a dashboard:** the dashboard's name, the pencil and a greyed Undo or Redo are readable on the light top bar, and Save reads as a button before anything changed.
- **Editing on a phone:** when the pages are in the bottom bar, "+" (add a page) is a round button at the end of that bar, instead of sitting alone on a second row at the top.
- **Editing on a tablet:** a card's editor shows the form and the live preview side by side from 700px wide, with the preview staying in view as you scroll (it used to sit a screen or more below the form). While editing, the page tabs are a little tighter so they fit in the bar, and the arrow to tabs past the edge is a round chip.
- **Editing on a wide screen:** pointing at a card while editing lays a light veil over it, with an outline that follows the card's rounded corners, instead of a heavy grey blur that hid which card it was.
- **Fixes:** the "By entity / By card" switch in Add card no longer spills its second tab past the end of the switch.
- **The Home layout settings** (Edit dashboard) use short names with a help line too: Rooms, Leave out, Name in the greeting.
### Docs

- **New guide: [the six-device card](docs/cards/devices.md).** The All devices card from the Home layout, with every option for the status line, readings and pop-ups.
- **New screenshots of the card editor** in the Home layout guide: edit mode on a computer, the Devices card's settings, and the Welcome card's settings on a tablet. A new guide covers phones.
- **The readme is shorter,** with a list of guides. Cards, device panels, the pop-up, phones and making your own each have a page of their own, and the Home layout guide lists every dashboard option.

### Fixes

- **Large device tiles no longer run into each other** on a narrow card with a fixed height, such as the editor's preview. The names under readings show again, and the card scrolls if the tiles don't fit.
- **Fixes:** a sensor's pop-up no longer leaves an empty band under its line; a long value in a pop-up tile (a range like 20–28.8°) fits on a phone; on a tablet the player card grows to show its remote instead of cutting it off; the phone's bottom bar blurs what is under it, so a see-through style such as Glass stays readable; on a phone the Settings list no longer starts under the top bar; the theme menu no longer shows for a moment before another set's menu takes its place; a stat tile's title may run under its gauge instead of cutting off; subview tabs no longer show in the tab bar; a device panel inside a page card's side column no longer collapses; the D-pad's OK sits in the middle; whole watts show without a decimal.

### For contributors

- **A code of conduct and a pull request template,** so the repository's community checklist is complete.
- **A contributor guide,** [CONTRIBUTING.md](CONTRIBUTING.md): where things live, a test setup, the checks to run, the house rules, checklists for a new card, panel block, theme or option, and how pull requests and releases work.
- For contributors: the short-theme rules live in `themes.py` with their own tests (`python3 tests/test_themes.py`), and CI runs them along with a short theme in a real Home Assistant.

## 1.2.0 (2026-12-16)

- **Cards tell you what's wrong.** A card that can't draw shows its name, the error and what to do, instead of staying blank. A missing entity says what to check, a card given the wrong kind of device says so, and a misspelled option gets a hint in the browser console.
- **No more hard refresh after updates.** Each file's address changes with its contents, so a normal refresh gets the new version, in the browser and in the Home Assistant app.
- **Faster when you change Halcyon itself.** After editing a script, reload Halcyon and refresh. No restart needed.
- CI checks that every script parses, that themes set the same values in light and dark, and that the style sheet's blocks are well formed.

## 1.1.1 (2026-12-16)

- **Kiosk follows the address.** A dashboard opened with `?kiosk` stays in kiosk as you move between pages and after a reload. An address without `?kiosk` opens normally.

## 1.1.0 (2026-12-16)

- **Make your own theme in a few lines** with `halcyon-extends`: name a Halcyon theme to start from and set only what you change.
- **Your themes in the theme menu,** after the ten built-in ones. The menu scrolls when the list gets long.
- **Installing without GitHub:** download the release zip and copy `custom_components/halcyon` into your config.

## 1.0.0 (2026-12-16)

The first release: ten themes with light and dark, eighteen cards with visual editors, device panels in the Halcyon pop-up, two ready-made dashboards, Home Assistant's own pages restyled to match, and a theme menu in each dashboard header.
