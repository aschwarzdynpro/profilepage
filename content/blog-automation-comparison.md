# Zwischen Cloud Flow und KI-Agent: die richtige Automatisierungsarchitektur

> **Redaktionsentwurf · 18. Dezember 2026 · Noch nicht veröffentlicht**  
> Zielgruppe: Solution Architects, IT-Leitung und Power-Platform-Teams. Produktgrenzen, Lizenzbedingungen und Preise vor Veröffentlichung anhand aktueller Microsoft-Dokumentation verifizieren.

## Die eigentliche Architekturfrage

Nicht jede Automatisierung braucht einen Agenten. Ein reproduzierbarer, volumenstarker Prozess gehört in eine deterministische Laufzeit. KI ist sinnvoll, wenn unstrukturierte Eingaben verstanden, Entscheidungen unter Unsicherheit vorbereitet oder Menschen dialogorientiert unterstützt werden müssen. **Leitlinie: deterministisch, wo möglich; KI, wo sie echten Mehrwert liefert.**

## Acht Optionen im Vergleich

### 1. Power Automate Cloud Flows
**Stärken:** M365-/Dataverse-Connectoren, Low-Code, Events, Genehmigungen, Solution-ALM.  
**Grenzen/Risiken:** API- und Lizenzlimits, Connector-Abhängigkeiten, unübersichtliche Fehlerbehandlung bei großen Flows.  
**Kosten:** Nutzer-/Prozesslizenzierung und Premium-Connectoren berücksichtigen.  
**Einsatz:** Standardprozesse, Dataverse-Trigger, wiederkehrende Geschäftsvorgänge.

### 2. Copilot Studio Agent Flows
**Stärken:** strukturierte, wiederverwendbare Aktionen im Agentenkontext.  
**Grenzen/Risiken:** Ausführung und Abrechnung im Agentenszenario prüfen; kein pauschaler Ersatz für High-Volume-Cloud-Flows.  
**Einsatz:** klar abgegrenzte Aktionen, die ein Agent gezielt aufruft.

### 3. Copilot Studio Workflows
**Stärken:** KI-nahe Orchestrierung, Verbindung zwischen Verständnis und Aktionen.  
**Grenzen/Risiken:** Reifegrad, Preview-Funktionen, ALM, Observability und Governance je Funktionsstand prüfen.  
**Kosten:** Copilot-Credits und variable KI-Nutzung können dominieren. In einer früheren Produktbetrachtung wurden 0,13 Credits pro deterministischer Aktion genannt; **dies ist kein verifizierter aktueller Tarif**.  
**Einsatz:** geringe bis mittlere Mengen mit echtem KI-Entscheidungsbedarf.

### 4. Copilot Studio Agents
**Stärken:** Konversation, Wissenszugriff, Tools, nutzergeführte Aufgaben.  
**Grenzen/Risiken:** Halluzinationen, Tool-Berechtigungen, Prompt Injection, variable Laufzeiten und Kosten.  
**Einsatz:** Service-Assistenz, Wissensarbeit, Fall-Triage mit Human-in-the-Loop.

### 5. Azure Logic Apps
**Stärken:** Integrationsarchitektur, B2B, Azure-Integration, Monitoring, Infrastructure as Code.  
**Grenzen/Risiken:** Hosting-, Connector- und Betriebsmodell; technische Expertise erforderlich.  
**Kosten:** Consumption/Standard, Ausführungen, Connectoren und Infrastruktur getrennt kalkulieren.  
**Einsatz:** systemübergreifende Enterprise-Integration, SAP/API, B2B.

### 6. Azure Functions
**Stärken:** Code-first, Tests, Git-basierte CI/CD, komplexe Transformationen und Berechnungen.  
**Grenzen/Risiken:** eigener Codebetrieb, Security, Skalierung, Wartung.  
**Kosten:** Hosting, Ausführung, Speicher und Monitoring.  
**Einsatz:** komplexe oder rechenintensive Logik.

### 7. Dataverse Plug-ins / Custom APIs
**Stärken:** transaktionsnahe Businesslogik, klare Datenintegrität, Solution-ALM.  
**Grenzen/Risiken:** Ausführungslimits, synchrone Latenz, Nebenwirkungen und Debugging.  
**Kosten:** Plattformkapazität und Entwicklungs-/Betriebsaufwand.  
**Einsatz:** Validierung, Datenkonsistenz, serverseitige Dataverse-Regeln.

### 8. Microsoft 365 Copilot / deklarative Agenten
**Stärken:** produktivitätsnahe Unterstützung im Arbeitskontext.  
**Grenzen/Risiken:** Berechtigungen, Datenzugriff, Lizenzierung, begrenzte Eignung für transaktionale Backend-Prozesse.  
**Einsatz:** individuelle Wissensarbeit und Assistenz.

## Entscheidungsmatrix

| Use Case | Bevorzugte Technologie | Warum |
|---|---|---|
| Dataverse-Datensatzänderung mit klaren Regeln | Plug-in / Cloud Flow | Transaktionsnähe bzw. Event-Orchestrierung |
| 100.000 standardisierte Vorgänge | Cloud Flow / Logic Apps / Functions | Kosten und Skalierung planbar |
| SAP- oder API-Integration | Logic Apps | Integrations- und Betriebsfunktionen |
| Komplexe Transformation | Azure Functions | Testbarer Code |
| Genehmigungsprozess | Power Automate | Standardisierte Approval-Mechanismen |
| Unstrukturierte E-Mail klassifizieren | Agent/Workflow + Cloud Flow | KI nur für Interpretation |
| Dialogorientierter Kundenservice | Copilot Studio Agent | Konversation und Tool-Aufrufe |
| KI-gestützte Fallbearbeitung | Agent + Agent Flow/Workflow | Begründete Entscheidung und begrenzte Aktion |
| Persönliche M365-Assistenz | Microsoft 365 Copilot | Integration in Arbeitskontext |
| Hybrider Enterprise-Prozess | Agent + Flow + Logic Apps + Plug-in | Saubere Verantwortungstrennung |

## Kosten: drei Volumenszenarien

Beispielannahme: **fünf deterministische Aktionen pro Ausführung**, rein illustrativer Satz **0,13 Credits je Aktion**, **ohne KI-Token, Agent Nodes, zusätzliche Connector-/Plattform-/Hostingkosten**.

| Ausführungen | Aktionen | Rechenwert in Credits |
|---:|---:|---:|
| 1.000 | 5.000 | 650 |
| 10.000 | 50.000 | 6.500 |
| 100.000 | 500.000 | 65.000 |

**Wichtig:** Credits sind keine Euro. Der tatsächliche Eurobetrag hängt von den jeweils gültigen Lizenz- und Abrechnungsbedingungen ab. Diese Modellrechnung ist kein Angebot und kein belastbarer Produktpreis. KI-Knoten können die Kosten erheblich verändern.

## Architektur-Checkliste

- **Determinismus:** Muss dasselbe Input stets zum selben Output führen?
- **Volumen/Latenz:** Welche Lastspitzen und SLA gelten?
- **ALM/CI/CD:** Lösungen, Versionsverwaltung, automatisierte Tests, Deployment und Rollback.
- **Security/Governance:** Identitäten, Least Privilege, DLP, Datenresidenz und Freigaben.
- **Monitoring:** Run-History, Application Insights, Korrelation, Retries und Dead-Letter-Konzept.
- **Wartbarkeit:** Fehlerbehandlung, Ownership, Dokumentation und Kostenkontrolle.

## Praxisbeispiel: Eingang einer Serviceanfrage

1. Eingang per E-Mail oder Portal; Cloud Flow nimmt das Ereignis an.
2. Nur bei unstrukturierter Anfrage klassifiziert KI Anliegen und Priorität; unsichere Fälle gehen zur manuellen Prüfung.
3. Dataverse speichert den Case; Plug-ins validieren geschäftskritische Regeln.
4. Logic Apps integriert externe Systeme, wenn erforderlich.
5. Ein Agent erklärt den Status und kann freigegebene Aktionen auslösen.
6. Telemetrie korreliert den Ablauf; Verbrauch und Fehlerraten werden überwacht.

## Fazit

**Agents sind kein Ersatz für Integrations- und Automatisierungsplattformen.** Eine robuste Architektur kombiniert die Werkzeuge: KI für Verstehen und Assistenz, Cloud Flows für Business-Orchestrierung, Logic Apps für Integration, Functions für Code und Plug-ins für transaktionsnahe Regeln.

### Redaktionelle Prüfung vor Veröffentlichung
- Aktuelle Produktbezeichnungen und GA-/Preview-Status abgleichen.
- Copilot-Credit-Tarife und Beispielkalkulation gegen offizielle Preisseiten prüfen.
- Solution-ALM und CI/CD für eigenständige Copilot-Studio-Workflows validieren.
- Quellenlinks, SEO-Metadaten und ggf. englische Übersetzung ergänzen.
- Erst nach fachlicher Freigabe in die öffentliche Blog-Navigation und Feeds übernehmen.
