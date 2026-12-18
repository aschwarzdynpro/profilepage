# Dynamics 365 CE und SAP S/4HANA: Kunden und Angebote integrieren

> **Redaktionsentwurf, 18.12.2026.** Nicht veröffentlicht. Beispielarchitekturen; keine Kundendaten. Produkt- und Lizenzdetails vor Veröffentlichung prüfen.

## Erst den Prozess klären, dann die Technologie

Für zwei typische Integrationsfälle – Kundenstammdaten und Angebote – würde ich nicht automatisch dieselbe Architektur einsetzen. Bei Stammdaten stehen Datenhoheit, Änderungen und Konflikte im Vordergrund. Bei Angeboten sind die fachliche Freigabe, die vollständige Übergabe und die Vermeidung doppelter SAP-Belege entscheidend.

**Annahmen:** Dynamics 365 CE ist die Vertriebsoberfläche. SAP S/4HANA führt kaufmännische Stammdatenattribute, Preise und nachgelagerte Prozesse. Die konkrete SAP-Edition, API-Freigaben, Integrationsplattform und Volumina sind noch offen.

## Szenario 1: Kundenstammdaten (Dataverse Account ↔ SAP Business Partner)

„Bidirektional“ darf nicht heißen, dass beide Systeme dieselben Felder ohne Regel überschreiben. Ich würde die Datenhoheit **pro Feldgruppe** festlegen. CE kann beispielsweise vertriebliche Attribute führen, SAP abrechnungsrelevante Angaben. Account-GUID und SAP-Business-Partner-ID brauchen eine eindeutige, dauerhaft gespeicherte Zuordnung. Business-Partner-Rollen und Gesellschaftsbezug sind ausdrücklich zu berücksichtigen.

### Integrationsmuster

- **Power Automate:** geringer Einstieg, gute Dataverse-Anbindung; bei hohem Volumen, komplexen Fehlerpfaden und langfristigem Betrieb Grenzen prüfen.
- **Azure Logic Apps:** Integrationsorchestrierung, Retry, Monitoring und Azure-Anbindung; Connector-/Hostingkosten und SAP-Konnektivität klären.
- **Azure Functions + Service Bus:** flexible Transformationen, testbarer Code und zuverlässige Queue-Verarbeitung; mehr Entwicklungs- und Betriebsaufwand.
- **SAP Integration Suite:** SAP-nahe APIs und Integrationsbetrieb; wirtschaftlich besonders interessant, wenn die Plattform bereits vorhanden ist.

### Architektur-Durchstich

```mermaid
flowchart LR
  CE[Dataverse Account] --> E[Change Event / Outbox]
  E --> Q[Service Bus Queue]
  Q --> I[Mapping + Feld-Ownership]
  I --> SAP[S/4HANA Business Partner API]
  SAP --> M[ID-Mapping + Sync-Status]
  M --> CE
  SAP --> R[SAP-Änderungsereignis]
  R --> I
```

Beispiel eines **unvollständigen**, bewusst reduzierten Business-Partner-Payloads; das konkrete SAP-API-Schema ist editionsabhängig:

```json
{
  "BusinessPartnerCategory": "2",
  "OrganizationBPName1": "Muster GmbH",
  "SearchTerm1": "MUSTER"
}
```

| Technisches Feld | Zweck |
|---|---|
| `crmAccountId` | CE-Primärschlüssel |
| `sapBusinessPartnerId` | SAP Business-Partner-Schlüssel |
| `sourceSystem` | Vermeidet Rückkopplung |
| `lastSyncedVersion` | Erkennung überholter Änderungen |
| `syncStatus` | Pending, Completed, Failed |

**Fehlerfall:** SAP ist nicht erreichbar. Die Nachricht bleibt persistent, wird begrenzt erneut verarbeitet und bei dauerhaftem Fehler in einer Dead-Letter-Queue abgelegt. Monitoring zeigt Datensatz, Ursache und Replay-Option. Konflikte werden nicht blind per „last write wins“ gelöst.

### Entscheidungsmatrix: Kunden

Skala 1–5; höher ist unter den **angenommenen Rahmenbedingungen** günstiger. Gewichtung und Punkte sind Architektururteile, keine gemessenen Produktwerte. Annahme: mittleres Volumen, Azure vorhanden, SAP Integration Suite nicht bereits lizenziert.

| Kriterium | Gewicht | Power Automate | Logic Apps | Functions + Queue | SAP Integration Suite |
|---|---:|---:|---:|---:|---:|
| Zuverlässige asynchrone Verarbeitung | 30 % | 3 | 5 | 5 | 5 |
| Monitoring und Wartung | 20 % | 3 | 4 | 3 | 4 |
| Implementierungsaufwand | 20 % | 5 | 4 | 2 | 3 |
| Skalierung | 15 % | 3 | 4 | 5 | 4 |
| Kosten-/Lizenzpassung | 15 % | 4 | 4 | 3 | 2 |
| **Gewichtete Bewertung** | **100 %** | **3,55** | **4,25** | **3,70** | **3,80** |

**Empfehlung / ADR 1:** Asynchrone, ereignisbasierte Synchronisation mit Azure Logic Apps und persistenter Queue. Power Automate ist für kleine, überschaubare Integrationen eine Alternative. Functions würde ich bei komplexer Transformation ergänzen. Ist SAP Integration Suite bereits Standard, muss die Entscheidung anhand vorhandener Lizenzen und Betriebsprozesse neu bewertet werden.

## Szenario 2: Angebote (CE Quote → SAP Sales Quotation)

Ein Angebot besteht aus Kopf und Positionen. Vor der Übergabe müssen Kunde, Produkte, Mengeneinheiten, Währung, Preise, Steuern und fachlicher Status konsistent sein. Ich würde die Übertragung über eine **explizite Freigabeaktion** starten und einen persistenten Transferauftrag erzeugen.

### Integrationsmuster

- **Power Automate:** schnell implementiert, bei komplexen Status-/Kompensationsabläufen jedoch schwerer zu betreiben.
- **Azure Logic Apps:** gut für Validierung, Orchestrierung, Rückmeldungen und Fehlerpfade; keine verteilte ACID-Transaktion über CE und SAP.
- **Azure Functions + Queue:** geeignet für anspruchsvolle Mapping-/Positionslogik und umfangreiche automatisierte Tests; mehr eigener Code.
- **SAP Integration Suite:** sinnvoll bei zentralem SAP-Integrationsbetrieb und bestehenden APIs/Flows; Abhängigkeit von Lizenz und Teamkompetenz.

### Architektur-Durchstich

```mermaid
flowchart LR
  CE[CE Quote freigegeben] --> O[Persistenter Transferauftrag]
  O --> I[Validierung + Mapping]
  I --> SAP[SAP Sales Quotation API]
  SAP --> R[SAP Belegnummer + Status]
  R --> CE
  I --> F[Fehlerstatus + Replay]
```

Vereinfachtes C#-Muster zur Wiederaufnahme nach einem unklaren Ergebnis:

```csharp
public async Task TransferAsync(Guid quoteId, CancellationToken ct)
{
    var transfer = await store.GetOrCreateAsync(quoteId, ct);
    if (transfer.Status == TransferStatus.Completed) return;

    // Bei unklarer Antwort vor einem erneuten Create prüfen,
    // ob SAP den Beleg bereits angelegt hat.
    var existing = await sap.FindByExternalReferenceAsync(
        transfer.ExternalReference, ct);

    if (existing is not null)
    {
        await store.MarkCompletedAsync(transfer.Id, existing.Number, ct);
        return;
    }

    var payload = await mapper.BuildValidatedQuoteAsync(quoteId, ct);
    var created = await sap.CreateQuotationAsync(
        payload, transfer.ExternalReference, ct);

    await store.MarkCompletedAsync(transfer.Id, created.Number, ct);
}
```

**Wichtig:** Das Beispiel setzt voraus, dass eine eindeutige externe Referenz in SAP zuverlässig gespeichert und abgefragt werden kann. Eine bloße Vorab-Abfrage ist bei parallelen Requests **keine atomare Idempotenzgarantie**. Für Produktion sind Sperren/Serialisierung, eindeutige Constraints beziehungsweise SAP-seitige Dublettenregeln und ein belastbarer Recovery-Prozess nötig. Endpunkte und technische Möglichkeiten hängen von der S/4HANA-Edition ab.

### Entscheidungsmatrix: Angebote

Annahmen wie oben, zusätzlich moderates Transaktionsvolumen und anspruchsvolle Fehler-/Statusbehandlung.

| Kriterium | Gewicht | Power Automate | Logic Apps | Functions + Queue | SAP Integration Suite |
|---|---:|---:|---:|---:|---:|
| Prozess- und Fehlersteuerung | 30 % | 3 | 5 | 5 | 4 |
| Testbarkeit / ALM | 20 % | 3 | 4 | 5 | 4 |
| Implementierungsaufwand | 20 % | 5 | 4 | 2 | 3 |
| Monitoring / Replay | 15 % | 3 | 5 | 4 | 4 |
| Kosten-/Lizenzpassung | 15 % | 4 | 4 | 3 | 2 |
| **Gewichtete Bewertung** | **100 %** | **3,55** | **4,45** | **3,95** | **3,50** |

**Empfehlung / ADR 2:** Explizite Angebotsfreigabe mit persistentem Transferauftrag, Logic-Apps-Orchestrierung, SAP-seitiger Korrelation und Statusrückmeldung. Für komplexe Positions-/Preislogik ergänzend Azure Functions. Die SAP Integration Suite kann bei bestehender Unternehmensplattform die Orchestrierung übernehmen.

## Kosten und Lizenzen: Was tatsächlich verglichen werden muss

Ohne reale Volumina und Verträge sind konkrete Eurobeträge Scheingenauigkeit. Für jede Option gehören diese Kostenblöcke in die TCO:

| Option | Lizenz-/Nutzungsfaktoren | Betrieb und Implementierung |
|---|---|---|
| Power Automate | Premium-/Prozesslizenzen, Connectoren, Request-Limits | Flow-Wartung, Support, Monitoring |
| Logic Apps | Consumption-/Standard-Modell, Ausführungen, Connectoren, Hosting | Azure-Betrieb, Observability, Deployment |
| Functions + Service Bus | Compute, Queue-Operationen, Speicher, Monitoring | Entwicklung, Tests, Security, Betrieb |
| SAP Integration Suite | Vertrags-/Tenant-/Serviceumfang, Nutzungsmodell | SAP-Plattformbetrieb, Mapping, Monitoring |

Zusätzlich: Dataverse-API-Kapazitäten, SAP-seitige Nutzungsrechte und APIs, Netzwerk-/Private-Connectivity, Secrets, Logging, Aufbewahrung, Support und Releaseaufwand. Ein Vergleich sollte **12 und 36 Monate** sowie beispielsweise 1.000, 10.000 und 100.000 Änderungen/Monat betrachten; erst mit konkreten Preisen und Nachrichtenprofilen wird daraus eine belastbare Eurorechnung.

## Was ich vor dem Architekturentscheid klären würde

SAP S/4HANA Cloud oder On-Premises? Welche Business-Partner- und Sales-Quotation-APIs sind freigegeben? Gibt es eine bestehende SAP Integration Suite? Wie viele Änderungen und Angebote fallen an? Welche Latenz ist akzeptabel? Wer verantwortet Felder, Dubletten, Mapping und Betriebsstörungen? Wie werden Datenänderungen, Fehler und Replays auditiert?

**Fazit:** Für Kundenstammdaten und Angebote würde ich nicht denselben Flow kopieren. Die Kundenintegration braucht klare Datenhoheit und zuverlässige asynchrone Verarbeitung. Die Angebotsintegration braucht einen kontrollierten Geschäftsprozess und eine sichere Wiederaufnahme bei unklaren SAP-Antworten. Das Integrationswerkzeug folgt daraus.

## Quellen für die fachliche Endprüfung

- [Microsoft Learn: Dataverse Web API](https://learn.microsoft.com/power-apps/developer/data-platform/webapi/overview)
- [Microsoft Learn: Azure Logic Apps](https://learn.microsoft.com/azure/logic-apps/logic-apps-overview)
- [Microsoft Learn: Azure Service Bus](https://learn.microsoft.com/azure/service-bus-messaging/service-bus-messaging-overview)
- [Microsoft Learn: Power Automate Licensing](https://learn.microsoft.com/power-platform/admin/power-automate-licensing/types)
- [SAP Business Accelerator Hub](https://api.sap.com/)
- [SAP Integration Suite](https://www.sap.com/products/technology-platform/integration-suite.html)

*Redaktioneller Prüfpunkt: SAP-Endpunkte und Berechtigungen, konkrete Lizenzpreise, tatsächliche Mengen sowie Bewertungspunkte vor Veröffentlichung mit dem Zielsystem abgleichen.*
