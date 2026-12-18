# Vom Arbeits-Layer zum Core-Layer: eine ALM-Architektur für gezielte Dynamics-Deployments

> **Redaktionsentwurf · 18. Dezember 2026 · Nicht veröffentlicht.** Die dargestellte Layer-Updater-Technik ist ein projektspezifisches Deployment-Muster, keine von Microsoft dokumentierte Standardfunktion. Vor Einsatz im eigenen ALM-Prozess mit den tatsächlichen Solutions und Importmodi testen.

## Das Problem im Sprint

In größeren Dynamics-365-CE-Projekten arbeiten Entwickler und Consultants parallel an unterschiedlichen Anforderungen. Dafür verwende ich im Development-System getrennte **Arbeits-Solutions**. Das hält die Änderungen überschaubar. Für das reguläre Release werden diese Änderungen in einer **Core-Solution** zusammengeführt, die als Managed Solution nach Test und Produktion geht.

Wenn jede kleine Änderung auf den nächsten vollständigen Core-Build warten muss, wird die Rückmeldung aus Test unnötig langsam. Wenn dagegen jede Arbeits-Solution unter eigenem Namen nach Test importiert wird, entstehen zusätzliche Solution-Ebenen und eine kompliziertere Layering-Situation.

Mein Ansatz dafür ist der **Layer Updater**. Er erlaubt gezielte Deployments aus einer Arbeits-Solution, ohne im Ziel eine zusätzliche Solution mit deren Namen anzulegen.

## Zwei Wege in derselben ALM-Architektur

```mermaid
flowchart TD
  A[DEV: 10 Arbeits-Solutions] --> B{Deployment-Weg}
  B -->|Während des Sprints| C[Layer Updater]
  C --> D[Solution-Paket entpacken]
  D --> E[Core-Identität in Solution.xml setzen]
  E --> F[Packen und als Core importieren]
  F --> G[TEST: bestehende Core-Solution]
  B -->|Sprintende| H[Änderungen in Core zusammenführen]
  H --> I[Vollständiger Core-Build]
  I --> G
  I --> J[PROD: Core-Solution]
```

**Wichtig:** Der Layer Updater ersetzt im exportierten Arbeits-Solution-Paket die für die Solution-Identität relevanten Metadaten durch die des Core-Layers und packt das Paket neu. Er darf nicht unkontrolliert Publisher, Component Ownership oder andere Metadaten verändern. Ob der Import für alle enthaltenen Komponenten und Solution-Typen korrekt funktioniert, ist Teil der technischen Validierung. Der Zielzustand bleibt eine Core-Solution – das bedeutet nicht automatisch, dass jede Komponente dieselbe Layer-Historie oder alle Abhängigkeiten unverändert behält.

## Praxisbeispiel: zehn Arbeits-Solutions in einem Sprint

Angenommen, ein Sprint dauert zwei Wochen. Im DEV gibt es zehn Arbeits-Solutions: zum Beispiel Anpassungen an Formularen, Views, Business Rules, Plug-ins und Cloud Flows. Die Teams möchten jede Änderung zeitnah in TEST prüfen.

**Während des Sprints:** Ein Entwickler exportiert seine Arbeits-Solution. Die Pipeline validiert das Paket, ersetzt die Solution-Identität kontrolliert durch die Core-Identität, packt neu und importiert das Managed-Paket nach TEST. Die übrigen neun Arbeits-Solutions müssen dafür nicht neu gebaut werden. Bei kleinen, unabhängigen Änderungen kann ein solches Deployment **innerhalb weniger Minuten** durchlaufen; das ist ein Praxisziel, keine zugesicherte Microsoft-Laufzeit. Importdauer hängt von Komponenten, Abhängigkeiten, Umgebung und Plattformzustand ab.

**Am Sprintende:** Alle zehn Arbeits-Solutions werden in die vollständige Core-Solution übernommen. Daraus entsteht ein versionierter Managed Build. Die vollständige Core-Solution geht zunächst nach TEST (Regression) und nach Freigabe nach PROD. Dieser reguläre Release-Pfad stellt den abgestimmten Gesamtstand bereit.

| Zeitpunkt | Aktion | Paket | Ziel |
|---|---|---|---|
| Tag 1–9 | Einzeländerungen testen | Arbeits-Solution mit Core-Identität | TEST |
| Tag 10 | Änderungen konsolidieren | Vollständige Core-Solution | TEST |
| Nach Abnahme | Release | Derselbe freigegebene Core-Build | PROD |

Der letzte Punkt ist wichtig: **Nicht für PROD neu exportieren oder neu packen**, sondern nach Möglichkeit genau das in TEST geprüfte Release-Artefakt promoten. Das setzt passende Environment Variables, Connection References und Deployment Settings voraus.

## Technischer Durchstich: Solution.xml

Im entpackten Solution-ZIP liegt die Solution-Metadatenbeschreibung typischerweise unter `Other/Solution.xml`. Die relevanten XML-Elemente können vereinfacht so aussehen:

```xml
<ImportExportXml>
  <SolutionManifest>
    <UniqueName>Work_CustomerService</UniqueName>
    <Version>1.4.0.0</Version>
  </SolutionManifest>
</ImportExportXml>
```

Für den gezielten Import wird daraus im **temporären Build-Artefakt** die Identität der Core-Solution, beispielsweise:

```xml
<ImportExportXml>
  <SolutionManifest>
    <UniqueName>ProjectCore</UniqueName>
    <Version>2.8.15.0</Version>
  </SolutionManifest>
</ImportExportXml>
```

Die Ausschnitte zeigen nur das Prinzip, **nicht** die vollständige reale `Solution.xml`. Ein produktiver Updater muss das XML strukturiert lesen und schreiben, die tatsächliche Core-Solution-Identität und Version aus verlässlicher Quelle beziehen und weitere erforderliche Metadaten prüfen. Ein blindes String-Replace ist keine belastbare Implementierung.

Vereinfachtes C#-Beispiel für den Kern der Transformation:

```csharp
var xml = XDocument.Load(solutionXmlPath);
var manifest = xml.Root?.Element("SolutionManifest")
    ?? throw new InvalidOperationException("SolutionManifest fehlt.");

manifest.Element("UniqueName")?.SetValue(coreUniqueName);
manifest.Element("Version")?.SetValue(coreVersion);

xml.Save(solutionXmlPath);
// Danach: Paket validieren, neu packen, Signatur/Artefakt prüfen,
// als Managed Solution importieren und Importergebnis auswerten.
```

**Nicht gezeigt:** Prüfung von Publisher, Managed/Unmanaged-Typ, fehlenden Dependencies, Versionsstrategie, Package-Struktur, Upgrade-Modus, Pipelinesicherheit und Rückrollverfahren. Diese Prüfungen gehören zwingend in die produktive Pipeline.

## Der Preis für schnelle Einzeldeployments

Der Layer Updater hat eine Kehrseite, die man in der Architekturentscheidung nicht ausblenden darf.

Ein Beispiel: Die vollständige Core-Solution enthält **200 Komponenten**. Während des Sprints wird ein partielles Paket mit **drei Komponenten** unter der Core-Identität nach TEST importiert. Am Sprintende folgt wieder die vollständige Core-Solution mit 200 Komponenten.

In Projekten kann der anschließende vollständige Import deutlich länger dauern als bei einer Folge regulärer vollständiger Core-Imports. Eine mögliche Erklärung ist zusätzlicher Abgleich- und Verarbeitungsaufwand, weil der letzte Import derselben Solution nur einen Teilbestand enthielt. **Das ist eine plausible Arbeitshypothese, aber keine bestätigte Beschreibung eines internen Microsoft-Delta-Algorithmus.** Es wäre fachlich zu stark, pauschal zu behaupten, Microsoft prüfe exakt die anderen 197 Komponenten wegen eines Vergleichs mit dem letzten ZIP.

### Wie ich das prüfen würde

1. Vergleichsumgebung mit gleicher Core-Version und identischen Komponenten vorbereiten.
2. **Variante A:** zwei aufeinanderfolgende vollständige Core-Imports messen.
3. **Variante B:** vollständiger Core-Import, dann partieller Layer-Updater-Import mit drei Komponenten, danach derselbe vollständige Core-Build.
4. Importdauer, Importmodus, Component Count, Import-Logs, Async-Operationen und mögliche Fehler vergleichen.
5. Messung mehrfach durchführen; Unterschiede bei Caching, Umgebungslast und Plattformzustand dokumentieren.

Erst danach würde ich im Beitrag eine konkrete Zeitersparnis oder einen Zeitnachteil beziffern.

## Update ist nicht Upgrade

Der Layer Updater darf nicht mit einem kontrollierten Solution-Upgrade verwechselt werden. Bei einem regulären **Update** bleiben Komponenten, die im neu importierten Paket fehlen, grundsätzlich bestehen; für das Entfernen von Komponenten ist ein **Upgrade**-Prozess relevant. Ein partielles Paket darf deshalb nicht als vollständiger Sollzustand behandelt oder versehentlich in einen Lösch-/Upgrade-Prozess geführt werden. Änderungen an abhängigen Komponenten und Managed Properties müssen gesondert getestet werden.

## Entscheidungsmatrix

| Kriterium | Layer Updater / partieller Core-Import | Vollständiger Core-Import |
|---|---|---|
| Kleiner, isolierter Fix | Schnell und gezielt | Mehr Build-/Importaufwand |
| Zehn parallele Arbeits-Solutions | Einzelne Änderungen früh testbar | Erfordert vorherige Konsolidierung |
| Zusätzliche Solution-Identitäten in TEST | Keine separate Arbeits-Solution, sofern korrekt umgesetzt | Ebenfalls keine |
| Nachvollziehbarkeit | Benötigt strenge Artefakt- und Versionsprotokolle | Ein konsistenter Release-Build |
| Abhängigkeiten | Höheres Risiko durch Teilpakete | Bessere Gesamtprüfung |
| Großer Sprint-/Release-Import | Möglicher Laufzeitnachteil nach Teilimporten | Berechenbarerer Standardpfad |
| Entfernen von Komponenten | Nicht für unkontrollierte Upgrades verwenden | Geplanter Upgrade-Prozess |
| PROD | Nur als ausdrücklich freigegebener Sonderfall | Standardempfehlung |

## Meine Empfehlung

**Während des Sprints:** Layer Updater für kleine, unabhängige Arbeits-Solutions nach TEST. Das verkürzt die Feedbackschleife, ohne dort für jede Änderung eine weitere Solution-Identität zu hinterlassen.

**Am Sprintende:** Alle Änderungen in Core konsolidieren, vollständigen Managed Build erzeugen, in TEST regressionsprüfen und genau diesen freigegebenen Build nach PROD übernehmen.

**Grenzen:** Keine partiellen Imports ohne Dependency-Prüfung, keine stillschweigende Verwendung für Löschungen, keine ungeprüften Publisher-/Versionsänderungen. Der schnellere Entwicklungsalltag kann mit einem langsameren vollständigen Import erkauft werden. Ob und wie stark das auftritt, muss für die konkrete Umgebung gemessen werden.

## Fachliche Quellen zur Endprüfung

- [Microsoft Learn: Solution Layers](https://learn.microsoft.com/power-apps/maker/data-platform/solution-layers)
- [Microsoft Learn: Update or Upgrade a Solution](https://learn.microsoft.com/power-apps/maker/data-platform/update-solutions)
- [Microsoft Learn: Power Platform CLI](https://learn.microsoft.com/power-platform/developer/cli/introduction)
- [Microsoft Learn: SolutionPackager](https://learn.microsoft.com/power-platform/alm/solution-packager-tool)

*Vor Veröffentlichung prüfen: genaue XML-Struktur der eingesetzten Lösungspakete, Versions- und Publisher-Regeln, Managed-Importmodus, Pipeline-Logs und Messwerte für Teil- versus Vollimport.*


## Ergänzung: Release-Planung ist nicht Aufgabe des Layer Updaters

Der Layer Updater adressiert den schnellen, gezielten Transport nach TEST. Er entscheidet nicht, welche Tickets fachlich in einen produktiven Core-Release aufgenommen werden. Gerade wenn mehrere Working Solutions dieselbe Dataverse-Komponente – etwa das Account-Formular – enthalten, kann ein einzelner Export bereits Änderungen eines anderen, noch nicht freigegebenen Tickets umfassen. Solutions isolieren Komponentenlisten, nicht einzelne Bearbeitungsschritte innerhalb eines Formulars.

Daraus ergibt sich ein getrenntes Release-Konzept in drei Ausbaustufen: **(1)** Release Planning & Validation in der Solution Administration Console: Working Solutions und Azure-DevOps-Tickets auswählen, Freigaben und Komponentenüberschneidungen prüfen, Plan speichern – ohne Merge oder Deployment. **(2)** Release Builder in der vorhandenen DEV: aus einem erneut validierten Plan eine Release-Solution beziehungsweise einen Core-Build erzeugen, sofern keine nicht freigegebenen Inhalte oder gemeinsamen Komponenten die sichere Trennung verhindern. **(3)** optional eine eigene Build-Umgebung mit kontrollierter Unmanaged-Baseline statt einer Kopie der laufenden DEV.

**Bewusste Grenze:** Es findet kein inhaltlicher Delta-Vergleich von Formularen statt. Wenn ein nicht freigegebenes Ticket dasselbe Formular verändert, wird dessen Aufnahme blockiert beziehungsweise das Release zurückgestellt. Auch ein Merge erst nach fachlicher Abnahme reicht bei gemeinsam bearbeiteten Komponenten nicht als alleinige Schutzmaßnahme. Die konkrete technische Freigabe muss den tatsächlichen Core-Inhalt berücksichtigen.

Das weiterführende Konzept ist im separaten Artikel „Release Planning für Dataverse: vom Working-Solution-Backlog zum kontrollierten Core-Release“ als **Architekturhypothese**, nicht als bereits implementiertes Produktfeature, beschrieben.
