# Philippes Welt

Im Projekt-Hauptordner:

    npm install
    npm run dev
    npm run build

Die Vorschau läuft unter http://localhost:5173/world/. Der gemeinsame Build enthält die Hauptseite und alle Stationen; der bestehende GitHub-Pages-Workflow veröffentlicht sie beim nächsten Deployment.

Direkte Adressen:
- /fussball/ und /world/football/ – Weiterleitung zu Goofy Ahh Penalties
- /beatmanager/ – Beat-Station
- /whiteboard/ – Projektboard

Die Fussball-Adressen führen weiterhin zum Spiel Goofy Ahh Penalties. Im Raum zeigen ein offener Fussballspind und Fotos Philippes Hobby beim FC Brugg. Ein Poster an der Spindtür zeigt das gemeinsam mit Florian Halter entwickelte Spiel Goofy Ahh Penalties. Am Spind öffnet die Interaktion das Spiel. Beim Zurückkehren aus den Stationen öffnet sich der Raum ohne Intro oder Ladebildschirm. Die Stationen sind auch direkt im Raum erreichbar. Desktop: WASD oder Pfeiltasten bewegen, Shift rennen, Maus umsehen, E interagieren und Leertaste springen. Schwebende Markierungen mit Namensschildern (z. B. Fussball, Beat-Studio, Whiteboard) zeigen, wo etwas geöffnet werden kann; die nächste leuchtet auf. Die Couch hat keine Markierung. Die Beat-Ecke hat Akustikpaneele und ein Leuchtschild, neben der Couch steht eine Stehlampe, am Schreibtisch steht ein Bürostuhl und am Beat-Studio ein Hocker (world/src/seating.ts), und durch das Fenster in der Rückwand sieht man je nach Uhrzeit des Besuchers Tag, Dämmerung oder Nacht (world/src/daylight.ts) über einem 3D-Tal mit Fluss, Dorf, Wald und Alpen (world/src/landscape.ts). Die Pflanzen bewegen sich leicht, und der Laptop in der Beat-Ecke geht erst an, wenn man näher kommt. Der Fussball auf dem Boden lässt sich wegkicken, indem man hineinläuft, die Wanduhr zeigt die echte Uhrzeit, der Kaffee dampft und im Fenster gibt es Sternschnuppen (world/src/life.ts). Schreibtisch-, Hänge- und Stehlampe lassen sich mit E schalten, wenn man sie anschaut (world/src/lamps.ts). Der Monitor zeigt abwechselnd die Begrüssung und die aktuellen Projekte (world/src/desk-screen.ts). Die Spindtüren sind angelehnt und gehen beim Näherkommen auf, das Leuchtschild flackert kurz beim Einschalten, der Bürostuhl dreht sich beim Vorbeilaufen leicht, und Schritte klingen auf dem Teppich weicher. Im Menü (Esc) lassen sich Grafikqualität und Blickempfindlichkeit einstellen; die Empfindlichkeit bleibt im Browser gespeichert. Auf dem Handy links unten mit dem Joystick bewegen (er erscheint dort, wo der Daumen aufsetzt; über den Rand hinaus gezogen rennt man), mit dem runden Pfeil-Knopf rechts unten springen und zum Umsehen auf der Szene ziehen (world/src/joystick.ts). Beim ersten Besuch auf dem Handy zeigt ein kurzes Tutorial diese Gesten nacheinander (world/src/tutorial.ts); im Menü startet «Steuerung zeigen» es erneut. In den 3D-Stationen die Schaltflächen auf dem Bildschirm anklicken oder antippen; Escape oder „Zurück in den Raum“ beendet die Ansicht. In der Beat-Station funktionieren zusätzlich Leertaste, Pfeiltasten und F für eine lokale Datei. Auf dem Projektboard öffnet N die Eingabe einer lokalen Notiz. Mit /world/?spawn=desk entfällt das Intro.

Die Beat-Station unter /beatmanager/ zeigt hinter dem Studio dieselben Akustikpaneele und dasselbe Leuchtschild wie die Beat-Ecke im Raum (createAcousticWall in world/src/atmosphere.ts).

## Beats und Projekte

Audiodateien in public/beats ablegen und in world/src/data.ts in beats mit URL /beats/dateiname eintragen.

Die öffentlich sichtbaren laufenden Projekte stehen in world/src/projects.ts. Zusätzliche Notizen auf dem Board bleiben nur im jeweiligen Browser und werden nicht veröffentlicht.

## Aufbau des Codes

- `main.ts` verbindet alles: Ankunft, Menü, Blick, Tasten, Stationen und die Bildschleife.
- `walker.ts` (Laufen, Springen), `collision.ts` (Hindernisse), `joystick.ts`, `tutorial.ts`, `sounds.ts` und `storage.ts` erledigen je eine Aufgabe.
- `room.ts` baut den Raum aus den einzelnen Bereichen zusammen: `football*.ts`, `music-studio.ts`, `project-board.ts`, `atmosphere.ts`, `decor.ts`, `furnishings.ts`, `seating.ts`, `life.ts`, `lamps.ts`, `desk-screen.ts`, `daylight.ts` und `landscape.ts`.
- `three-helpers.ts` im Hauptordner enthält die Bausteine, die alle 3D-Seiten teilen (Quader, Texturen, Modelle einpassen).

Neue Möbel brauchen einen Eintrag in `collision.ts`, sonst kann man hindurchgehen.

Der KI-Assistent und eigene Beats sind noch nicht umgesetzt.
