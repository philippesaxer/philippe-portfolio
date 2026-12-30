// German and English are local; other browser languages use an external translation service.
const browserLanguage = (navigator.language || 'en').toLowerCase();
const primaryLanguage = browserLanguage.split('-')[0];
export const isEnglish = primaryLanguage !== 'de';
export let language = isEnglish ? 'en' : 'de-CH';
export let isRTL = false;
let remoteTranslations = null;

const english = {
  'Ein offener Fussballspind mit Trikot, Schuhen und Ball sowie drei Fotos zeigen Philippes Hobby: Fussball beim FC Brugg. Ein Poster zeigt, dass Philippe Saxer Goofy Ahh Penalties mit Florian Halter entwickelt hat. Am Spind kannst du das Spiel öffnen.':
    'An open football locker with a jersey, boots and a ball, plus three photos, show Philippe’s hobby: playing football for FC Brugg. A poster says Philippe Saxer developed Goofy Ahh Penalties with Florian Halter. You can open the game at the locker.',
  'GEMEINSAM ENTWICKELT': 'DEVELOPED TOGETHER',
  'Gemeinsam mit': 'Developed with',
  'meinem Kollegen': 'my friend',
  'entwickelt.': 'Florian.',
  FUSSBALL: 'FOOTBALL',
  'IST MEIN HOBBY': 'IS MY HOBBY',
  'Ich spiele mit Leidenschaft': 'I love playing',
  'Fussball beim FC Brugg.': 'football for FC Brugg.',
  'Entdecke meinen Arbeitsplatz, die Beat-Ecke und meine Leidenschaft für Fussball.':
    'Explore my workspace, beat corner and passion for football.',
  'FUSSBALL IST MEIN HOBBY': 'FOOTBALL IS MY HOBBY',
  'Goofy Ahh Penalties spielen': 'Play Goofy Ahh Penalties',
  'Neben einem kleinen Fussballstadion hängen drei Fotos von Philippe beim FC Brugg. Das Stadion führt zu Goofy Ahh Penalties, entwickelt von Philippe Saxer und Florian Halter.':
    'Three photos of Philippe playing for FC Brugg hang beside a small football stadium. The stadium leads to Goofy Ahh Penalties, developed by Philippe Saxer and Florian Halter.',
  'Entdecke meinen Arbeitsplatz, die Beat-Ecke und Goofy Ahh Penalties.':
    'Explore my workspace, beat corner and Goofy Ahh Penalties.',
  'Entwickelt von Philippe Saxer und Florian Halter': 'Developed by Philippe Saxer and Florian Halter',
  'JETZT SPIELEN': 'PLAY NOW',
  de_CH: 'en_US',
  PROJEKT: 'PROJECT',
  'Projekt {0} von {1}: {2}': 'Project {0} of {1}: {2}',
  'Seite {0} von {1}': 'Page {0} of {1}',
  '{0} Projekte  /  {1} Bereiche': '{0} projects  /  {1} areas',
  'TORE {0} / {1} · SERIE {2}': 'GOALS {0} / {1} · STREAK {2}',
  'NOTIZEN BLEIBEN NUR IN DIESEM BROWSER  /  SEITE {0} VON {1}': 'NOTES STAY IN THIS BROWSER  /  PAGE {0} OF {1}',
  'Ton {0}': 'Note {0}',
  '{0} ausgewählt.': '{0} selected.',
  'Zum Hauptinhalt springen': 'Skip to main content',
  'Philippe Saxer | Informatik-Lernender und Entwickler-Portfolio':
    'Philippe Saxer | Software Development Apprentice & Portfolio',
  'Philippe Saxer lernt Informatik EFZ Applikationsentwicklung bei Migros. Projekte, Fähigkeiten und Kontakt.':
    'Philippe Saxer is training in software development at Migros. Projects, skills and contact details.',
  'Projekte und Einblicke in Webentwicklung, Programmierung und die Informatiklehre von Philippe Saxer.':
    "Projects and insights into Philippe Saxer's software development apprenticeship, web development and programming.",
  'Philippe Saxer, zum Anfang': 'Philippe Saxer, back to the top',
  'Philippe Saxer, zur Startseite': 'Philippe Saxer, home',
  Hauptnavigation: 'Main navigation',
  'Über mich': 'About me',
  Projekte: 'Projects',
  Kontakt: 'Contact',
  '3D-Welt': '3D world',
  'Den Raum öffnen': 'Enter the room',
  Fussball: 'Football',
  Projektboard: 'Project board',
  '(öffnet neuen Tab)': '(opens in a new tab)',
  '3D-Ansicht': '3D view',
  '3D-Ansicht öffnen': 'Open 3D view',
  '3D-Stationen': '3D stations',
  'Fortschritt der 3D-Ansicht': '3D view progress',
  Programmieren: 'Programming',
  'KI und Lernen': 'AI and learning',
  Videospiele: 'Video games',
  '3D-Welt öffnen': 'Open 3D world',
  'Leseansicht öffnen': 'Open reading view',
  'Vorherige Projektseite': 'Previous project page',
  'Nächste Projektseite': 'Next project page',
  'Philippes Portfolio': "Philippe's portfolio",
  'Hallo, ich bin': "Hi, I'm",
  'Bei Migros lerne ich, Software zu entwickeln: von Weboberflächen bis zu Anwendungen und vernetzten Systemen. Besonders interessieren mich künstliche Intelligenz und Spieleentwicklung.':
    "At Migros, I'm learning to develop software, from web interfaces to applications and connected systems. I'm particularly interested in artificial intelligence and game development.",
  'Projekte ansehen': 'Explore projects',
  'Kontakt aufnehmen': 'Get in touch',
  'Porträt von Philippe Saxer': 'Portrait of Philippe Saxer',
  'Neugierig auf das,': 'Curious about',
  'was möglich ist.': "what's possible.",
  'In meiner Ausbildung verbinde ich technische Grundlagen mit eigenen Ideen, von interaktiven Oberflächen über serverseitige Anwendungen bis zu vernetzten Systemen.':
    'In my apprenticeship, I combine technical foundations with my own ideas, from interactive interfaces and server-side applications to connected systems.',
  'Mich interessieren künstliche Intelligenz und Machine Learning genauso wie Videospiele und deren Entwicklung. Besonders spannend finde ich, wie aus einer Idee durch Ausprobieren, Modellieren und Programmieren etwas Nutzbares entsteht.':
    "I'm interested in artificial intelligence and machine learning as well as video games and how they are made. I enjoy seeing an idea become something useful through experimentation, modelling and programming.",
  Ausbildung: 'Training',
  'Informatiker EFZ': 'IT specialist EFZ',
  Applikationsentwicklung: 'Application development',
  Lehrbetrieb: 'Training company',
  'Mein Werkzeugkasten.': 'My toolbox.',
  'Technologien und Themen, mit denen ich in Projekten und Ausbildung arbeite.':
    'Technologies and topics I work with in projects and during my apprenticeship.',
  Entwicklung: 'Development',
  'Von der Idee zur Anwendung: Oberflächen, Programmierung und Komponenten.':
    'From idea to application: interfaces, programming and components.',
  'HTML und CSS': 'HTML and CSS',
  'Bereich entdecken': 'Explore',
  ': Entwicklung': ': Development',
  'Daten und Schnittstellen': 'Data and APIs',
  'Daten speichern und Anwendungen über Schnittstellen verbinden.': 'Store data and connect applications through APIs.',
  ': Daten und Schnittstellen': ': Data and APIs',
  'Systeme und Sicherheit': 'Systems and security',
  'Geräte, Netzwerke und Betriebssysteme verstehen und schützen.':
    'Understand and protect devices, networks and operating systems.',
  Netzwerke: 'Networks',
  'PC-Grundlagen': 'PC fundamentals',
  'IT-Sicherheit': 'IT security',
  ': Systeme und Sicherheit': ': Systems and security',
  'Arbeitsweise und Office': 'Working methods and Office',
  'Zusammenarbeiten, Projekte organisieren und Office nutzen.': 'Collaborate, organise projects and use Office.',
  ': Arbeitsweise und Office': ': Working methods and Office',
  'Alle Kenntnisse ansehen': 'Explore all skills',
  'Ausgewählte Arbeiten.': 'Selected work.',
  'Persönliche Arbeiten und Projekte aus meiner Ausbildung.': 'Personal work and projects from my apprenticeship.',
  'Projektkarussell bedienen': 'Control project carousel',
  'Projekt auswählen': 'Select a project',
  'Vorheriges Projekt': 'Previous project',
  'Nächstes Projekt': 'Next project',
  Softwareentwicklung: 'Software development',
  'Eine Java-Konsolenanwendung zur Verwaltung von Beat-Projekten und Spuren. Lizenzpreise werden über verschiedene Strategien berechnet, Projektdaten als CSV gespeichert.':
    'A Java console application for managing beat projects and tracks. Licensing prices are calculated using different strategies, and project data is saved as CSV.',
  'Ausschnitt aus der Java-Serviceklasse des Beat-Managers': "Excerpt from the Beat Manager's Java service class",
  'Java-Code aus dem Repository': 'Java code from the repository',
  'Beat-Manager: Projekterklärung lesen': 'Beat Manager: read the project details',
  'Projektidee und Umsetzung': 'Project idea and implementation',
  'Der Beat-Manager verwaltet Beat-Projekte und zugehörige Spuren über die Kommandozeile. Die Daten werden als CSV gespeichert, damit sie später wieder verfügbar sind.':
    'The Beat Manager manages beat projects and their tracks from the command line. Data is saved as CSV so it can be used again later.',
  'Die Java-Anwendung verbindet objektorientierte Modellierung mit unterschiedlichen Strategien zur Berechnung von Lizenzpreisen.':
    'The Java application combines object-oriented modelling with different strategies for calculating licensing prices.',
  'Beat-Manager auf GitHub': 'Beat Manager on GitHub',
  'Game und Multiplayer': 'Games and multiplayer',
  'Ein 2D-Multiplayer-Spiel im Browser mit Fahrzeugen, Spielräumen und Punktestand. Der Server synchronisiert das Spiel über Socket.IO.':
    'A 2D multiplayer browser game with vehicles, game rooms and scores. The server synchronises gameplay via Socket.IO.',
  'Projektgrafik zu Drunk Drivers.io aus dem Repository': 'Drunk Drivers.io project graphic from the repository',
  'Projektgrafik aus dem Repository': 'Project graphic from the repository',
  'Drunk Drivers.io: Projekterklärung lesen': 'Drunk Drivers.io: read the project details',
  'Spielidee und Technik': 'Game idea and technology',
  'Drunk Drivers.io ist ein 2D-Multiplayer-Browserspiel mit Fahrzeugen, Spielräumen und einem Punktestand. Mehrere Spielende teilen sich eine Arena.':
    'Drunk Drivers.io is a 2D multiplayer browser game with vehicles, game rooms and scores. Players share an arena.',
  'Canvas übernimmt die Darstellung im Browser. Ein Node.js-Server verwaltet die Spielräume und synchronisiert den Spielzustand über Socket.IO.':
    'Canvas renders the game in the browser. A Node.js server manages the rooms and synchronises the game state via Socket.IO.',
  'Drunk Drivers.io auf GitHub': 'Drunk Drivers.io on GitHub',
  'Game und Konzept': 'Games and concept',
  'Ein früher dokumentiertes Schulprojekt: Spielende tarnen sich als Migros-Produkte und verstecken sich vor einem Jäger.':
    'A previously documented school project: players disguise themselves as Migros products and hide from a hunter.',
  Schulprojekt: 'School project',
  'Illustration zur Spielidee Migros Prop Hunt aus dem früheren Portfolio':
    'Illustration of the Migros Prop Hunt game concept from the earlier portfolio',
  'Illustration aus dem früheren Portfolio, keine Spielaufnahme':
    'Illustration from the earlier portfolio, not a game screenshot',
  'Migros Prop Hunt: Projekterklärung lesen': 'Migros Prop Hunt: read the project details',
  'Spielidee und Dokumentation': 'Game idea and documentation',
  'In diesem Schulprojekt verstecken sich Spielende als Migros-Produkte vor einem Jäger. Die Idee überträgt das Prop-Hunt-Prinzip auf eine Umgebung mit bekannten Produkten.':
    'In this school project, players disguise themselves as Migros products and hide from a hunter. It adapts the prop-hunt concept to an environment filled with familiar products.',
  'Die frühere Projektdokumentation bezeichnet das Spiel als abgeschlossen. Die Abbildung hier ist eine Illustration; die verlinkte Seite enthält die frühere Beschreibung.':
    'The earlier documentation describes the game as complete. The image here is an illustration; the linked page contains the earlier description.',
  'Projektbeschreibung von Migros Prop Hunt auf GitHub': 'Migros Prop Hunt project description on GitHub',
  'Game und 3D': 'Games and 3D',
  'Ein First-Person-Browserspiel mit Three.js: Steuerung, Projektilen und verfolgenden Bots. Ein HUD zeigt Spielzustand und Punktestand.':
    'A first-person browser game built with Three.js, featuring controls, projectiles and pursuing bots. A HUD displays the game state and score.',
  'Spielsituation aus dem 3D-Browserspiel The Gooners': 'Gameplay from the 3D browser game The Gooners',
  'Spielsituation aus The Gooners': 'Gameplay from The Gooners',
  'The Gooners: Projekterklärung lesen': 'The Gooners: read the project details',
  'The Gooners ist ein First-Person-Spiel im Browser. Spielende bewegen sich durch eine 3D-Szene, während Bots sie verfolgen.':
    'The Gooners is a first-person browser game. Players move through a 3D scene while bots pursue them.',
  'Three.js stellt die Szene dar; Steuerung, Projektile und eine Anzeige für Spielzustand und Punktestand ergänzen das Spiel.':
    'Three.js renders the scene; controls, projectiles and a game-state and score display complete the game.',
  'The Gooners auf GitHub': 'The Gooners on GitHub',
  'Cloud und Infrastruktur': 'Cloud and infrastructure',
  'Cloud-Infrastruktur': 'Cloud infrastructure',
  'Eine AWS-Umgebung mit OpenTofu automatisiert bereitstellen, ändern und wiederherstellen. Cloud-init übernimmt die Einrichtung der Instanz.':
    'Automatically deploy, change and restore an AWS environment with OpenTofu. Cloud-init configures the instance.',
  'Auszug aus der OpenTofu-Konfiguration': 'Excerpt from the OpenTofu configuration',
  'Cloud-Infrastruktur: Projekterklärung lesen': 'Cloud infrastructure: read the project details',
  'Ziel und Umsetzung': 'Goal and implementation',
  'Dieses Cloud-Lab beschreibt eine AWS-Umgebung als Code. Eine EC2-Instanz und ihre Netzwerkregeln werden mit OpenTofu konfiguriert.':
    'This cloud lab describes an AWS environment as code. An EC2 instance and its network rules are configured with OpenTofu.',
  'Die Dokumentation behandelt die Bereitstellung, Änderungen, Wiederherstellung und das Erkennen von Abweichungen. Cloud-init übernimmt die Einrichtung der Instanz.':
    'The documentation covers deployment, changes, recovery and detecting configuration drift. Cloud-init configures the instance.',
  'Cloud-Infrastruktur auf GitHub': 'Cloud infrastructure on GitHub',
  'Container und Monitoring': 'Containers and monitoring',
  'Docker und Monitoring': 'Docker and monitoring',
  'Eine containerisierte Monitoring-Umgebung sammelt Kennzahlen und visualisiert sie in Dashboards. Docker Compose verbindet die einzelnen Dienste.':
    'A containerised monitoring environment collects metrics and visualises them in dashboards. Docker Compose connects the services.',
  'Gekürzter Auszug aus der Compose-Konfiguration': 'Abbreviated excerpt from the Compose configuration',
  'Docker und Monitoring: Projekterklärung lesen': 'Docker and monitoring: read the project details',
  'Die Monitoring-Umgebung sammelt Kennzahlen zu Containern und stellt sie in Dashboards dar. Docker Compose verbindet die benötigten Dienste.':
    'The monitoring environment collects container metrics and displays them in dashboards. Docker Compose connects the required services.',
  'cAdvisor liefert Container-Metriken, Prometheus sammelt sie und Grafana visualisiert die Daten. So zeigt das Projekt, wie diese Werkzeuge zusammenspielen.':
    'cAdvisor provides container metrics, Prometheus collects them and Grafana visualises the data. The project shows how these tools work together.',
  'Docker und Monitoring auf GitHub': 'Docker and monitoring on GitHub',
  'Container und Orchestrierung': 'Containers and orchestration',
  'Minikube und Kubernetes': 'Minikube and Kubernetes',
  'Eine Beispiel-Webanwendung und MongoDB mit Kubernetes-Deployments und Services für eine lokale Minikube-Umgebung konfigurieren.':
    'Configure a sample web application and MongoDB with Kubernetes deployments and services for a local Minikube environment.',
  'Auszug aus der Kubernetes-Konfiguration': 'Excerpt from the Kubernetes configuration',
  'Minikube und Kubernetes: Projekterklärung lesen': 'Minikube and Kubernetes: read the project details',
  'Dieses Projekt konfiguriert eine Beispiel-Webanwendung und MongoDB für eine lokale Kubernetes-Umgebung mit Minikube.':
    'This project configures a sample web application and MongoDB for a local Kubernetes environment with Minikube.',
  'Deployments beschreiben die Container, Services verbinden beziehungsweise veröffentlichen die Anwendungen und eine ConfigMap ergänzt die Konfiguration.':
    'Deployments describe the containers, services connect or expose the applications, and a ConfigMap supplies configuration.',
  'Minikube auf GitHub': 'Minikube on GitHub',
  'Container und Netzwerke': 'Containers and networking',
  'Virtualisierung mit Docker': 'Virtualisation with Docker',
  'Container-Netzwerke für Frontend und Backend einrichten und einen Python-Webserver als Docker-Image bereitstellen.':
    'Set up container networks for frontend and backend and package a Python web server as a Docker image.',
  'Auszug aus der Netzwerk-Konfiguration': 'Excerpt from the network configuration',
  'Virtualisierung mit Docker: Projekterklärung lesen': 'Virtualisation with Docker: read the project details',
  'Das Projekt beschäftigt sich mit Containern und ihrer Vernetzung. Eine Docker-Compose-Konfiguration verbindet Frontend und Backend über getrennte Netzwerke.':
    'This project explores containers and networking. A Docker Compose configuration connects frontend and backend over separate networks.',
  'Ein weiterer Teil enthält einen einfachen Python-Webserver mit Dockerfile. Die beiden Beispiele zeigen Netzwerk- und Image-Konfigurationen im praktischen Einsatz.':
    'Another part contains a simple Python web server with a Dockerfile. The examples demonstrate network and image configuration in practice.',
  'Docker-Netzwerk auf GitHub': 'Docker network on GitHub',
  'Python-Webserver auf GitHub': 'Python web server on GitHub',
  'Programmierung und Spiel': 'Programming and games',
  'Wer wird Millionär?': 'Who Wants to Be a Millionaire?',
  'Ein Quiz für die Kommandozeile mit Fragen, Antworten und 50:50-Joker. Die Spiellogik verarbeitet Eingaben und wertet Antworten in PHP aus.':
    'A command-line quiz with questions, answers and a 50:50 lifeline. PHP handles input and checks the answers.',
  'Ausschnitt aus dem PHP-Quellcode des Quizspiels': "Excerpt from the quiz game's PHP source code",
  'PHP-Code aus dem Repository': 'PHP code from the repository',
  'Wer wird Millionär?: Projekterklärung lesen': 'Who Wants to Be a Millionaire?: read the project details',
  'Spielidee und Umsetzung': 'Game idea and implementation',
  'Wer wird Millionär? ist ein Quiz für die Kommandozeile. Spielende beantworten Fragen und können einen 50:50-Joker verwenden.':
    'Who Wants to Be a Millionaire? is a command-line quiz. Players answer questions and can use a 50:50 lifeline.',
  'PHP verarbeitet die Eingaben und wertet die Antworten aus. Das Projekt verbindet eine einfache Spielidee mit Ein- und Ausgabe sowie Programmlogik.':
    'PHP handles input and evaluates answers. The project combines a simple game idea with input, output and program logic.',
  'Wer wird Millionär? auf GitHub': 'Who Wants to Be a Millionaire? on GitHub',
  'Systeme und Backend': 'Systems and backend',
  'Eine kleine Flask-Anwendung zählt Aufrufe mit Redis. Docker Compose verbindet Web- und Datendienst zu einer lokalen Entwicklungsumgebung.':
    'A small Flask application counts visits using Redis. Docker Compose connects the web and data services in a local development environment.',
  'Ausschnitt aus der Docker-Compose-Konfiguration des Projekts':
    "Excerpt from the project's Docker Compose configuration",
  'Compose-Konfiguration aus dem Repository': 'Compose configuration from the repository',
  'Compose Demo: Projekterklärung lesen': 'Compose Demo: read the project details',
  'Die Compose Demo verbindet eine kleine Flask-Anwendung mit Redis. Die Anwendung zählt Aufrufe und nutzt Redis zum Speichern des Zählerstands.':
    'Compose Demo connects a small Flask application to Redis. The application counts visits and stores the count in Redis.',
  'Docker Compose startet den Web- und den Datendienst gemeinsam. Das Beispiel zeigt, wie mehrere Dienste eine lokale Entwicklungsumgebung bilden.':
    'Docker Compose starts the web and data services together. The example shows how multiple services form a local development environment.',
  'Compose Demo auf GitHub': 'Compose Demo on GitHub',
  'Weitere Projekte auf GitHub': 'More projects on GitHub',
  'Eine Idee?': 'Have an idea?',
  'Schreib mir.': 'Get in touch.',
  'Ob Frage, Projekt oder Austausch: Ich freue mich auf deine Nachricht.':
    "Whether you have a question, a project or just want to talk, I'd love to hear from you.",
  'Direkter Kontakt': 'Direct contact',
  'Am besten erreichst du mich per E-Mail.': 'The best way to reach me is by email.',
  'E-Mail kopieren': 'Copy email',
  'GitHub-Profil': 'GitHub profile',
  'Informatik-Lernender': 'IT apprentice',
  Impressum: 'Legal notice',
  'Verantwortlich für den Inhalt:': 'Responsible for content:',
  '5200 Brugg, Schweiz': '5200 Brugg, Switzerland',
  Datenschutz: 'Privacy',
  'Diese Website wird über GitHub Pages bereitgestellt. Informationen zur Verarbeitung von Daten und zum Kontakt findest du in der Datenschutzerklärung.':
    'This website is hosted on GitHub Pages. The privacy policy explains how data is processed and how to get in touch.',
  'Datenschutzerklärung lesen': 'Read the privacy policy',
  Datenschutzerklärung: 'Privacy policy',
  'Zurück nach oben': 'Back to top',
  'Zur Startseite': 'Home',
  '← Zur Startseite': '← Home',
  'Meine Kenntnisse | Philippe Saxer': 'My skills | Philippe Saxer',
  'Philippe Saxers Kenntnisse aus Informatikausbildung und Projekten: Entwicklung, Daten, Systeme und Office.':
    "Philippe Saxer's skills from IT training and projects: development, data, systems and Office.",
  '← Zurück zum Werkzeugkasten': '← Back to the toolbox',
  'Öffne eine Schublade und entdecke die Themen und Werkzeuge aus meiner Ausbildung und meinen Projekten.':
    'Open a drawer to explore the topics and tools from my training and projects.',
  'Von der Idee bis zur Oberfläche und Anwendung.': 'From an idea to interfaces and applications.',
  '5 Themen': '5 topics',
  '4 Themen': '4 topics',
  '3 Themen': '3 topics',
  'Grundlagen der Entwicklung und Versionsverwaltung.': 'Development and version control fundamentals.',
  Webentwicklung: 'Web development',
  'Prozedurale Programmierung und interaktive Weboberflächen.':
    'Procedural programming and interactive web interfaces.',
  'Projektbeispiel: The Gooners': 'Project example: The Gooners',
  'Analyse und Design': 'Analysis and design',
  'Objektorientierte Analyse und Modellierung.': 'Object-oriented analysis and modelling.',
  'Objektorientierte Analyse': 'Object-oriented analysis',
  Objektorientierung: 'Object-oriented programming',
  'Objektorientiert programmieren und Anwendungen entwickeln.': 'Build applications with object-oriented programming.',
  'Projektbeispiel: Beat-Manager': 'Project example: Beat Manager',
  'Komponentenbasierte Entwicklung': 'Component-based development',
  'Anwendungen aus wiederverwendbaren Komponenten bauen.': 'Build applications from reusable components.',
  'Daten, Server und Anwendungen miteinander verbinden.': 'Connect data, servers and applications.',
  Datenbanken: 'Databases',
  'Daten definieren und bearbeiten.': 'Define and work with data.',
  'Serverseitige Programmierung': 'Server-side programming',
  'Serverlogik und Schnittstellen für Anwendungen.': 'Server logic and APIs for applications.',
  'Projektbeispiel: Drunk Drivers.io': 'Project example: Drunk Drivers.io',
  'Verteilte Systeme': 'Distributed systems',
  'Grundlagen verteilter Software-Systeme.': 'Distributed software systems fundamentals.',
  'Projektbeispiel: Compose Demo': 'Project example: Compose Demo',
  'Weitere Projekttechnologien': 'More project technologies',
  'Werkzeuge und Technologien aus meinen Projekten.': 'Tools and technologies from my projects.',
  'Projektbeispiel: Wer wird Millionär?': 'Project example: Who Wants to Be a Millionaire?',
  'Technische Grundlagen für Geräte, Netzwerke und Systeme.':
    'Technical foundations for devices, networks and systems.',
  'Computer und Komponenten verstehen, zerlegen und zusammenbauen.':
    'Understand, take apart and assemble computers and components.',
  'PC-Komponenten': 'PC components',
  Werkzeuge: 'Tools',
  'ESD-Massnahmen': 'ESD precautions',
  Dokumentation: 'Documentation',
  'Netzwerk-Grundlagen': 'Networking fundamentals',
  'Netzwerke verstehen, prüfen und testen.': 'Understand, inspect and test networks.',
  'OSI-Modell': 'OSI model',
  'IP-Grundlagen': 'IP fundamentals',
  Netzwerktools: 'Network tools',
  'Linux-Grundlagen': 'Linux fundamentals',
  'Ubuntu installieren und mit Linux arbeiten.': 'Install Ubuntu and work with Linux.',
  'Boot-Prozesse': 'Boot processes',
  Dateisysteme: 'File systems',
  Berechtigungen: 'Permissions',
  'Grundlagen zum Schutz von Informationen und Systemen.': 'Fundamentals of protecting information and systems.',
  Informationssicherheit: 'Information security',
  Systemsicherheit: 'System security',
  Applikationssicherheit: 'Application security',
  'Werkzeuge und Methoden für Zusammenarbeit und Alltag.': 'Tools and methods for collaboration and everyday work.',
  'Office-Kenntnisse': 'Office skills',
  'Grundlagen für die tägliche Arbeit mit Office.': 'Fundamentals for everyday work with Office.',
  'E-Mail-Grundlagen': 'Email fundamentals',
  Projektmanagement: 'Project management',
  'Projekte mit agilen Methoden organisieren.': 'Organise projects with agile methods.',
  'Agile Methoden': 'Agile methods',
  'Arbeitswelt und Medien': 'Work and media',
  'Arbeitsinstrumente und verantwortungsvoller Umgang mit Medien.': 'Work tools and responsible use of media.',
  Ergonomie: 'Ergonomics',
  Umweltschutz: 'Environmental protection',
  Medienkompetenz: 'Media literacy',
  Urheberrecht: 'Copyright',
  'Datenschutz | Philippe Saxer': 'Privacy | Philippe Saxer',
  'Informationen zum Datenschutz auf der Portfolioseite von Philippe Saxer.':
    "Privacy information for Philippe Saxer's portfolio website.",
  'Datenschutz.': 'Privacy.',
  'Hier erfährst du, welche Daten beim Besuch dieser Website und bei einer Kontaktaufnahme verarbeitet werden.':
    'Find out what data is processed when you visit this website or get in touch.',
  'Verantwortlich und Kontakt': 'Controller and contact',
  'Hosting und Zugriffsdaten': 'Hosting and access data',
  'Diese Website wird über GitHub Pages von GitHub, Inc. bereitgestellt. Beim Aufruf werden technische Verbindungsdaten an den Hosting-Anbieter übermittelt. GitHub gibt an, die IP-Adresse von Besuchenden aus Sicherheitsgründen zu protokollieren und zu speichern – unabhängig davon, ob sie bei GitHub angemeldet sind.':
    "This website is hosted on GitHub Pages by GitHub, Inc. Technical connection data is sent to the hosting provider when you visit. GitHub states that it logs and stores visitors' IP addresses for security reasons, whether or not they are signed in to GitHub.",
  'GitHub ist ein Anbieter mit Sitz in den USA. Daten können im Rahmen des Hostings ausserhalb der Schweiz verarbeitet werden. Weitere Informationen zur Verarbeitung und Aufbewahrung findest du in der':
    'GitHub is based in the United States. Hosting data may be processed outside Switzerland. For more information about processing and retention, see the',
  'Datenschutzerklärung von GitHub': 'GitHub Privacy Statement',
  'E-Mail-Kontakt': 'Email contact',
  'Wenn du mir eine E-Mail schreibst, verarbeite ich deine E-Mail-Adresse und den Inhalt deiner Nachricht, um deine Anfrage zu bearbeiten und zu beantworten. Dabei werden auch die beteiligten E-Mail-Anbieter technisch eingebunden.':
    'If you email me, I process your email address and message content to handle and reply to your enquiry. The email providers involved also process the message.',
  'Cookies und externe Dienste': 'Cookies and external services',
  'Ich setze auf dieser Website keine eigenen Cookies, keine Analyse- oder Werbedienste und keine externen Schriftarten ein. Die Website bindet keine Social-Media-Inhalte ein. Die GitHub-Links führen erst beim Anklicken zur externen Website; dort gelten die Datenschutzhinweise des jeweiligen Anbieters.':
    "This website does not use its own cookies, analytics or advertising services, or external fonts. It does not embed social media content. GitHub links only take you to the external site when clicked; the provider's privacy policy applies there.",
  'Automatische Übersetzungen': 'Automatic translations',
  'Wenn die Browsersprache weder Deutsch noch Englisch ist, werden die festen, veröffentlichten Texte dieser Website zur Übersetzung an Google Translate übermittelt. Dabei erhält Google auch Verbindungsdaten wie deine IP-Adresse und die gewünschte Sprache. Eigene Notizen und Zeichnungen werden nicht übertragen. Übersetzungen können im lokalen Speicher des Browsers zwischengespeichert werden. Ist der Dienst nicht verfügbar, wird Englisch angezeigt.':
    "If your browser language is neither German nor English, this website's fixed, published text is sent to Google Translate for translation. Google also receives connection data such as your IP address and the requested language. Your own notes and drawings are not sent. Translations may be cached in your browser's local storage. If the service is unavailable, English is displayed.",
  'Deine Rechte': 'Your rights',
  'Bei Fragen zum Datenschutz kannst du mich per E-Mail kontaktieren. Je nach anwendbarem Recht kannst du insbesondere Auskunft über deine Daten sowie deren Berichtigung oder Löschung verlangen.':
    'If you have privacy questions, you can contact me by email. Depending on the applicable law, you may request access to, correction or deletion of your data.',
  'Philippes Welt': "Philippe's world",
  'Erkunde Philippes interaktiven Portfolio-Raum.': "Explore Philippe's interactive portfolio room.",
  'Interaktiver 3D-Raum': 'Interactive 3D room',
  'Neben dem Fussballtor hängen drei Fotos von Philippe. Er spielt mit Leidenschaft Fussball beim FC Brugg.':
    'Three photos of Philippe hang beside the football goal. He is passionate about playing football for FC Brugg.',
  'Welt wird vorbereitet': 'Preparing the world',
  'WELT BEREIT': 'WORLD READY',
  'Intro überspringen': 'Skip intro',
  'Schön, dass du hier bist.': "It's great to have you here.",

  'Entdecke meinen Arbeitsplatz, die Beat-Ecke und die Penalty-Zone.':
    'Explore my workspace, beat corner and penalty area.',
  Bewegen: 'Move',
  LEERTASTE: 'SPACE',
  Rennen: 'Run',
  'Beat-Studio': 'Beat studio',
  Blickempfindlichkeit: 'Look sensitivity',
  Springen: 'Jump',
  MAUS: 'MOUSE',
  Umsehen: 'Look around',
  Interagieren: 'Interact',
  'Raum betreten': 'Enter the room',
  'Station direkt öffnen': 'Open a station directly',
  'Beat-Station': 'Beat station',
  'Mehr von mir': 'More from me',
  'Meinen 3D-Raum besuchen': 'Visit my 3D room',
  'Alle Kenntnisse': 'All skills',
  'Einstellungen öffnen': 'Open settings',
  'ESC FÜR MENÜ': 'ESC FOR MENU',
  Steuerung: 'Controls',
  Vorwärts: 'Forward',
  Links: 'Left',
  Zurück: 'Back',
  Rechts: 'Right',
  'Schieb den Joystick, um zu laufen.': 'Push the joystick to walk.',
  'Wisch über den Raum, um dich umzusehen.': 'Swipe across the room to look around.',
  'Tippe auf den Pfeil, um zu springen.': 'Tap the arrow to jump.',
  'Geh zu einer Raute, um etwas zu öffnen.': 'Walk to a diamond to open something.',
  Überspringen: 'Skip',
  'Alles klar': 'Got it',
  'Steuerung zeigen': 'Show controls',
  Einstellungen: 'Settings',
  'Wähle die Darstellung, die zu deinem Gerät passt.': 'Choose the graphics setting that suits your device.',
  Grafik: 'Graphics',
  'Hohe Qualität': 'High quality',
  'Weiter erkunden': 'Keep exploring',
  'Ton: an': 'Sound: on',
  'Ton: aus': 'Sound: off',
  'Zum Portfolio': 'To portfolio',
  'Licht ausschalten': 'Turn light off',
  'Licht einschalten': 'Turn light on',
  'Aktuelle Projekte': 'Current projects',
  'Auf der Couch': 'On the sofa',
  Aufstehen: 'Stand up',
  'Ziehen zum Umsehen · E oder Esc zum Aufstehen': 'Drag to look around · E or Esc to stand up',
  'Lokale Projektnotiz eingeben und mit Enter speichern': 'Enter a local project note and press Enter to save',
  '3D-Projektboard ↗': '3D project board ↗',
  'Zurück in den Raum': 'Back to the room',
  Stationssteuerung: 'Station controls',
  'Beat abspielen oder pausieren': 'Play or pause beat',
  'Audiodatei auswählen': 'Select an audio file',
  'Lokale Projektnotiz hinzufügen': 'Add a local project note',
  'TORE 0 / 0 · SERIE 0': 'GOALS 0 / 0 · STREAK 0',
  'Klicke oder tippe ins Tor, um zu schiessen.': 'Click or tap the goal to shoot.',
  'Wähle dein Ziel.': 'Choose your target.',
  'Der Raum konnte nicht gestartet werden.': 'The room could not be started.',
  'Dein Browser unterstützt möglicherweise kein WebGL.': 'Your browser may not support WebGL.',
  'JavaScript ist für den Raum nötig.': 'JavaScript is required for the room.',
  'Zum Raum': 'Back to room',
  'Entdecke sechs Beats von Philippe Saxer in einem interaktiven 3D-Musikstudio.':
    'Discover six beats by Philippe Saxer in an interactive 3D music studio.',
  'Interaktives 3D-Studio mit Laptop, Keyboard und Lautsprechern':
    'Interactive 3D studio with laptop, keyboard and speakers',
  'Studio-Stationen': 'Studio stations',
  Boxen: 'Speakers',
  '3D-Beatstudio': '3D beat studio',
  'Meine Beats – am Laptop auswählen und abspielen': 'My beats – select and play them on the laptop',
  'MIDI-Keyboard – Tasten auswählen': 'MIDI keyboard – select keys',
  'Lautsprecher und animierte Noten': 'Speakers and animated notes',
  'Vorheriger Beat': 'Previous beat',
  'Beat abspielen': 'Play beat',
  'Beat pausieren': 'Pause beat',
  'Nächster Beat': 'Next beat',
  Lautstärke: 'Volume',
  'Keyboard und Drum-Pads spielen': 'Play keyboard and drum pads',
  'Keyboard: A bis K und die Tasten dazwischen. Drum-Pads: 1 bis 8.':
    'Keyboard: A to K and the keys between them. Drum pads: 1 to 8.',
  Klaviatur: 'Piano keyboard',
  'Projektboard | Philippe Saxer': 'Project board | Philippe Saxer',
  'Eine räumliche Reise durch Philippes Ideen und aktuelle Projekte.':
    "A 3D journey through Philippe's ideas and current projects.",
  'Dreidimensionales Ideenboard mit Projektnotizen': '3D idea board with project notes',
  'Stationen des Ideenboards': 'Idea board stations',
  Überblick: 'Overview',
  'Deine Ideen': 'Your ideas',
  'Deine Ideen.': 'Your ideas.',
  'Projekte, an denen ich aktuell arbeite.': "Projects I'm currently working on.",
  'Ideen, die weitergehen.': 'Ideas in motion.',
  'Willkommen an meinem Projektboard. Scrolle durch die Ideen und entdecke meine aktuellen Projekte.':
    'Welcome to my project board. Scroll through the ideas and discover my current projects.',
  'Meine 3D-Welt': 'My 3D world',
  'Ein interaktiver Raum für Portfolio, Musik und Fussball.':
    'An interactive space for my portfolio, music and football.',
  'Die Welt betreten': 'Enter the world',
  'Digitale Hilfetickets und Kommunikation im Unterricht.': 'Digital help tickets and classroom communication.',
  'Mehr Projekte ansehen': 'Explore more projects',
  'Einsatzzeiten für Freiwillige einfach erfassen.': 'Easily record volunteer working hours.',
  'Schreibe mit dem Marker auf das Board. Die Zeichnung bleibt lokal in diesem Browser und erscheint auch am Whiteboard im Raum.':
    'Write on the board with the marker. Your drawing stays in this browser and also appears on the whiteboard in the room.',
  'Whiteboard-Werkzeuge': 'Whiteboard tools',
  '✎ Marker verwenden': '✎ Use marker',
  '✓ Marker aktiv · Fertig': '✓ Marker active · Done',
  Rückgängig: 'Undo',
  'Zeichnung löschen': 'Clear drawing',
  '3D-Station Interessen': '3D station: interests',
  '3D-Station künstliche Intelligenz': '3D station: artificial intelligence',
  '3D-Station Videospiele': '3D station: video games',
  '3D-Ansicht wird geladen … Die Leseansicht bleibt verfügbar.':
    'Loading the 3D view … The reading view remains available.',
  'Die 3D-Ansicht ist nicht mehr verfügbar. Du kannst hier weiterlesen oder die Seite neu laden.':
    'The 3D view is no longer available. You can continue reading here or reload the page.',
  'Die 3D-Ansicht konnte nicht geladen werden. Du kannst das Portfolio hier lesen oder es erneut versuchen.':
    'The 3D view could not be loaded. You can read the portfolio here or try again.',
  'E-Mail-Adresse kopiert.': 'Email address copied.',
  'Kopieren nicht möglich. Die Adresse steht direkt darüber.': 'Could not copy. The address is shown above.',
  '← Zurück in den Raum': '← Back to the room',
  'Zurück in den 3D-Raum': 'Back to the 3D room',
  Karussell: 'Carousel',
  'Hallo, ich bin Philippe!': "Hi, I'm Philippe!",
  'Informatik EFZ – Applikationsentwicklung': 'IT specialist EFZ – application development',
  'Bei Migros lerne ich Software zu entwickeln. KI und Spiele interessieren mich.':
    "At Migros, I'm learning software development. I'm interested in AI and games.",
  'SCROLLEN, UM MEHR ZU ENTDECKEN': 'SCROLL TO EXPLORE',
  'LESEANSICHT  ↗': 'READING VIEW  ↗',
  'ÜBER MICH': 'ABOUT ME',
  'Lernender Informatiker EFZ Fachrichtung Applikationsentwicklung.':
    'IT apprentice EFZ specialising in application development.',
  'Bei Migros lerne ich Software zu entwickeln. KI und Spieleentwicklung interessieren mich besonders.':
    "At Migros, I'm learning software development. AI and game development particularly interest me.",
  'MEIN WEG': 'MY PATH',
  PROJEKTE: 'PROJECTS',
  BEREICHE: 'AREAS',
  AUSBILDUNG: 'TRAINING',
  'SCROLLEN, UM DEN ARBEITSPLATZ ZU ERKUNDEN': 'SCROLL TO EXPLORE THE WORKSPACE',
  'TASTE WÄHLEN': 'CHOOSE A KEY',
  'PROJEKTERKLÄRUNG ÖFFNEN  ↗': 'OPEN PROJECT DETAILS  ↗',
  '←  VORHERIGE': '←  PREVIOUS',
  'NÄCHSTE  →': 'NEXT  →',
  PROGRAMMIEREN: 'PROGRAMMING',
  'Mich begeistert, wie aus Ideen nutzbare Software entsteht.': 'I love seeing ideas become useful software.',
  'KI UND LERNEN': 'AI AND LEARNING',
  'Ich interessiere mich für künstliche Intelligenz und Machine Learning.':
    "I'm interested in artificial intelligence and machine learning.",
  VIDEOSPIELE: 'VIDEO GAMES',
  'Ich spiele gerne und interessiere mich für die Entwicklung von Videospielen.':
    'I enjoy playing video games and learning how they are made.',
  'HALLO!': 'HELLO!',
  'Fragen, Projekte oder Austausch: Ich freue mich auf deine Nachricht.':
    "Questions, projects or a chat: I'd love to hear from you.",
  'E-MAIL SCHREIBEN  ↗': 'SEND AN EMAIL  ↗',
  'Impressum und Datenschutz findest du in der Leseansicht.':
    'The legal notice and privacy policy are available in the reading view.',
  'Zum Portfolio': 'To portfolio',
  'Penalty spielen': 'Play penalties',
  'Beat-Studio öffnen': 'Open beat studio',
  'Whiteboard öffnen': 'Open whiteboard',
  'Auf die Couch setzen': 'Sit on the sofa',
  'BEAT-STATION': 'BEAT STATION',
  PROJEKTBOARD: 'PROJECT BOARD',
  'Tippe auf das Tor, um zu schiessen.': 'Tap the goal to shoot.',
  'Klicke ins Tor. Pfeiltasten und Leertaste funktionieren ebenfalls.':
    'Click the goal. Arrow keys and the space bar also work.',
  'Der Ball fliegt …': 'The ball is in flight …',
  'Tor! Starker Schuss.': 'Goal! Great shot.',
  'Der Torwart hält.': 'The goalkeeper saves it.',
  'Knapp vorbei.': 'Just wide.',
  'Ich spiele mit Leidenschaft Fussball beim FC Brugg.': "I'm passionate about playing football for FC Brugg.",
  'FUSSBALL / FC BRUGG': 'FOOTBALL / FC BRUGG',
  'Ideen, Projekte und ein bisschen Neugier.': 'Ideas, projects and a little curiosity.',
  'PORTFOLIO ÖFFNEN  ↗': 'OPEN PORTFOLIO  ↗',
  'INTERAKTIVES PORTFOLIO': 'INTERACTIVE PORTFOLIO',
  'FREIWILLIGEN-APP': 'VOLUNTEER APP',
  'DEIN PLATZ AUF DEM BOARD': 'YOUR SPACE ON THE BOARD',
  'Eigene Zeichnung auf dem Projektboard.': 'Your drawing on the project board.',
  'Lokale Notiz auf diesem Gerät': 'Local note on this device',
  'LOKALE NOTIZ': 'LOCAL NOTE',
  'In Arbeit': 'In progress',
  'PROJEKTE, GEDANKEN UND NEUE WEGE': 'PROJECTS, THOUGHTS AND NEW DIRECTIONS',
  'EIN BOARD VOLLER PROJEKTE, GEDANKEN UND NEUER WEGE': 'A BOARD FULL OF PROJECTS, THOUGHTS AND NEW DIRECTIONS',
  'MARKER WÄHLEN  /  HIER SCHREIBEN': 'SELECT MARKER  /  WRITE HERE',
  'KLICKEN  /  MEHR ENTDECKEN': 'CLICK  /  EXPLORE MORE',
  'Die gespeicherte Zeichnung konnte nicht geladen werden.': 'The saved drawing could not be loaded.',
  'Speichern nicht möglich. Die Zeichnung bleibt nur während dieses Besuchs sichtbar.':
    'Unable to save. The drawing will only remain visible during this visit.',
  'Die Zeichnung konnte nicht geladen werden.': 'The drawing could not be loaded.',
  'Die Zeichenfläche ist voll. Entferne einen Strich, um weiterzuzeichnen.':
    'The drawing is full. Undo a stroke to keep drawing.',
  'Noch keine Beats hinterlegt': 'No beats available yet',
  'Noch keine Beats': 'No beats yet',
  PAUSIERT: 'PAUSED',
  'WIRD GESPIELT': 'PLAYING',
  BEREIT: 'READY',
  'Eigene Audiodatei direkt testen': 'Test your own audio file',
  'Eigene Datei testen': 'Test your own file',
  VORHERIG: 'PREVIOUS',
  ABSPIELEN: 'PLAY',
  NÄCHSTER: 'NEXT',
  'DATEI LADEN': 'LOAD FILE',
  'Dateien bleiben auf diesem Gerät': 'Files stay on this device',
  'Bleibt auf diesem Gerät': 'Stays on this device',
  ZURÜCK: 'BACK',
  WEITER: 'NEXT',
  'Projektnotiz eingeben und Enter drücken': 'Enter a project note and press Enter',
  '+ NOTIZ': '+ NOTE',
  LÖSCHEN: 'DELETE',
  '+ LOKALE NOTIZ': '+ LOCAL NOTE',
  VORHERIGE: 'PREVIOUS',
  NÄCHSTE: 'NEXT',
  'LETZTE LÖSCHEN': 'DELETE LAST',
  'Meine Beats': 'My beats',
  'Wähle einen Beat oder nutze die Steuerung.': 'Choose a beat or use the controls.',
  AUSGEWÄHLT: 'SELECTED',
  'E / KLICK: BEAT-STUDIO ÖFFNEN': 'E / CLICK: OPEN BEAT STUDIO',
  'Klicke oder tippe auf einen Beat.': 'Click or tap a beat.',
  'Das Instrument konnte nicht gestartet werden.': 'The instrument could not be started.',
  'Der Beat konnte nicht abgespielt werden. Bitte versuche es erneut.':
    'The beat could not be played. Please try again.',
  'Dieser Beat konnte nicht geladen werden.': 'This beat could not be loaded.',
  'Die 3D-Ansicht ist nicht verfügbar. Die Beats können weiterhin abgespielt werden.':
    'The 3D view is unavailable. You can still play the beats.',
  'Datei konnte nicht abgespielt werden': 'The file could not be played',
  'Wiedergabe nicht möglich': 'Playback unavailable',
};

export async function prepareLanguage() {
  if (!isEnglish || primaryLanguage === 'en') return;
  const target =
    primaryLanguage === 'zh' ? (/hant|tw|hk|mo/.test(browserLanguage) ? 'zh-TW' : 'zh-CN') : primaryLanguage;
  try {
    const { loadRemoteTranslations } = await import('./remote-translations.js');
    const translated = await loadRemoteTranslations(Object.values(english), target);
    if (!translated) return;
    remoteTranslations = translated;
    language = target;
    isRTL = ['ar', 'fa', 'he', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv'].includes(primaryLanguage);
  } catch {
    /* English remains available if the service cannot be reached. */
  }
}

export function t(value) {
  if (!isEnglish || typeof value !== 'string') return value;
  const base = english[value] ?? value;
  return remoteTranslations?.[base] ?? base;
}
export function format(value, ...args) {
  return t(value).replace(/\{(\d+)\}/g, (match, index) => (args[index] === undefined ? match : String(args[index])));
}

// Translate authored UI text once, before a page's interactive code reads it.
export function translateDocument(root = document) {
  if (!isEnglish) return;
  const doc = root.nodeType === 9 ? root : root.ownerDocument;
  if (root.nodeType === 9 && root.documentElement) {
    root.documentElement.lang = language;
    root.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  }
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || parent.closest('script,style,pre,code,svg,noscript,textarea,[contenteditable]')) continue;
    const match = node.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!match || !match[2]) continue;
    const key = match[2].replace(/\s+/g, ' ');
    if (Object.prototype.hasOwnProperty.call(english, key)) node.nodeValue = match[1] + t(key) + match[3];
  }
  root.querySelectorAll('a[href^="https://docs.github.com/de/"]').forEach((link) => {
    link.setAttribute(
      'href',
      link.getAttribute('href').replace('https://docs.github.com/de/', 'https://docs.github.com/en/'),
    );
  });
  root.querySelectorAll('[aria-label],[alt],[title],[placeholder],meta[content]').forEach((element) => {
    for (const attribute of ['aria-label', 'alt', 'title', 'placeholder', 'content']) {
      if (!element.hasAttribute(attribute)) continue;
      const value = element.getAttribute(attribute);
      if (Object.prototype.hasOwnProperty.call(english, value)) element.setAttribute(attribute, t(value));
    }
  });
}
