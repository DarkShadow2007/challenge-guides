import json
# Champions guide UI text. Pokémon, move, item and ability names come from the names-*.json files, not from here.
EN = {
 "chTitle": "Pokémon Champions · Team & Battle Guide",
 "chSub": "Team builder, recommended sets, damage calc and practice battles for {0}. Level 50, stat points, one Mega per battle.",
 "chTabTeam": "Team", "chTabDex": "Pokédex", "chTabBattle": "Battle", "chTabCalc": "Calc", "chTabNews": "News",
 "chTeamT": "Your team", "chTeamP": "Up to six Pokémon at level {0}. Each has {1} stat points (at most {2} in one stat). No item twice on a team.",
 "chMegaOne": "Only one Pokémon can Mega Evolve per battle. More Mega Stones on the team are fine; you choose which one evolves.",
 "chAdd": "Add Pokémon {0}", "chSearch": "Search a Pokémon…", "chNone": "Nothing found.",
 "chSetN": "Set {0}", "chRole": "Role: {0}", "chEdit": "Edit", "chRemove": "Remove", "chDone": "Done",
 "chAbility": "Ability", "chItem": "Item", "chNature": "Nature", "chMoves": "Moves", "chSP": "Stat points: {0} of {1}",
 "chDupIt": "already on another Pokémon", "chSpOver": "{0} of {1} stat points",
 "chIO": "Import / export (Showdown text)", "chIOP": "Paste a team in Pokémon Showdown's text format, or copy yours from here. EVs are read as stat points (values over 32 are divided by 8).",
 "chImport": "Import", "chCopy": "Copy", "chClear": "Clear team", "chSure": "Tap again to clear", "chCopied": "Copied.",
 "chImported": "Imported {0} Pokémon.", "chNotFound": "Not in Champions: {0}.", "chPasteBad": "No Pokémon found in that text.",
 "chDexT": "Pokédex", "chDexP": "{0} Pokémon you can use in Champions right now, {1} of them Mega Evolutions.", "chAll": "All", "chCount": "{0} shown",
 "chBst": "Base stat total {0}", "chAbilities": "Abilities", "chSetsD": "Recommended sets · doubles", "chSetsS": "Recommended sets · singles",
 "chNoSet": "No recommended set yet.", "chAddSet": "Add to team", "chMovesL": "Moves it can learn ({0})",
 "chFmtD": "Doubles (bring 6, pick 4)", "chFmtS": "Singles (bring 6, pick 3)",
 "chOpp": "Opponent team", "chOwnT": "A team you pasted.", "chFoeBring": "Faded Pokémon stay home: the opponent brings the {0} that do best against your six.",
 "chPaste": "Battle a team you paste", "chPasteP": "Paste a team in Showdown's text format (for example a team you met in ranked) to practise against it.", "chPasteN": "Name (optional)",
 "chPasteAdd": "Add opponent", "chPasteDel": "Remove this opponent", "chPasteDef": "My opponent {0}",
 "chNoTeam": "Build a team first: add up to six Pokémon in the Team tab.", "chGoTeam": "Go to Team",
 "chBring": "Bring {0} of your {1}", "chBest": "Best picks against this team: {0}.", "chUseBest": "Use ⭐ picks",
 "chCalcT": "Damage calc", "chCalcP": "Your Pokémon against any Pokémon with its recommended set, at level 50, no field effects.",
 "chCalcVs": "Against", "chCalcSet": "{0}: {1} set with {2}.", "chCalcYou": "{0} → {1}", "chCalcThem": "{0} → {1}",
 "chKO": "knocks out", "chKOc": "can knock out", "chSpeed": "Speed: {0} {1} · {2} {3}",
 "chNewsT": "News", "chSrc": "Data: Pokémon Showdown's Champions files ({0}). Pictures: Pokémon Champions, Showdown (github.com/smogon/sprites), PokéAPI. Fan-made, not affiliated with The Pokémon Company.",
 "chNw1T": "Pokémon Champions guide",
 "chNw1P": "A new guide for Pokémon Champions, built on the same battle engine as the Boundless Black 2 guide. Build a team with recommended sets for singles and doubles, look up every Pokémon and Mega, check damage, and practise against common team styles or any team you paste. Battles follow Champions' rules: level 50, stat points, bring 6 and pick 3 or 4, one Mega per battle, shorter sleep and freeze, rarer full paralysis, Snow and terrains.",
 "chA_sun": "Sun", "chA_rain": "Rain", "chA_tr": "Trick Room", "chA_tailwind": "Tailwind", "chA_psy": "Psychic Terrain", "chA_sand": "Sand", "chA_snow": "Snow", "chA_intim": "Intimidate balance",
 "chA_bal": "Balance", "chA_off": "Offense", "chA_stall": "Stall", "chA_hyper": "Hyper offense",
 "chAD_sun": "Sun from Mega Charizard Y powers Fire moves and Chlorophyll.", "chAD_rain": "Pelipper's rain doubles Swift Swim speed and powers Water moves.",
 "chAD_tr": "Trick Room lets slow, strong Pokémon move first.", "chAD_tailwind": "Tailwind doubles speed for fast, hard-hitting attackers.",
 "chAD_psy": "Psychic Terrain blocks priority and powers Psychic moves.", "chAD_sand": "Sand Stream with Sand Rush and sturdy Steel types.",
 "chAD_snow": "Snow boosts Ice types' Defense and Slush Rush speed.", "chAD_intim": "Intimidate, Fake Out and bulky pivots wear you down.",
 "chAD_bal": "Bulky core with hazards and a Mega to break through.", "chAD_off": "Fast attackers and setup sweepers.",
 "chAD_stall": "Walls, hazards and recovery: win by outlasting you.", "chAD_hyper": "All-out attack from the first turn.",
 "chR_avpivot": "Assault Vest pivot", "chR_bulkyattacker": "Bulky attacker", "chR_bulkysetup": "Bulky setup", "chR_bulkysupport": "Bulky support",
 "chR_choiceitemuser": "Choice item", "chR_doublesbulkyattacker": "Bulky attacker", "chR_doublesbulkysetup": "Bulky setup", "chR_doublesfastattacker": "Fast attacker",
 "chR_doublessetupsweeper": "Setup sweeper", "chR_doublessupport": "Support", "chR_doubleswallbreaker": "Wallbreaker", "chR_fastattacker": "Fast attacker",
 "chR_fastsupport": "Fast support", "chR_offensiveprotect": "Attacker with Protect", "chR_setupsweeper": "Setup sweeper", "chR_wallbreaker": "Wallbreaker",
}
TR = {
'de': {
 "chTitle": "Pokémon Champions · Team- & Kampf-Guide",
 "chSub": "Team-Builder, empfohlene Sets, Schadensrechner und Übungskämpfe für {0}. Level 50, Statuspunkte, eine Mega pro Kampf.",
 "chTabTeam": "Team", "chTabDex": "Pokédex", "chTabBattle": "Kampf", "chTabCalc": "Rechner", "chTabNews": "Neues",
 "chTeamT": "Dein Team", "chTeamP": "Bis zu sechs Pokémon auf Level {0}. Jedes hat {1} Statuspunkte (höchstens {2} in einem Wert). Kein Item doppelt im Team.",
 "chMegaOne": "Nur ein Pokémon kann pro Kampf mega-entwickeln. Mehr Mega-Steine im Team sind erlaubt; du wählst, welches sich entwickelt.",
 "chAdd": "Pokémon {0} hinzufügen", "chSearch": "Pokémon suchen…", "chNone": "Nichts gefunden.",
 "chSetN": "Set {0}", "chRole": "Rolle: {0}", "chEdit": "Bearbeiten", "chRemove": "Entfernen", "chDone": "Fertig",
 "chAbility": "Fähigkeit", "chItem": "Item", "chNature": "Wesen", "chMoves": "Attacken", "chSP": "Statuspunkte: {0} von {1}",
 "chDupIt": "schon bei einem anderen Pokémon", "chSpOver": "{0} von {1} Statuspunkten",
 "chIO": "Import / Export (Showdown-Text)", "chIOP": "Füge ein Team im Textformat von Pokémon Showdown ein oder kopiere deins von hier. EVs werden als Statuspunkte gelesen (Werte über 32 werden durch 8 geteilt).",
 "chImport": "Importieren", "chCopy": "Kopieren", "chClear": "Team leeren", "chSure": "Zum Leeren nochmal tippen", "chCopied": "Kopiert.",
 "chImported": "{0} Pokémon importiert.", "chNotFound": "Nicht in Champions: {0}.", "chPasteBad": "In dem Text wurde kein Pokémon gefunden.",
 "chDexT": "Pokédex", "chDexP": "{0} Pokémon, die du in Champions gerade nutzen kannst, davon {1} Mega-Entwicklungen.", "chAll": "Alle", "chCount": "{0} angezeigt",
 "chBst": "Basiswerte gesamt {0}", "chAbilities": "Fähigkeiten", "chSetsD": "Empfohlene Sets · Doppel", "chSetsS": "Empfohlene Sets · Einzel",
 "chNoSet": "Noch kein empfohlenes Set.", "chAddSet": "Zum Team", "chMovesL": "Erlernbare Attacken ({0})",
 "chFmtD": "Doppel (6 mitbringen, 4 wählen)", "chFmtS": "Einzel (6 mitbringen, 3 wählen)",
 "chOpp": "Gegnerisches Team", "chOwnT": "Ein Team, das du eingefügt hast.", "chFoeBring": "Blasse Pokémon bleiben zu Hause: Der Gegner bringt die {0} mit, die gegen deine sechs am besten sind.",
 "chPaste": "Gegen ein eingefügtes Team kämpfen", "chPasteP": "Füge ein Team im Showdown-Textformat ein (z. B. eins aus dem Ranglistenkampf), um dagegen zu üben.", "chPasteN": "Name (optional)",
 "chPasteAdd": "Gegner hinzufügen", "chPasteDel": "Diesen Gegner entfernen", "chPasteDef": "Mein Gegner {0}",
 "chNoTeam": "Stell zuerst ein Team zusammen: Füge im Tab Team bis zu sechs Pokémon hinzu.", "chGoTeam": "Zum Team",
 "chBring": "{0} von deinen {1} mitbringen", "chBest": "Beste Wahl gegen dieses Team: {0}.", "chUseBest": "⭐ Auswahl nehmen",
 "chCalcT": "Schadens\u00adrechner", "chCalcP": "Dein Pokémon gegen jedes Pokémon mit seinem empfohlenen Set, Level 50, ohne Feldeffekte.",
 "chCalcVs": "Gegen", "chCalcSet": "{0}: Set {1} mit {2}.", "chCalcYou": "{0} → {1}", "chCalcThem": "{0} → {1}",
 "chKO": "besiegt", "chKOc": "kann besiegen", "chSpeed": "Initiative: {0} {1} · {2} {3}",
 "chNewsT": "Neues", "chSrc": "Daten: die Champions-Dateien von Pokémon Showdown ({0}). Bilder: Pokémon Champions, Showdown (github.com/smogon/sprites), PokéAPI. Fan-Projekt, nicht verbunden mit The Pokémon Company.",
 "chNw1T": "Guide für Pokémon Champions",
 "chNw1P": "Ein neuer Guide für Pokémon Champions, gebaut auf derselben Kampf-Engine wie der Boundless-Black-2-Guide. Stell ein Team mit empfohlenen Sets für Einzel und Doppel zusammen, schlag jedes Pokémon und jede Mega nach, prüfe den Schaden und übe gegen typische Teamstile oder jedes Team, das du einfügst. Die Kämpfe folgen den Champions-Regeln: Level 50, Statuspunkte, 6 mitbringen und 3 oder 4 wählen, eine Mega pro Kampf, kürzerer Schlaf und kürzeres Einfrieren, seltenere volle Paralyse, Schnee und Felder.",
 "chA_sun": "Sonne", "chA_rain": "Regen", "chA_tr": "Bizarroraum", "chA_tailwind": "Rückenwind", "chA_psy": "Psychofeld", "chA_sand": "Sand", "chA_snow": "Schnee", "chA_intim": "Bedroher-Balance",
 "chA_bal": "Balance", "chA_off": "Offensive", "chA_stall": "Stall", "chA_hyper": "Hyper-Offensive",
 "chAD_sun": "Sonne von Mega-Glurak Y stärkt Feuer-Attacken und Chlorophyll.", "chAD_rain": "Pelipers Regen verdoppelt Wassertempo und stärkt Wasser-Attacken.",
 "chAD_tr": "Der Bizarroraum lässt langsame, starke Pokémon zuerst angreifen.", "chAD_tailwind": "Rückenwind verdoppelt die Initiative schneller, starker Angreifer.",
 "chAD_psy": "Das Psychofeld blockt Erstschlag-Attacken und stärkt Psycho-Attacken.", "chAD_sand": "Sandsturm mit Sandscharrer und robusten Stahl-Pokémon.",
 "chAD_snow": "Schnee stärkt die Verteidigung von Eis-Pokémon und Schneescharrer.", "chAD_intim": "Bedroher, Mogelhieb und robuste Wechsler zermürben dich.",
 "chAD_bal": "Robuster Kern mit Fallen und einer Mega zum Durchbrechen.", "chAD_off": "Schnelle Angreifer und Pokémon, die sich hochpushen.",
 "chAD_stall": "Mauern, Fallen und Heilung: gewinnt durch Ausdauer.", "chAD_hyper": "Voller Angriff ab der ersten Runde.",
 "chR_avpivot": "Wechsler mit Offensivweste", "chR_bulkyattacker": "Robuster Angreifer", "chR_bulkysetup": "Robuster Hochpusher", "chR_bulkysupport": "Robuste Unterstützung",
 "chR_choiceitemuser": "Wahl-Item", "chR_doublesbulkyattacker": "Robuster Angreifer", "chR_doublesbulkysetup": "Robuster Hochpusher", "chR_doublesfastattacker": "Schneller Angreifer",
 "chR_doublessetupsweeper": "Hochpusher", "chR_doublessupport": "Unterstützung", "chR_doubleswallbreaker": "Mauerbrecher", "chR_fastattacker": "Schneller Angreifer",
 "chR_fastsupport": "Schnelle Unterstützung", "chR_offensiveprotect": "Angreifer mit Schutzschild", "chR_setupsweeper": "Hochpusher", "chR_wallbreaker": "Mauerbrecher"},
'fr': {
 "chTitle": "Pokémon Champions · Guide d’équipe et de combat",
 "chSub": "Créateur d’équipe, sets recommandés, calculateur de dégâts et combats d’entraînement pour {0}. Niveau 50, points de stats, une Méga par combat.",
 "chTabTeam": "Équipe", "chTabDex": "Pokédex", "chTabBattle": "Combat", "chTabCalc": "Calcul", "chTabNews": "Nouveautés",
 "chTeamT": "Ton équipe", "chTeamP": "Jusqu’à six Pokémon au niveau {0}. Chacun a {1} points de stats (au plus {2} dans une stat). Pas deux fois le même objet.",
 "chMegaOne": "Un seul Pokémon peut méga-évoluer par combat. Plusieurs Méga-Gemmes dans l’équipe, c’est permis ; tu choisis lequel évolue.",
 "chAdd": "Ajouter le Pokémon {0}", "chSearch": "Chercher un Pokémon…", "chNone": "Rien trouvé.",
 "chSetN": "Set {0}", "chRole": "Rôle : {0}", "chEdit": "Modifier", "chRemove": "Retirer", "chDone": "Terminé",
 "chAbility": "Talent", "chItem": "Objet", "chNature": "Nature", "chMoves": "Capacités", "chSP": "Points de stats : {0} sur {1}",
 "chDupIt": "déjà sur un autre Pokémon", "chSpOver": "{0} sur {1} points de stats",
 "chIO": "Importer / exporter (texte Showdown)", "chIOP": "Colle une équipe au format texte de Pokémon Showdown, ou copie la tienne d’ici. Les EV sont lus comme points de stats (au-delà de 32, divisés par 8).",
 "chImport": "Importer", "chCopy": "Copier", "chClear": "Vider l’équipe", "chSure": "Touche encore pour vider", "chCopied": "Copié.",
 "chImported": "{0} Pokémon importés.", "chNotFound": "Absents de Champions : {0}.", "chPasteBad": "Aucun Pokémon trouvé dans ce texte.",
 "chDexT": "Pokédex", "chDexP": "{0} Pokémon utilisables dans Champions en ce moment, dont {1} Méga-Évolutions.", "chAll": "Tous", "chCount": "{0} affichés",
 "chBst": "Total des stats de base {0}", "chAbilities": "Talents", "chSetsD": "Sets recommandés · double", "chSetsS": "Sets recommandés · simple",
 "chNoSet": "Pas encore de set recommandé.", "chAddSet": "Ajouter à l’équipe", "chMovesL": "Capacités apprises ({0})",
 "chFmtD": "Double (6 amenés, 4 choisis)", "chFmtS": "Simple (6 amenés, 3 choisis)",
 "chOpp": "Équipe adverse", "chOwnT": "Une équipe que tu as collée.", "chFoeBring": "Les Pokémon pâles restent au repos : l’adversaire amène les {0} qui s’en sortent le mieux contre tes six.",
 "chPaste": "Affronter une équipe collée", "chPasteP": "Colle une équipe au format texte Showdown (par exemple une croisée en classé) pour t’entraîner contre elle.", "chPasteN": "Nom (facultatif)",
 "chPasteAdd": "Ajouter l’adversaire", "chPasteDel": "Retirer cet adversaire", "chPasteDef": "Mon adversaire {0}",
 "chNoTeam": "Crée d’abord une équipe : ajoute jusqu’à six Pokémon dans l’onglet Équipe.", "chGoTeam": "Aller à l’équipe",
 "chBring": "Amène {0} de tes {1}", "chBest": "Meilleurs choix contre cette équipe : {0}.", "chUseBest": "Prendre les choix ⭐",
 "chCalcT": "Calculateur de dégâts", "chCalcP": "Ton Pokémon contre n’importe quel Pokémon avec son set recommandé, niveau 50, sans effet de terrain.",
 "chCalcVs": "Contre", "chCalcSet": "{0} : set {1} avec {2}.", "chCalcYou": "{0} → {1}", "chCalcThem": "{0} → {1}",
 "chKO": "met K.O.", "chKOc": "peut mettre K.O.", "chSpeed": "Vitesse : {0} {1} · {2} {3}",
 "chNewsT": "Nouveautés", "chSrc": "Données : les fichiers Champions de Pokémon Showdown ({0}). Images : Pokémon Champions, Showdown (github.com/smogon/sprites), PokéAPI. Projet de fan, sans lien avec The Pokémon Company.",
 "chNw1T": "Guide Pokémon Champions",
 "chNw1P": "Un nouveau guide pour Pokémon Champions, construit sur le même moteur de combat que le guide Boundless Black 2. Crée une équipe avec des sets recommandés en simple et en double, consulte chaque Pokémon et chaque Méga, vérifie les dégâts et entraîne-toi contre des styles d’équipe courants ou toute équipe que tu colles. Les combats suivent les règles de Champions : niveau 50, points de stats, 6 amenés et 3 ou 4 choisis, une Méga par combat, sommeil et gel plus courts, paralysie totale plus rare, neige et champs.",
 "chA_sun": "Soleil", "chA_rain": "Pluie", "chA_tr": "Distorsion", "chA_tailwind": "Vent Arrière", "chA_psy": "Champ Psychique", "chA_sand": "Sable", "chA_snow": "Neige", "chA_intim": "Équilibre Intimidation",
 "chA_bal": "Équilibre", "chA_off": "Offensive", "chA_stall": "Défensive", "chA_hyper": "Hyper offensive",
 "chAD_sun": "Le soleil de Méga-Dracaufeu Y renforce les capacités Feu et Chlorophylle.", "chAD_rain": "La pluie de Bekipan double la vitesse de Glissade et renforce les capacités Eau.",
 "chAD_tr": "Distorsion fait agir en premier les Pokémon lents et puissants.", "chAD_tailwind": "Vent Arrière double la vitesse d’attaquants rapides et puissants.",
 "chAD_psy": "Le Champ Psychique bloque la priorité et renforce les capacités Psy.", "chAD_sand": "Sable Volant avec Baigne Sable et des Pokémon Acier robustes.",
 "chAD_snow": "La neige renforce la Défense des types Glace et Chasse-Neige.", "chAD_intim": "Intimidation, Bluff et pivots robustes t’usent.",
 "chAD_bal": "Noyau robuste avec pièges et une Méga pour percer.", "chAD_off": "Attaquants rapides et Pokémon qui se boostent.",
 "chAD_stall": "Murs, pièges et soin : gagne à l’usure.", "chAD_hyper": "Attaque totale dès le premier tour.",
 "chR_avpivot": "Pivot Veste de Combat", "chR_bulkyattacker": "Attaquant robuste", "chR_bulkysetup": "Boost robuste", "chR_bulkysupport": "Soutien robuste",
 "chR_choiceitemuser": "Objet Choix", "chR_doublesbulkyattacker": "Attaquant robuste", "chR_doublesbulkysetup": "Boost robuste", "chR_doublesfastattacker": "Attaquant rapide",
 "chR_doublessetupsweeper": "Sweeper boosté", "chR_doublessupport": "Soutien", "chR_doubleswallbreaker": "Brise-mur", "chR_fastattacker": "Attaquant rapide",
 "chR_fastsupport": "Soutien rapide", "chR_offensiveprotect": "Attaquant avec Abri", "chR_setupsweeper": "Sweeper boosté", "chR_wallbreaker": "Brise-mur"},
'es': {
 "chTitle": "Pokémon Champions · Guía de equipo y combate",
 "chSub": "Creador de equipos, sets recomendados, calculadora de daño y combates de práctica para {0}. Nivel 50, puntos de estadística, una Megaevolución por combate.",
 "chTabTeam": "Equipo", "chTabDex": "Pokédex", "chTabBattle": "Combate", "chTabCalc": "Calc", "chTabNews": "Novedades",
 "chTeamT": "Tu equipo", "chTeamP": "Hasta seis Pokémon a nivel {0}. Cada uno tiene {1} puntos de estadística (como mucho {2} en una). Ningún objeto repetido en el equipo.",
 "chMegaOne": "Solo un Pokémon puede megaevolucionar por combate. Puedes llevar más Megapiedras; tú eliges cuál evoluciona.",
 "chAdd": "Añadir Pokémon {0}", "chSearch": "Buscar un Pokémon…", "chNone": "No se encontró nada.",
 "chSetN": "Set {0}", "chRole": "Rol: {0}", "chEdit": "Editar", "chRemove": "Quitar", "chDone": "Listo",
 "chAbility": "Habilidad", "chItem": "Objeto", "chNature": "Naturaleza", "chMoves": "Movimientos", "chSP": "Puntos de estadística: {0} de {1}",
 "chDupIt": "ya lo lleva otro Pokémon", "chSpOver": "{0} de {1} puntos de estadística",
 "chIO": "Importar / exportar (texto de Showdown)", "chIOP": "Pega un equipo en el formato de texto de Pokémon Showdown o copia el tuyo desde aquí. Los EV se leen como puntos de estadística (los valores por encima de 32 se dividen entre 8).",
 "chImport": "Importar", "chCopy": "Copiar", "chClear": "Vaciar equipo", "chSure": "Toca otra vez para vaciar", "chCopied": "Copiado.",
 "chImported": "{0} Pokémon importados.", "chNotFound": "No están en Champions: {0}.", "chPasteBad": "No se encontró ningún Pokémon en ese texto.",
 "chDexT": "Pokédex", "chDexP": "{0} Pokémon que puedes usar ahora en Champions, {1} de ellos Megaevoluciones.", "chAll": "Todos", "chCount": "{0} mostrados",
 "chBst": "Total de estadísticas base {0}", "chAbilities": "Habilidades", "chSetsD": "Sets recomendados · dobles", "chSetsS": "Sets recomendados · individuales",
 "chNoSet": "Aún no hay set recomendado.", "chAddSet": "Añadir al equipo", "chMovesL": "Movimientos que aprende ({0})",
 "chFmtD": "Dobles (llevas 6, eliges 4)", "chFmtS": "Individual (llevas 6, eliges 3)",
 "chOpp": "Equipo rival", "chOwnT": "Un equipo que pegaste.", "chFoeBring": "Los Pokémon atenuados se quedan fuera: el rival lleva los {0} que mejor rinden contra tus seis.",
 "chPaste": "Combatir contra un equipo pegado", "chPasteP": "Pega un equipo en el formato de texto de Showdown (por ejemplo uno que viste en combates clasificatorios) para practicar contra él.", "chPasteN": "Nombre (opcional)",
 "chPasteAdd": "Añadir rival", "chPasteDel": "Quitar este rival", "chPasteDef": "Mi rival {0}",
 "chNoTeam": "Primero crea un equipo: añade hasta seis Pokémon en la pestaña Equipo.", "chGoTeam": "Ir a Equipo",
 "chBring": "Lleva {0} de tus {1}", "chBest": "Mejores opciones contra este equipo: {0}.", "chUseBest": "Usar la selección ⭐",
 "chCalcT": "Calculadora de daño", "chCalcP": "Tu Pokémon contra cualquier Pokémon con su set recomendado, a nivel 50, sin efectos de campo.",
 "chCalcVs": "Contra", "chCalcSet": "{0}: set {1} con {2}.", "chCalcYou": "{0} → {1}", "chCalcThem": "{0} → {1}",
 "chKO": "lo debilita", "chKOc": "puede debilitarlo", "chSpeed": "Velocidad: {0} {1} · {2} {3}",
 "chNewsT": "Novedades", "chSrc": "Datos: los archivos de Champions de Pokémon Showdown ({0}). Imágenes: Pokémon Champions, Showdown (github.com/smogon/sprites), PokéAPI. Proyecto de fans, sin relación con The Pokémon Company.",
 "chNw1T": "Guía de Pokémon Champions",
 "chNw1P": "Una nueva guía para Pokémon Champions, creada con el mismo motor de combate que la guía de Boundless Black 2. Crea un equipo con sets recomendados para individuales y dobles, consulta cada Pokémon y cada Megaevolución, comprueba el daño y practica contra estilos de equipo comunes o cualquier equipo que pegues. Los combates siguen las reglas de Champions: nivel 50, puntos de estadística, llevar 6 y elegir 3 o 4, una Megaevolución por combate, sueño y congelación más cortos, parálisis total menos frecuente, nieve y campos.",
 "chA_sun": "Sol", "chA_rain": "Lluvia", "chA_tr": "Espacio Raro", "chA_tailwind": "Viento Afín", "chA_psy": "Campo Psíquico", "chA_sand": "Arena", "chA_snow": "Nieve", "chA_intim": "Equilibrio con Intimidación",
 "chA_bal": "Equilibrio", "chA_off": "Ofensivo", "chA_stall": "Defensivo", "chA_hyper": "Hiperofensivo",
 "chAD_sun": "El sol de Mega-Charizard Y potencia los movimientos de Fuego y Clorofila.", "chAD_rain": "La lluvia de Pelipper duplica la velocidad de Nado Rápido y potencia los movimientos de Agua.",
 "chAD_tr": "Espacio Raro deja que los Pokémon lentos y fuertes ataquen primero.", "chAD_tailwind": "Viento Afín duplica la velocidad de atacantes rápidos y fuertes.",
 "chAD_psy": "El Campo Psíquico bloquea la prioridad y potencia los movimientos Psíquicos.", "chAD_sand": "Chorro Arena con Ímpetu Arena y Pokémon de tipo Acero resistentes.",
 "chAD_snow": "La nieve sube la Defensa de los tipo Hielo y activa Quitanieves.", "chAD_intim": "Intimidación, Sorpresa y pivotes resistentes te desgastan.",
 "chAD_bal": "Núcleo resistente con trampas y una Mega para romper defensas.", "chAD_off": "Atacantes rápidos y Pokémon que se potencian.",
 "chAD_stall": "Muros, trampas y curación: gana por desgaste.", "chAD_hyper": "Ataque total desde el primer turno.",
 "chR_avpivot": "Pivote con Chaleco Asalto", "chR_bulkyattacker": "Atacante resistente", "chR_bulkysetup": "Potenciador resistente", "chR_bulkysupport": "Apoyo resistente",
 "chR_choiceitemuser": "Objeto Elección", "chR_doublesbulkyattacker": "Atacante resistente", "chR_doublesbulkysetup": "Potenciador resistente", "chR_doublesfastattacker": "Atacante rápido",
 "chR_doublessetupsweeper": "Barredor potenciado", "chR_doublessupport": "Apoyo", "chR_doubleswallbreaker": "Rompemuros", "chR_fastattacker": "Atacante rápido",
 "chR_fastsupport": "Apoyo rápido", "chR_offensiveprotect": "Atacante con Protección", "chR_setupsweeper": "Barredor potenciado", "chR_wallbreaker": "Rompemuros"},
'it': {
 "chTitle": "Pokémon Champions · Guida a squadra e lotta",
 "chSub": "Crea squadra, set consigliati, calcolo danni e lotte di prova per {0}. Livello 50, punti statistica, una Megaevoluzione per lotta.",
 "chTabTeam": "Squadra", "chTabDex": "Pokédex", "chTabBattle": "Lotta", "chTabCalc": "Calcolo", "chTabNews": "Novità",
 "chTeamT": "La tua squadra", "chTeamP": "Fino a sei Pokémon al livello {0}. Ognuno ha {1} punti statistica (al massimo {2} in una). Nessuno strumento ripetuto in squadra.",
 "chMegaOne": "Solo un Pokémon può megaevolversi per lotta. Puoi avere più Megapietre in squadra; scegli tu quale si evolve.",
 "chAdd": "Aggiungi Pokémon {0}", "chSearch": "Cerca un Pokémon…", "chNone": "Nessun risultato.",
 "chSetN": "Set {0}", "chRole": "Ruolo: {0}", "chEdit": "Modifica", "chRemove": "Rimuovi", "chDone": "Fatto",
 "chAbility": "Abilità", "chItem": "Strumento", "chNature": "Natura", "chMoves": "Mosse", "chSP": "Punti statistica: {0} su {1}",
 "chDupIt": "già su un altro Pokémon", "chSpOver": "{0} su {1} punti statistica",
 "chIO": "Importa / esporta (testo Showdown)", "chIOP": "Incolla una squadra nel formato di testo di Pokémon Showdown o copia la tua da qui. Gli EV vengono letti come punti statistica (i valori oltre 32 vengono divisi per 8).",
 "chImport": "Importa", "chCopy": "Copia", "chClear": "Svuota squadra", "chSure": "Tocca di nuovo per svuotare", "chCopied": "Copiato.",
 "chImported": "{0} Pokémon importati.", "chNotFound": "Non presenti in Champions: {0}.", "chPasteBad": "Nessun Pokémon trovato nel testo.",
 "chDexT": "Pokédex", "chDexP": "{0} Pokémon utilizzabili ora in Champions, di cui {1} Megaevoluzioni.", "chAll": "Tutti", "chCount": "{0} mostrati",
 "chBst": "Totale statistiche base {0}", "chAbilities": "Abilità", "chSetsD": "Set consigliati · doppie", "chSetsS": "Set consigliati · singole",
 "chNoSet": "Ancora nessun set consigliato.", "chAddSet": "Aggiungi alla squadra", "chMovesL": "Mosse che impara ({0})",
 "chFmtD": "Doppie (porti 6, ne scegli 4)", "chFmtS": "Singole (porti 6, ne scegli 3)",
 "chOpp": "Squadra avversaria", "chOwnT": "Una squadra che hai incollato.", "chFoeBring": "I Pokémon sbiaditi restano a casa: l’avversario porta i {0} che rendono meglio contro i tuoi sei.",
 "chPaste": "Lotta contro una squadra incollata", "chPasteP": "Incolla una squadra nel formato di testo di Showdown (ad esempio una incontrata nelle lotte classificate) per allenarti contro di essa.", "chPasteN": "Nome (facoltativo)",
 "chPasteAdd": "Aggiungi avversario", "chPasteDel": "Rimuovi questo avversario", "chPasteDef": "Il mio avversario {0}",
 "chNoTeam": "Prima crea una squadra: aggiungi fino a sei Pokémon nella scheda Squadra.", "chGoTeam": "Vai a Squadra",
 "chBring": "Porta {0} dei tuoi {1}", "chBest": "Scelte migliori contro questa squadra: {0}.", "chUseBest": "Usa le scelte ⭐",
 "chCalcT": "Calcolo danni", "chCalcP": "Il tuo Pokémon contro qualsiasi Pokémon con il suo set consigliato, al livello 50, senza effetti del campo.",
 "chCalcVs": "Contro", "chCalcSet": "{0}: set {1} con {2}.", "chCalcYou": "{0} → {1}", "chCalcThem": "{0} → {1}",
 "chKO": "manda KO", "chKOc": "può mandare KO", "chSpeed": "Velocità: {0} {1} · {2} {3}",
 "chNewsT": "Novità", "chSrc": "Dati: i file di Champions di Pokémon Showdown ({0}). Immagini: Pokémon Champions, Showdown (github.com/smogon/sprites), PokéAPI. Progetto di fan, non affiliato a The Pokémon Company.",
 "chNw1T": "Guida a Pokémon Champions",
 "chNw1P": "Una nuova guida per Pokémon Champions, costruita sullo stesso motore di lotta della guida di Boundless Black 2. Crea una squadra con set consigliati per singole e doppie, consulta ogni Pokémon e ogni Megaevoluzione, controlla i danni e allenati contro stili di squadra comuni o qualsiasi squadra incolli. Le lotte seguono le regole di Champions: livello 50, punti statistica, porti 6 e ne scegli 3 o 4, una Megaevoluzione per lotta, sonno e congelamento più brevi, paralisi totale più rara, neve e campi.",
 "chA_sun": "Sole", "chA_rain": "Pioggia", "chA_tr": "Distortozona", "chA_tailwind": "Ventoincoda", "chA_psy": "Campo Psichico", "chA_sand": "Sabbia", "chA_snow": "Neve", "chA_intim": "Equilibrio con Prepotenza",
 "chA_bal": "Equilibrio", "chA_off": "Offensiva", "chA_stall": "Difensiva", "chA_hyper": "Iperoffensiva",
 "chAD_sun": "Il sole di Mega Charizard Y potenzia le mosse Fuoco e Clorofilla.", "chAD_rain": "La pioggia di Pelipper raddoppia la velocità di Nuotovelox e potenzia le mosse Acqua.",
 "chAD_tr": "Distortozona fa agire per primi i Pokémon lenti e potenti.", "chAD_tailwind": "Ventoincoda raddoppia la velocità di attaccanti veloci e potenti.",
 "chAD_psy": "Il Campo Psichico blocca la priorità e potenzia le mosse Psico.", "chAD_sand": "Sabbiafiume con Remasabbia e robusti Pokémon Acciaio.",
 "chAD_snow": "La neve aumenta la Difesa dei tipi Ghiaccio e attiva Spalaneve.", "chAD_intim": "Prepotenza, Bruciapelo e pivot robusti ti logorano.",
 "chAD_bal": "Nucleo robusto con trappole e una Mega per sfondare.", "chAD_off": "Attaccanti veloci e Pokémon che si potenziano.",
 "chAD_stall": "Muri, trappole e cure: vince per logoramento.", "chAD_hyper": "Attacco totale dal primo turno.",
 "chR_avpivot": "Pivot con Corpetto assalto", "chR_bulkyattacker": "Attaccante robusto", "chR_bulkysetup": "Potenziamento robusto", "chR_bulkysupport": "Supporto robusto",
 "chR_choiceitemuser": "Strumento Scelta", "chR_doublesbulkyattacker": "Attaccante robusto", "chR_doublesbulkysetup": "Potenziamento robusto", "chR_doublesfastattacker": "Attaccante veloce",
 "chR_doublessetupsweeper": "Sweeper potenziato", "chR_doublessupport": "Supporto", "chR_doubleswallbreaker": "Sfondamuri", "chR_fastattacker": "Attaccante veloce",
 "chR_fastsupport": "Supporto veloce", "chR_offensiveprotect": "Attaccante con Protezione", "chR_setupsweeper": "Sweeper potenziato", "chR_wallbreaker": "Sfondamuri"},
'pt': {
 "chTitle": "Pokémon Champions · Guia de equipe e batalha",
 "chSub": "Montador de equipe, sets recomendados, calculadora de dano e batalhas de treino para {0}. Nível 50, pontos de atributo, uma Mega por batalha.",
 "chTabTeam": "Equipe", "chTabDex": "Pokédex", "chTabBattle": "Batalha", "chTabCalc": "Cálculo", "chTabNews": "Novidades",
 "chTeamT": "Sua equipe", "chTeamP": "Até seis Pokémon no nível {0}. Cada um tem {1} pontos de atributo (no máximo {2} em um). Nenhum item repetido na equipe.",
 "chMegaOne": "Só um Pokémon pode Megaevoluir por batalha. Pode levar mais Megapedras; você escolhe qual evolui.",
 "chAdd": "Adicionar Pokémon {0}", "chSearch": "Procurar um Pokémon…", "chNone": "Nada encontrado.",
 "chSetN": "Set {0}", "chRole": "Função: {0}", "chEdit": "Editar", "chRemove": "Remover", "chDone": "Pronto",
 "chAbility": "Habilidade", "chItem": "Item", "chNature": "Natureza", "chMoves": "Golpes", "chSP": "Pontos de atributo: {0} de {1}",
 "chDupIt": "já está em outro Pokémon", "chSpOver": "{0} de {1} pontos de atributo",
 "chIO": "Importar / exportar (texto do Showdown)", "chIOP": "Cole uma equipe no formato de texto do Pokémon Showdown ou copie a sua daqui. Os EVs são lidos como pontos de atributo (valores acima de 32 são divididos por 8).",
 "chImport": "Importar", "chCopy": "Copiar", "chClear": "Limpar equipe", "chSure": "Toque de novo para limpar", "chCopied": "Copiado.",
 "chImported": "{0} Pokémon importados.", "chNotFound": "Fora do Champions: {0}.", "chPasteBad": "Nenhum Pokémon encontrado nesse texto.",
 "chDexT": "Pokédex", "chDexP": "{0} Pokémon que você pode usar no Champions agora, {1} deles Megaevoluções.", "chAll": "Todos", "chCount": "{0} mostrados",
 "chBst": "Total de atributos base {0}", "chAbilities": "Habilidades", "chSetsD": "Sets recomendados · duplas", "chSetsS": "Sets recomendados · individuais",
 "chNoSet": "Ainda não há set recomendado.", "chAddSet": "Adicionar à equipe", "chMovesL": "Golpes que aprende ({0})",
 "chFmtD": "Duplas (leva 6, escolhe 4)", "chFmtS": "Individual (leva 6, escolhe 3)",
 "chOpp": "Equipe adversária", "chOwnT": "Uma equipe que você colou.", "chFoeBring": "Pokémon apagados ficam de fora: o adversário leva os {0} que se saem melhor contra os seus seis.",
 "chPaste": "Batalhar contra uma equipe colada", "chPasteP": "Cole uma equipe no formato de texto do Showdown (por exemplo uma que você enfrentou no ranqueado) para treinar contra ela.", "chPasteN": "Nome (opcional)",
 "chPasteAdd": "Adicionar adversário", "chPasteDel": "Remover este adversário", "chPasteDef": "Meu adversário {0}",
 "chNoTeam": "Monte uma equipe primeiro: adicione até seis Pokémon na aba Equipe.", "chGoTeam": "Ir para Equipe",
 "chBring": "Leve {0} dos seus {1}", "chBest": "Melhores escolhas contra esta equipe: {0}.", "chUseBest": "Usar escolhas ⭐",
 "chCalcT": "Calculadora de dano", "chCalcP": "Seu Pokémon contra qualquer Pokémon com o set recomendado, no nível 50, sem efeitos de campo.",
 "chCalcVs": "Contra", "chCalcSet": "{0}: set {1} com {2}.", "chCalcYou": "{0} → {1}", "chCalcThem": "{0} → {1}",
 "chKO": "nocauteia", "chKOc": "pode nocautear", "chSpeed": "Velocidade: {0} {1} · {2} {3}",
 "chNewsT": "Novidades", "chSrc": "Dados: os arquivos do Champions do Pokémon Showdown ({0}). Imagens: Pokémon Champions, Showdown (github.com/smogon/sprites), PokéAPI. Projeto de fã, sem ligação com The Pokémon Company.",
 "chNw1T": "Guia de Pokémon Champions",
 "chNw1P": "Um novo guia para Pokémon Champions, feito com o mesmo motor de batalha do guia de Boundless Black 2. Monte uma equipe com sets recomendados para individuais e duplas, consulte cada Pokémon e cada Mega, confira o dano e treine contra estilos de equipe comuns ou qualquer equipe que você colar. As batalhas seguem as regras do Champions: nível 50, pontos de atributo, leva 6 e escolhe 3 ou 4, uma Mega por batalha, sono e congelamento mais curtos, paralisia total mais rara, neve e campos.",
 "chA_sun": "Sol", "chA_rain": "Chuva", "chA_tr": "Trick Room", "chA_tailwind": "Tailwind", "chA_psy": "Campo Psíquico", "chA_sand": "Areia", "chA_snow": "Neve", "chA_intim": "Equilíbrio com Intimidação",
 "chA_bal": "Equilíbrio", "chA_off": "Ofensivo", "chA_stall": "Defensivo", "chA_hyper": "Hiperofensivo",
 "chAD_sun": "O sol do Mega Charizard Y fortalece golpes de Fogo e Clorofila.", "chAD_rain": "A chuva do Pelipper dobra a velocidade de Nado Rápido e fortalece golpes de Água.",
 "chAD_tr": "Trick Room faz Pokémon lentos e fortes agirem primeiro.", "chAD_tailwind": "Tailwind dobra a velocidade de atacantes rápidos e fortes.",
 "chAD_psy": "O Campo Psíquico bloqueia prioridade e fortalece golpes Psíquicos.", "chAD_sand": "Fluxo de Areia com Ímpeto de Areia e Pokémon de Aço resistentes.",
 "chAD_snow": "A neve aumenta a Defesa dos tipos Gelo e ativa Desliza Neve.", "chAD_intim": "Intimidação, Fake Out e pivôs resistentes desgastam você.",
 "chAD_bal": "Núcleo resistente com armadilhas e uma Mega para romper defesas.", "chAD_off": "Atacantes rápidos e Pokémon que se fortalecem.",
 "chAD_stall": "Muros, armadilhas e cura: vence pelo desgaste.", "chAD_hyper": "Ataque total desde o primeiro turno.",
 "chR_avpivot": "Pivô com Colete de Assalto", "chR_bulkyattacker": "Atacante resistente", "chR_bulkysetup": "Fortalecimento resistente", "chR_bulkysupport": "Suporte resistente",
 "chR_choiceitemuser": "Item Escolha", "chR_doublesbulkyattacker": "Atacante resistente", "chR_doublesbulkysetup": "Fortalecimento resistente", "chR_doublesfastattacker": "Atacante rápido",
 "chR_doublessetupsweeper": "Sweeper fortalecido", "chR_doublessupport": "Suporte", "chR_doubleswallbreaker": "Quebra-muros", "chR_fastattacker": "Atacante rápido",
 "chR_fastsupport": "Suporte rápido", "chR_offensiveprotect": "Atacante com Proteção", "chR_setupsweeper": "Sweeper fortalecido", "chR_wallbreaker": "Quebra-muros"},
'fil': {
 "chTitle": "Pokémon Champions · Gabay sa Team at Laban",
 "chSub": "Team builder, mga inirerekomendang set, damage calc at mga practice battle para sa {0}. Level 50, stat points, isang Mega bawat laban.",
 "chTabTeam": "Team", "chTabDex": "Pokédex", "chTabBattle": "Laban", "chTabCalc": "Calc", "chTabNews": "Balita",
 "chTeamT": "Ang team mo", "chTeamP": "Hanggang anim na Pokémon sa level {0}. May {1} stat points ang bawat isa (hanggang {2} sa isang stat). Walang item na dalawang beses sa team.",
 "chMegaOne": "Isang Pokémon lang ang puwedeng mag-Mega Evolve bawat laban. Puwede ang higit pang Mega Stone sa team; ikaw ang pipili kung alin.",
 "chAdd": "Magdagdag ng Pokémon {0}", "chSearch": "Maghanap ng Pokémon…", "chNone": "Walang nahanap.",
 "chSetN": "Set {0}", "chRole": "Role: {0}", "chEdit": "I-edit", "chRemove": "Alisin", "chDone": "Tapos",
 "chAbility": "Ability", "chItem": "Item", "chNature": "Nature", "chMoves": "Mga move", "chSP": "Stat points: {0} sa {1}",
 "chDupIt": "nasa ibang Pokémon na", "chSpOver": "{0} sa {1} stat points",
 "chIO": "Import / export (Showdown text)", "chIOP": "Mag-paste ng team sa text format ng Pokémon Showdown, o kopyahin ang sa iyo mula rito. Binabasa ang EVs bilang stat points (hinahati sa 8 ang lampas sa 32).",
 "chImport": "I-import", "chCopy": "Kopyahin", "chClear": "Burahin ang team", "chSure": "I-tap ulit para burahin", "chCopied": "Nakopya.",
 "chImported": "Na-import ang {0} Pokémon.", "chNotFound": "Wala sa Champions: {0}.", "chPasteBad": "Walang nahanap na Pokémon sa text.",
 "chDexT": "Pokédex", "chDexP": "{0} Pokémon na magagamit mo ngayon sa Champions, {1} dito ay Mega Evolution.", "chAll": "Lahat", "chCount": "{0} ang ipinapakita",
 "chBst": "Kabuuang base stats {0}", "chAbilities": "Mga ability", "chSetsD": "Inirerekomendang set · doubles", "chSetsS": "Inirerekomendang set · singles",
 "chNoSet": "Wala pang inirerekomendang set.", "chAddSet": "Idagdag sa team", "chMovesL": "Mga move na natututunan ({0})",
 "chFmtD": "Doubles (dalhin ang 6, pumili ng 4)", "chFmtS": "Singles (dalhin ang 6, pumili ng 3)",
 "chOpp": "Team ng kalaban", "chOwnT": "Team na ikaw ang nag-paste.", "chFoeBring": "Naiiwan ang mga malabong Pokémon: dadalhin ng kalaban ang {0} na pinakamahusay laban sa anim mo.",
 "chPaste": "Labanan ang team na ipe-paste mo", "chPasteP": "Mag-paste ng team sa text format ng Showdown (halimbawa, nakalaban mo sa ranked) para magsanay laban dito.", "chPasteN": "Pangalan (opsyonal)",
 "chPasteAdd": "Idagdag ang kalaban", "chPasteDel": "Alisin ang kalabang ito", "chPasteDef": "Kalaban ko {0}",
 "chNoTeam": "Gumawa muna ng team: magdagdag ng hanggang anim na Pokémon sa tab na Team.", "chGoTeam": "Pumunta sa Team",
 "chBring": "Dalhin ang {0} sa {1} mo", "chBest": "Pinakamahusay na pili laban sa team na ito: {0}.", "chUseBest": "Gamitin ang ⭐ pili",
 "chCalcT": "Damage calc", "chCalcP": "Ang Pokémon mo laban sa kahit anong Pokémon na may inirerekomendang set nito, level 50, walang field effect.",
 "chCalcVs": "Laban sa", "chCalcSet": "{0}: {1} set na may {2}.", "chCalcYou": "{0} → {1}", "chCalcThem": "{0} → {1}",
 "chKO": "napapa-faint", "chKOc": "puwedeng mapa-faint", "chSpeed": "Speed: {0} {1} · {2} {3}",
 "chNewsT": "Balita", "chSrc": "Data: mga Champions file ng Pokémon Showdown ({0}). Mga larawan: Pokémon Champions, Showdown (github.com/smogon/sprites), PokéAPI. Fan-made, hindi kaugnay ng The Pokémon Company.",
 "chNw1T": "Gabay sa Pokémon Champions",
 "chNw1P": "Bagong gabay para sa Pokémon Champions, gawa sa parehong battle engine ng gabay sa Boundless Black 2. Bumuo ng team na may mga inirerekomendang set para sa singles at doubles, tingnan ang bawat Pokémon at Mega, i-check ang damage, at magsanay laban sa karaniwang istilo ng team o kahit anong team na ipe-paste mo. Sumusunod ang mga laban sa rules ng Champions: level 50, stat points, magdala ng 6 at pumili ng 3 o 4, isang Mega bawat laban, mas maikling sleep at freeze, mas bihirang full paralysis, Snow at mga terrain.",
 "chA_sun": "Sun", "chA_rain": "Rain", "chA_tr": "Trick Room", "chA_tailwind": "Tailwind", "chA_psy": "Psychic Terrain", "chA_sand": "Sand", "chA_snow": "Snow", "chA_intim": "Intimidate balance",
 "chA_bal": "Balance", "chA_off": "Offense", "chA_stall": "Stall", "chA_hyper": "Hyper offense",
 "chAD_sun": "Pinalalakas ng araw mula sa Mega Charizard Y ang mga Fire move at Chlorophyll.", "chAD_rain": "Dinodoble ng ulan ni Pelipper ang bilis ng Swift Swim at pinalalakas ang mga Water move.",
 "chAD_tr": "Pinauuna ng Trick Room ang mabagal at malakas na Pokémon.", "chAD_tailwind": "Dinodoble ng Tailwind ang bilis ng mabibilis at malalakas na attacker.",
 "chAD_psy": "Hinaharangan ng Psychic Terrain ang priority at pinalalakas ang mga Psychic move.", "chAD_sand": "Sand Stream kasama ang Sand Rush at matitibay na Steel type.",
 "chAD_snow": "Pinalalakas ng Snow ang Defense ng mga Ice type at ang Slush Rush.", "chAD_intim": "Pinapagod ka ng Intimidate, Fake Out at matitibay na pivot.",
 "chAD_bal": "Matibay na core na may hazards at isang Mega para makalusot.", "chAD_off": "Mabibilis na attacker at mga Pokémon na nagse-setup.",
 "chAD_stall": "Walls, hazards at recovery: nananalo sa pagtagal.", "chAD_hyper": "Todo-atake mula sa unang turn.",
 "chR_avpivot": "Assault Vest pivot", "chR_bulkyattacker": "Matibay na attacker", "chR_bulkysetup": "Matibay na setup", "chR_bulkysupport": "Matibay na support",
 "chR_choiceitemuser": "Choice item", "chR_doublesbulkyattacker": "Matibay na attacker", "chR_doublesbulkysetup": "Matibay na setup", "chR_doublesfastattacker": "Mabilis na attacker",
 "chR_doublessetupsweeper": "Setup sweeper", "chR_doublessupport": "Support", "chR_doubleswallbreaker": "Wallbreaker", "chR_fastattacker": "Mabilis na attacker",
 "chR_fastsupport": "Mabilis na support", "chR_offensiveprotect": "Attacker na may Protect", "chR_setupsweeper": "Setup sweeper", "chR_wallbreaker": "Wallbreaker"},
'ja': {
 "chTitle": "ポケモンチャンピオンズ・チーム＆バトルガイド",
 "chSub": "{0}のチームビルダー、おすすめ型、ダメージ計算、練習バトル。レベル50、能力ポイント、メガシンカは1試合1回。",
 "chTabTeam": "チーム", "chTabDex": "図鑑", "chTabBattle": "バトル", "chTabCalc": "計算", "chTabNews": "お知らせ",
 "chTeamT": "あなたのチーム", "chTeamP": "レベル{0}のポケモンを最大6匹。それぞれ能力ポイントは{1}（1つの能力に最大{2}）。同じ道具は1つまで。",
 "chMegaOne": "メガシンカできるのは1試合に1匹だけです。メガストーンを複数持たせるのはOK。どれをメガシンカさせるか選べます。",
 "chAdd": "{0}匹目のポケモンを追加", "chSearch": "ポケモンを検索…", "chNone": "見つかりません。",
 "chSetN": "型{0}", "chRole": "役割：{0}", "chEdit": "編集", "chRemove": "外す", "chDone": "完了",
 "chAbility": "特性", "chItem": "道具", "chNature": "性格", "chMoves": "技", "chSP": "能力ポイント：{0}／{1}",
 "chDupIt": "ほかのポケモンが持っています", "chSpOver": "能力ポイント {0}／{1}",
 "chIO": "インポート／エクスポート（Showdown形式）", "chIOP": "ポケモンショーダウンのテキスト形式でチームを貼り付けるか、ここから自分のチームをコピーできます。努力値は能力ポイントとして読み込みます（32を超える値は8で割ります）。",
 "chImport": "インポート", "chCopy": "コピー", "chClear": "チームを空にする", "chSure": "もう一度タップで空に", "chCopied": "コピーしました。",
 "chImported": "{0}匹をインポートしました。", "chNotFound": "チャンピオンズにいません：{0}。", "chPasteBad": "テキストにポケモンが見つかりません。",
 "chDexT": "図鑑", "chDexP": "いまチャンピオンズで使えるポケモン{0}匹（うちメガシンカ{1}）。", "chAll": "すべて", "chCount": "{0}件",
 "chBst": "種族値合計 {0}", "chAbilities": "特性", "chSetsD": "おすすめ型・ダブル", "chSetsS": "おすすめ型・シングル",
 "chNoSet": "おすすめ型はまだありません。", "chAddSet": "チームに追加", "chMovesL": "覚える技（{0}）",
 "chFmtD": "ダブル（6匹から4匹）", "chFmtS": "シングル（6匹から3匹）",
 "chOpp": "相手のチーム", "chOwnT": "あなたが貼り付けたチーム。", "chFoeBring": "薄いポケモンはお留守番：相手はあなたの6匹に最も強い{0}匹を選びます。",
 "chPaste": "貼り付けたチームと戦う", "chPasteP": "Showdown形式のチーム（ランクマッチで当たったチームなど）を貼り付けて、その対策を練習できます。", "chPasteN": "名前（任意）",
 "chPasteAdd": "相手に追加", "chPasteDel": "この相手を削除", "chPasteDef": "相手 {0}",
 "chNoTeam": "まずチームを作りましょう：「チーム」タブでポケモンを最大6匹追加します。", "chGoTeam": "チームへ",
 "chBring": "{1}匹から{0}匹を選ぶ", "chBest": "このチームへのおすすめ選出：{0}。", "chUseBest": "⭐の選出にする",
 "chCalcT": "ダメージ計算", "chCalcP": "あなたのポケモンと、おすすめ型の任意のポケモン（レベル50、場の効果なし）。",
 "chCalcVs": "相手", "chCalcSet": "{0}：{1}の型、持ち物{2}。", "chCalcYou": "{0} → {1}", "chCalcThem": "{0} → {1}",
 "chKO": "倒せる", "chKOc": "倒せることがある", "chSpeed": "すばやさ：{0} {1}・{2} {3}",
 "chNewsT": "お知らせ", "chSrc": "データ：ポケモンショーダウンのチャンピオンズ用ファイル（{0}）。画像：ポケモンチャンピオンズ、ポケモンショーダウン（github.com/smogon/sprites）、PokéAPI。ファンメイドで、株式会社ポケモンとは関係ありません。",
 "chNw1T": "ポケモンチャンピオンズのガイド",
 "chNw1P": "ポケモンチャンピオンズの新しいガイドです。Boundless Black 2のガイドと同じバトルエンジンで作りました。シングルとダブルのおすすめ型でチームを作り、すべてのポケモンとメガシンカを調べ、ダメージを確認し、よくあるチームの型や貼り付けたチームと練習できます。バトルはチャンピオンズのルールどおり：レベル50、能力ポイント、6匹から3匹か4匹を選出、メガシンカは1試合1回、ねむり・こおりは短め、まひで動けない確率は低め、ゆきとフィールドあり。",
 "chA_sun": "晴れ", "chA_rain": "雨", "chA_tr": "トリックルーム", "chA_tailwind": "おいかぜ", "chA_psy": "サイコフィールド", "chA_sand": "砂", "chA_snow": "雪", "chA_intim": "いかくサイクル",
 "chA_bal": "バランス", "chA_off": "攻撃型", "chA_stall": "受けループ", "chA_hyper": "超攻撃型",
 "chAD_sun": "メガリザードンYの日差しでほのお技とようりょくそを強化。", "chAD_rain": "ペリッパーの雨ですいすいの素早さが2倍、みず技も強化。",
 "chAD_tr": "トリックルームで遅くて強いポケモンが先に動く。", "chAD_tailwind": "おいかぜで速くて強いアタッカーの素早さが2倍。",
 "chAD_psy": "サイコフィールドで先制技を防ぎ、エスパー技を強化。", "chAD_sand": "すなおこし＋すなかきと硬いはがねタイプ。",
 "chAD_snow": "雪でこおりタイプの防御とゆきかきを強化。", "chAD_intim": "いかく、ねこだまし、硬いサイクル要員で削る。",
 "chAD_bal": "硬い軸＋設置技＋突破役のメガ。", "chAD_off": "速いアタッカーと積みエース。",
 "chAD_stall": "受け、設置技、回復で耐えきって勝つ。", "chAD_hyper": "1ターン目から全力で攻める。",
 "chR_avpivot": "とつげきチョッキのサイクル要員", "chR_bulkyattacker": "耐久型アタッカー", "chR_bulkysetup": "耐久型の積み", "chR_bulkysupport": "耐久型サポート",
 "chR_choiceitemuser": "こだわりアイテム", "chR_doublesbulkyattacker": "耐久型アタッカー", "chR_doublesbulkysetup": "耐久型の積み", "chR_doublesfastattacker": "高速アタッカー",
 "chR_doublessetupsweeper": "積みエース", "chR_doublessupport": "サポート", "chR_doubleswallbreaker": "崩し役", "chR_fastattacker": "高速アタッカー",
 "chR_fastsupport": "高速サポート", "chR_offensiveprotect": "まもる持ちアタッカー", "chR_setupsweeper": "積みエース", "chR_wallbreaker": "崩し役"},
}
TR['pt-PT'] = dict(TR['pt'])
TR['pt-PT'].update({
 "chTitle": "Pokémon Champions · Guia de equipa e combate",
 "chSub": "Construtor de equipas, sets recomendados, calculadora de dano e combates de treino para {0}. Nível 50, pontos de atributo, uma Mega por combate.",
 "chTabTeam": "Equipa", "chTabBattle": "Combate", "chTeamT": "A tua equipa", "chTeamP": "Até seis Pokémon ao nível {0}. Cada um tem {1} pontos de atributo (no máximo {2} num). Nenhum objeto repetido na equipa.",
 "chMegaOne": "Só um Pokémon pode Megaevoluir por combate. Podes levar mais Megapedras; escolhes qual evolui.",
 "chSearch": "Procurar um Pokémon…", "chItem": "Objeto", "chDupIt": "já está noutro Pokémon",
 "chIOP": "Cola uma equipa no formato de texto do Pokémon Showdown ou copia a tua daqui. Os EV são lidos como pontos de atributo (valores acima de 32 são divididos por 8).",
 "chClear": "Limpar equipa", "chSure": "Toca de novo para limpar", "chDexP": "{0} Pokémon que podes usar agora no Champions, {1} deles Megaevoluções.",
 "chSetsD": "Sets recomendados · pares", "chAddSet": "Adicionar à equipa", "chFmtD": "Pares (levas 6, escolhes 4)", "chFmtS": "Individual (levas 6, escolhes 3)",
 "chOpp": "Equipa adversária", "chOwnT": "Uma equipa que colaste.", "chFoeBring": "Os Pokémon esbatidos ficam de fora: o adversário leva os {0} que se saem melhor contra os teus seis.",
 "chPaste": "Combater uma equipa colada", "chPasteP": "Cola uma equipa no formato de texto do Showdown (por exemplo uma que enfrentaste no competitivo) para treinares contra ela.",
 "chNoTeam": "Primeiro cria uma equipa: adiciona até seis Pokémon no separador Equipa.", "chGoTeam": "Ir para Equipa",
 "chBring": "Leva {0} dos teus {1}", "chBest": "Melhores escolhas contra esta equipa: {0}.",
 "chCalcP": "O teu Pokémon contra qualquer Pokémon com o set recomendado, ao nível 50, sem efeitos de campo.",
 "chKO": "derrota", "chKOc": "pode derrotar",
 "chNw1P": "Um novo guia para Pokémon Champions, feito com o mesmo motor de combate do guia de Boundless Black 2. Cria uma equipa com sets recomendados para individuais e pares, consulta cada Pokémon e cada Mega, verifica o dano e treina contra estilos de equipa comuns ou qualquer equipa que colares. Os combates seguem as regras do Champions: nível 50, pontos de atributo, levar 6 e escolher 3 ou 4, uma Mega por combate, sono e congelamento mais curtos, paralisia total mais rara, neve e campos.",
 "chAD_intim": "Intimidação, Fake Out e pivôs resistentes desgastam-te.",
})
exec(open(__file__.replace('i18n_champ.py','i18n_champ2.py')).read())
EN.update(EN2)
for _l in TR: TR[_l].update(TR2[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ3.py')).read())
EN.update(EN3)
for _l in TR: TR[_l].update(TR3[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ4.py')).read())
EN.update(EN4)
for _l in TR: TR[_l].update(TR4[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ5.py')).read())
EN.update(EN5)
for _l in TR: TR[_l].update(TR5[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ6.py')).read())
EN.update(EN6)
for _l in TR: TR[_l].update(TR6[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ7.py')).read())
EN.update(EN7)
for _l in TR: TR[_l].update(TR7[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ8.py')).read())
EN.update(EN8)
for _l in TR: TR[_l].update(TR8[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ9.py')).read())
EN.update(EN9)
for _l in TR: TR[_l].update(TR9[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ10.py')).read())
EN.update(EN10)
for _l in TR: TR[_l].update(TR10[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ11.py')).read())
EN.update(EN11)
for _l in TR: TR[_l].update(TR11[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ12.py')).read())
EN.update(EN12)
for _l in TR: TR[_l].update(TR12[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ13.py')).read())
EN.update(EN13)
for _l in TR: TR[_l].update(TR13[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ14.py')).read())
EN.update(EN14)
for _l in TR: TR[_l].update(TR14[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ15.py')).read())
EN.update(EN15)
for _l in TR: TR[_l].update(TR15[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ16.py')).read())
EN.update(EN16)
for _l in TR: TR[_l].update(TR16[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ17.py')).read())
EN.update(EN17)
for _l in TR: TR[_l].update(TR17[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ18.py')).read())
EN.update(EN18)
for _l in TR: TR[_l].update(TR18[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ19.py')).read())
EN.update(EN19)
for _l in TR: TR[_l].update(TR19[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ20.py')).read())
EN.update(EN20)
for _l in TR: TR[_l].update(TR20[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ21.py')).read())
EN.update(EN21)
for _l in TR: TR[_l].update(TR21[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ22.py')).read())
EN.update(EN22)
for _l in TR: TR[_l].update(TR22[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ23.py')).read())
EN.update(EN23)
for _l in TR: TR[_l].update(TR23[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ24.py')).read())
EN.update(EN24)
for _l in TR: TR[_l].update(TR24[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ25.py')).read())
EN.update(EN25)
for _l in TR: TR[_l].update(TR25[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ26.py')).read())
EN.update(EN26)
for _l in TR: TR[_l].update(TR26[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ27.py')).read())
EN.update(EN27)
for _l in TR: TR[_l].update(TR27[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ28.py')).read())
EN.update(EN28)
for _l in TR: TR[_l].update(TR28[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ29.py')).read())
EN.update(EN29)
for _l in TR: TR[_l].update(TR29[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ30.py')).read())
EN.update(EN30)
for _l in TR: TR[_l].update(TR30[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ31.py')).read())
EN.update(EN31)
for _l in TR: TR[_l].update(TR31[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ32.py')).read())
EN.update(EN32)
for _l in TR: TR[_l].update(TR32[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ33.py')).read())
EN.update(EN33)
for _l in TR: TR[_l].update(TR33[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ34.py')).read())
EN.update(EN34)
for _l in TR: TR[_l].update(TR34[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ35.py')).read())
EN.update(EN35)
for _l in TR: TR[_l].update(TR35[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ36.py')).read())
EN.update(EN36)
for _l in TR: TR[_l].update(TR36[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ37.py')).read())
EN.update(EN37)
for _l in TR: TR[_l].update(TR37[_l])
exec(open(__file__.replace('i18n_champ.py','i18n_champ38.py')).read())
EN.update(EN38)
for _l in TR: TR[_l].update(TR38[_l])
PTN={'Campo Psíquico':'Psychic Terrain','Clorofila':'Chlorophyll','Nado Rápido':'Swift Swim','Fluxo de Areia':'Sand Stream','Ímpeto de Areia':'Sand Rush','Desliza Neve':'Slush Rush','Intimidação':'Intimidate','Proteção':'Protect','Colete de Assalto':'Assault Vest','Megapedras':'Mega Stones'}
for L in ('pt','pt-PT'):
    for k,v in TR[L].items():
        for a,b in PTN.items(): v=v.replace(a,b)
        TR[L][k]=v
out ='window.I18N = window.I18N || {};\n/* Pokémon Champions guide UI text (generated; the battle text is in ../bb2/i18n-battle.js) */\n'
for k, v in [('en', EN)] + list(TR.items()):
    miss = [x for x in EN if x not in v]
    if miss: print(k, 'missing', miss)
    out += 'Object.assign(window.I18N["%s"] = window.I18N["%s"] || {}, %s);\n' % (k, k, json.dumps(v, ensure_ascii=False))
open(__file__.replace('tools/champions/i18n_champ.py', 'public/champions/i18n-champ.js'), 'w').write(out)
print('ok', len(EN), 'keys')
