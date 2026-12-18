# Voice Bots, generative Voice Agents, Teams Phone oder externe CTI? Telefoniearchitekturen für Dynamics 365 im Vergleich

> **Redaktionsentwurf · 18. Dezember 2026 · Nicht veröffentlicht**  
> Zielgruppe: Solution Architects, Contact-Center-Verantwortliche und IT-Entscheider. Lizenzpreise, Kontingente und Produktgrenzen vor Veröffentlichung anhand aktueller Microsoft-Preislisten und Product Terms prüfen.

## Die eigentliche Architekturentscheidung

Ein Contact Center besteht nicht aus einem einzelnen „Voice Bot“. Zu unterscheiden sind (1) PSTN/Carrier und Rufnummern, (2) Contact-Center-Plattform für Queues, Routing, Aufzeichnung und Agent Desktop, (3) Dialog-/IVR-Laufzeit, (4) generative KI für Antworten und Aktionen sowie (5) CRM-Integration. Diese Schichten lassen sich teilweise kombinieren. **Teams Phone, Dynamics 365 Contact Center und Copilot Studio sind keine austauschbaren Einzellizenzen.**

## Vier Referenzarchitekturen

### 1. Klassische IVR / regelbasierter Voice Bot
**Ablauf:** PSTN → Contact-Center-Voice-Kanal → Sprachmenü/DTMF oder vorgegebene Themen und Dialoge → Dataverse-Abfrage über gesicherte Aktion → Queue/Agent.  
**Standard:** Vorab definierte Dialogpfade, Intent-/Menüführung, Weiterleitung und konfigurierbare Routingregeln, abhängig von konkreter Voice-/Bot-Konfiguration.  
**Vorteile:** Kontrollierbare Antworten, nachvollziehbare Testfälle, vorhersehbare Prozesse.  
**Grenzen:** Hoher Pflegeaufwand bei vielen Intents, schwächer bei freien Fragen und unstrukturiertem Wissen.  
**Lizenzfragen:** Dynamics 365 Contact Center Voice bzw. Digital + Voice, Agentenlizenzen, inkludierte IVR-/Bot-Kapazität, Telefonie- und PSTN-Kosten; mögliche zusätzliche Copilot-Studio-Nutzung getrennt prüfen.

### 2. Generativer Voice Agent mit Copilot Studio
**Ablauf:** PSTN → Voice-/Contact-Center-Eingang → generativer Voice Agent → Knowledge Grounding / Actions / Dataverse oder API → bestätigte Antwort oder Übergabe an Agent mit Kontext.  
**Standard vs. Ausbau:** Generative Antworten aus freigegebenen Wissensquellen, strukturierte Tools/Aktionen und konfigurierbare Eskalation; Authentifizierung, sensible Transaktionen, Human-Handoff und Echtzeitdaten erfordern gesondertes Design.  
**Vorteile:** Natürliche Sprache, flexiblere Anliegen, weniger starre Dialogbäume.  
**Risiken:** Ungesicherte Antworten, Prompt Injection, Latenz, Kostenvariabilität, PII/DSGVO, Ausfallszenarien.  
**Lizenzfragen:** Contact-Center-/Voice-Kanal, Copilot-Studio-Credits und gegebenenfalls generative Voice-Metering-Stufen, Telefonie, Wissensquellen und weitere Dienste. Nicht doppelt zählen, wenn Kontingente enthalten sind.

### 3. Teams Phone mit Dynamics-Integration
**Ablauf A:** Teams Phone + PSTN/Calling Plan/Operator Connect/Direct Routing → Teams Client → Dynamics-Kontext via geeigneter Integration.  
**Ablauf B:** Teams Phone als Telefonieinfrastruktur für Dynamics 365 Contact Center, soweit im konkreten Produkt-/Tenant-Setup unterstützt.  
**Vorteile:** Vorhandene Teams-Infrastruktur und Identitäten, gute interne Erreichbarkeit.  
**Grenzen:** Teams Phone allein liefert kein vollwertiges Contact Center mit allen CCaaS-Funktionen. CRM-Screen-Pop, Routing, Recording, Analytics und Bot-Funktionen müssen je Integrationsweg geprüft werden.  
**Lizenzfragen:** Teams Phone und Basislizenz, PSTN-Anbindung, gegebenenfalls Contact-Center-Lizenzen, Integrationsprodukt und Compliance-Recording.

### 4. Externe CCaaS / CTI-Integration
**Ablauf:** Carrier → Genesys Cloud / NICE CXone / anderes CCaaS → IVR/Bot/Queue → Agent → Dynamics 365 via Channel Integration Framework oder zertifizierte Anbieterintegration.  
**Vorteile:** Bestehende Carrier-/Contact-Center-Verträge, Spezialfunktionen, internationale Routing- und WFM-Anforderungen.  
**Grenzen:** Zwei Administrations-/Datenwelten, Integrationsabhängigkeit, Synchronisation von Identitäten, Aufzeichnungen und Gesprächskontext.  
**Lizenzfragen:** CCaaS-Agenten und Nutzungsgebühren, PSTN, Bot/AI-Add-ons, CRM-Connector, Dynamics-Lizenzen, Implementierung/Betrieb.

## Derselbe Anruf in allen Varianten

**Szenario:** Ein Kunde ruft an, möchte den Status eines Servicefalls wissen und bei Bedarf mit einem Menschen sprechen.

1. **Identifikation:** Telefonnummer allein ist kein belastbarer Identitätsnachweis. Bei personenbezogenen Daten zusätzliche Authentifizierung.
2. **Fallzuordnung:** Gesicherter Zugriff auf Dataverse-Case über API/Tool mit Least Privilege.
3. **Antwort:** Klassisch: deterministische Statusvorlage. Generativ: verständliche Formulierung ausschließlich aus verifizierten Falldaten und freigegebenem Wissen. Teams/CTI: Agent erhält Kontext, Automatisierung optional.
4. **Übergabe:** Queue, Gesprächs- und Fallkontext, Consent/Recording-Status, Fehler- und Fallbackpfad.
5. **Nachbereitung:** Aktivität/Transkript nur gemäß Datenschutzkonzept, Aufbewahrungs- und Löschfristen.

## Vergleichsmatrix (Architekturbeurteilung, nicht Herstellerzusage)

| Kriterium | Klassischer Voice Bot | Generativer Voice Agent | Teams Phone + CRM | Externe CCaaS/CTI |
|---|---|---|---|---|
| Freie natürlichsprachliche Fragen | Begrenzt | Stark, mit Grounding | Ohne Zusatzbot begrenzt | Anbieter-/Bot-abhängig |
| Deterministische Statusauskunft | Sehr gut | Gut mit strikt begrenzten Tools | Über Agent/Integration | Über IVR/Integration |
| Standardisierte IVR | Kernfunktion | Mit definierten Dialogen kombinierbar | Nicht allein gleichwertig | Häufig Kernfunktion |
| Menschliche Übergabe | Contact-Center-Routing | Explizit designen | Teams/Integration | CCaaS-Routing |
| CRM-Kontext | Native/konfigurierbar | Tool-/Handoff-Design | Integrationsabhängig | Connector-/CIF-abhängig |
| Kostencharakter | Agenten + Voice/PSTN + IVR-Nutzung | Agenten + Voice/PSTN + KI-Nutzung | Benutzer + PSTN + Integration | CCaaS + PSTN + Connector + KI-Optionen |
| Hauptrisiko | Dialogpflege | Antwortqualität, Latenz, variable Kosten | Feature-Gap zum Contact Center | Vendor-Lock-in, Integrationskomplexität |

## Lizenz- und Kostenmodell: keine Scheingenauigkeit

**Vorläufige, noch zu verifizierende Recherchewerte aus der Redaktionsdiskussion:** Dynamics 365 Contact Center Voice 82,30 € je Benutzer/Monat, Teams Phone Standard ab 8,70 € je Benutzer/Monat, mögliches IVR-Inklusivkontingent von 2.000 Minuten je Contact-Center-Voice-Nutzer/Monat; Copilot Studio Voice-Stufen mit 10 / 35 / 75 Credits je Minute (Classic / GenAI / Premium GenAI). **Diese Angaben sind keine verbindlichen Angebote und dürfen erst nach Abgleich mit den am Veröffentlichungstag geltenden Product Terms, Regionen, SKU-Bundles und Metering-Regeln als gültige Preise veröffentlicht werden.** Credits sind keine Euro; der Credit-Preis und enthaltene Kontingente sind separat zu ermitteln.

### Rechenannahmen
- 1.000 / 10.000 / 100.000 eingehende Anrufe pro Monat.
- Durchschnittlich 4 Minuten pro Anruf → 4.000 / 40.000 / 400.000 Gesprächsminuten.
- Beispiel: 60 % automatisiert, davon 3 Bot-Minuten je automatisiertem Anruf → 1.800 / 18.000 / 180.000 Bot-Minuten.
- 20 / 50 / 200 Agenten als **frei gewählte Modellannahmen**, keine aus Anrufzahlen ableitbaren Personalbedarfe.

| Anrufe/Monat | Gesprächsminuten | Bot-Minuten (Modell) | Classic Credits bei 10/Min. | GenAI Credits bei 35/Min. | Premium Credits bei 75/Min. |
|---:|---:|---:|---:|---:|---:|
| 1.000 | 4.000 | 1.800 | 18.000 | 63.000 | 135.000 |
| 10.000 | 40.000 | 18.000 | 180.000 | 630.000 | 1.350.000 |
| 100.000 | 400.000 | 180.000 | 1.800.000 | 6.300.000 | 13.500.000 |

**Achtung:** Die Credit-Spalten sind Brutto-Verbrauchsbeispiele ohne Abzug von inkludierten Kapazitäten und ohne Prüfung, ob die betreffende Abrechnungsstufe im jeweiligen Szenario tatsächlich greift. Nicht zusätzlich zu pauschal inkludierten Minuten berechnen.

**Gesamtkosten pro Monat =** Benutzer-/Agentenlizenzen + PSTN/Carrier + nicht inkludierte Voice-/Bot-/KI-Nutzung + CRM-/CTI-Connector + Aufzeichnung/Speicherung/Monitoring + anteilige Implementierung und Betrieb. Für eine belastbare TCO über 12/36 Monate müssen tatsächliche Angebote, Routingprofile, Gesprächsdauer, Abbruchquoten und Eskalationsraten vorliegen.

## Entscheidungslogik

- **Feste Menüs, einfache Statusauskunft, hohes Volumen:** klassische IVR zuerst prüfen.
- **Breite natürlichsprachliche Wissensanfragen:** generativer Voice Agent mit Grounding, Tool-Grenzen und Handoff.
- **Mitarbeitertelefonie mit CRM-Kontext:** Teams Phone + geeignete CRM-Integration; Contact-Center-Anforderungen separat prüfen.
- **Bestehende Enterprise-CCaaS-Landschaft:** externe Integration gegen Migrationskosten und Funktionsbedarf abwägen.
- **Hybrid:** regelbasierte Authentifizierung/Transaktionen, generative Wissensdialoge und menschliche Eskalation kombinieren.

## Architektur- und Sicherheitscheckliste

Mandanten- und Datenresidenz; DSGVO und Aufzeichnungs-Einwilligung; Rollen und API-Berechtigungen; Knowledge-Grounding; Auditierbarkeit; Gesprächs-Latenz; DTMF/Spracherkennung; Barrierefreiheit und Mehrsprachigkeit; Retry/Fallback bei KI-/API-Ausfall; Rufnummern-/Carrier-Strategie; ALM und Environment-Trennung; Testfälle und Regression; Monitoring von Containment, AHT, FCR, CSAT und Kosten pro gelöstem Anliegen.

## Quellen zur redaktionellen Verifikation

- [Microsoft Dynamics 365 Contact Center – Produkt und Preise](https://www.microsoft.com/de-de/dynamics-365/products/contact-center)
- [Microsoft Teams Phone – Produkt und Preise](https://www.microsoft.com/de-de/microsoft-teams/microsoft-teams-phone)
- [Microsoft Copilot Studio – Preise](https://www.microsoft.com/de-de/microsoft-copilot/microsoft-copilot-studio)
- [Microsoft Learn: Dynamics 365 Contact Center](https://learn.microsoft.com/dynamics365/contact-center/)
- [Microsoft Learn: Copilot Studio](https://learn.microsoft.com/microsoft-copilot-studio/)
- [Microsoft Learn: Channel Integration Framework](https://learn.microsoft.com/dynamics365/channel-integration-framework/)

**Offene Prüfpunkte vor Veröffentlichung:** exakte SKU-Namen und Berechtigungen, aktuelle deutsche Listenpreise, IVR-Inklusivkontingente, tatsächliche Copilot-Credit-Metering-Regeln, Teams-Phone-Contact-Center-Supportmatrix, Anbieter-/Connector-Lizenzen und regionale PSTN-Konditionen.
