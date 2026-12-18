# Release Planning für Dataverse: vom Working-Solution-Backlog zum kontrollierten Core-Release

> **Redaktionsentwurf · 18. Dezember 2026 · Nicht veröffentlicht.** Dieser Beitrag beschreibt eine erprobungsorientierte Architekturhypothese aus der Projektpraxis. Die dargestellten Abläufe und Validierungsregeln sind als Zielbild zu verstehen, nicht als bereits produktiv nachgewiesene Implementierung.

## Das eigentliche Release-Problem

Zehn Tickets werden in einem Sprint entwickelt, acht fachlich abgenommen. Die Entwicklungsumgebung enthält aber alle zehn Änderungen. Wie entsteht daraus ein Release, das wirklich nur die acht freigegebenen Änderungen enthält?

In Dynamics 365 CE und Dataverse ist eine Solution keine unabhängige Code-Branch. Mehrere Working Solutions können dieselbe Komponente referenzieren. Wenn Ticket A ein Account-Formular erweitert und Ticket B gleichzeitig einen unfertigen Abschnitt in demselben Formular baut, kann der Export von A bereits Änderungen aus B enthalten. Ein einfacher Filter nach Ticket- oder Solution-Namen löst das nicht.

Meine Arbeitshypothese: Release-Planung, technische Artefakterstellung und Transport sollten als getrennte Verantwortlichkeiten behandelt werden. Der Layer Updater bleibt ein Werkzeug für gezielte TEST-Deployments; er entscheidet nicht, was fachlich in Produktion darf.

## Architektur: drei Ausbaustufen

### Stufe 1: Release Planning & Validation in der Solution Administration Console

Die bestehende Code App erkennt Working Solutions und verknüpft sie über die DevOps-ID mit Work Items. Daraus entsteht ein Release-Planer:

1. Release mit Name, Zielversion und Beschreibung anlegen.
2. Working Solutions samt Work Items, Owner, Status und Komponentenbestand anzeigen.
3. Per Mehrfachauswahl Solutions einem Release zuordnen.
4. Freigaben und Überschneidungen prüfen; Blockaden sichtbar machen.
5. Plan mit Auswahl, Prüfergebnis, Zeitstempel und Verantwortlichen speichern und erneut validieren.

**Wichtig:** Diese Stufe ist ausschließlich Planung. Sie mergt keine Solutions, exportiert nichts und startet kein Deployment. Ein gespeicherter Plan ist noch kein garantiert sauberes Release-Artefakt.

### Stufe 2: Release Builder in der bestehenden DEV

Der freigegebene Plan steuert das Zusammenstellen einer Release-Solution beziehungsweise des Core-Releases in der bestehenden DEV-Umgebung. Die vorhandenen Merge- und Deployment-Funktionen der Console werden dafür wiederverwendet, nicht parallel neu gebaut.

Vor einem Build wird erneut geprüft, ob sich Working Solutions oder Komponenten seit der Planung verändert haben. Konflikte und nicht freigegebene Inhalte führen zu einem Stopp. Gerade weil DEV gemeinsam genutzt wird, kann ein Build aus DEV nicht generell garantieren, dass jede Änderung unabhängig isolierbar ist. In solchen Fällen wird der Release zurückgestellt oder die Entwicklung organisatorisch getrennt. Die Pipeline übernimmt anschließend den validierten Artefakttransport nach TEST und PROD.

### Stufe 3: isolierte Build-Umgebung

Erst als späterer Ausbauschritt wird eine separate Build-Umgebung aus einer kontrollierten, geeigneten Unmanaged-Baseline aufgebaut. Dort werden ausgewählte, nachweislich getrennte Artefakte zusammengesetzt und geprüft. **Eine bloße Kopie der laufenden DEV ist keine Isolation:** Sie kopiert auch unfertige Änderungen. Ebenso wenig kann eine separate Umgebung ein bereits vermischtes Formular automatisch entflechten.

## Konfliktregel statt Delta-Analyse

Es gibt ausdrücklich **keinen inhaltlichen Delta-Vergleich von Formularen**. Die Validation Area ermittelt Komponentenüberschneidungen anhand von Component Type und Component ID sowie Abhängigkeiten. Taucht dasselbe Formular in einer freigegebenen und einer nicht freigegebenen Working Solution auf, wird das betroffene Formular nicht für den Release zugelassen. Kann es nicht sicher getrennt werden, blockiert die betroffene Solution beziehungsweise der Release.

Beispiel:

| Ticket | Working Solution | Komponente | Fachlich abgenommen |
| --- | --- | --- | --- |
| A | WS-101 | Account-Formular | Ja |
| B | WS-102 | Account-Formular | Nein |
| C | WS-103 | Quote-Plugin | Ja |

Das Quote-Plugin kann grundsätzlich eingeplant werden. Das Account-Formular bleibt gesperrt, obwohl A freigegeben ist. Ein grüner Work-Item-Status allein hebt die technische Sperre nicht auf. Überschneidungen sind konservative Warnsignale; ein komponentenbasierter Check ist kein Beweis dafür, dass ein exportiertes Paket frei von fremden Änderungen ist.

## Zuständigkeiten

| Baustein | Verantwortung | Nicht seine Aufgabe |
| --- | --- | --- |
| Solution Administration Console | Release-Auswahl, Work-Item-Verknüpfung, Konfliktübersicht, Freigabeprotokoll | XML-Transporttricks |
| Validation Gate | Einheitliche Prüfregeln, nachvollziehbare Blocker | Fachliche Freigaben eigenmächtig erteilen |
| Release Builder | Aus einem validierten Plan ein kontrolliertes Artefakt erstellen | Nicht freigegebene Formularänderungen per Delta herausrechnen |
| Layer Updater | Gezielte Working-Solution-Transporte unter Core-Identität nach TEST | Release-Governance |
| Deployment-Pipeline | Import, Status, Prüfungen, Freigabegates, Audit-Trail | Fachliche Ticket-Auswahl |

Die Regeln sollten später in einem gemeinsamen Dienst liegen, den sowohl Code App als auch Pipeline aufrufen. Sonst ließe sich ein rotes UI-Gate durch direkten Pipeline-Start umgehen.

## Grenzen und Risiken

**Geteilte Komponenten:** Dataverse-Solutions isolieren nicht die Bearbeitung einzelner Formularbestandteile. Bei Konflikten konservativ blockieren, nicht automatisch „bereinigen“.

**Abhängigkeiten:** Eine formal konfliktfreie Auswahl kann zusätzliche Komponenten voraussetzen. Dependency Checks bleiben notwendig.

**Veränderliche DEV:** Zwischen Planung und Export kann sich der Komponentenstand ändern. Eine erneute Validierung unmittelbar vor dem Build ist Pflicht; perspektivisch wird ein unveränderliches Artefakt mit Prüfsumme dokumentiert.

**Core-Baseline:** Ein vollständiger Core-Export aus DEV darf keine nicht freigegebenen Komponenten enthalten. Der Plan allein garantiert das nicht.

**Performance:** Partielle Core-Imports können Auswirkungen auf spätere vollständige Importe haben. Beobachtete Laufzeiten sollten gemessen werden; die interne Microsoft-Delta-Logik ist damit nicht belegt.

## Fazit

Das interessante Architekturprinzip ist nicht ein besonders intelligenter Solution-Export, sondern eine klare Release-Grenze. Erst planen und Konflikte erkennen, dann in DEV ein kontrolliertes Artefakt bauen, später bei Bedarf den Build isolieren. Der Layer Updater bleibt bewusst klein. Eine gemeinsame Release-Governance verbindet die Werkzeuge, ohne deren Verantwortlichkeiten zu vermischen.
