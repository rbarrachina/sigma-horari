# Control horari

Aplicació web personal per portar el **control horari** (jornades, bossa de flexibilitat, vacances i assumptes personals).  
Funciona **100% al navegador** (sense servidor) i es pot desplegar fàcilment a **GitHub Pages**.

> ✅ **App (Vercel)**: https://sigma-horari.vercel.app/  
> 🌐 **App (GitHub Pages)**: https://rbarrachina.github.io/sigma-horari/

---

## ✅ Estat del projecte

Aplicació **operativa** amb configuració inicial guiada i calendari interactiu per a l’any seleccionat. Aquest README explica:

- què fa l’app 🎯
- com executar-la en local 🧪
- com publicar-la 🚀
- on guarda les dades 🔐

---

## ✨ Funcionalitats actuals

**Objectiu:** tenir una eina personal, ràpida i privada per controlar el còmput d’hores i incidències.

**Inclou actualment:**

- Assistència d’onboarding amb configuració guiada (Personal → Horari → Festius)
- Configuració personal (nom, any de calendari, dies de vacances, hores d’AP)
- Definició de dies **presencials** i de **teletreball** per setmana
- Franges **estiu/hivern** amb períodes configurables que cobreixen tot l’any
- Calendari anual amb detall per dia (inici/fi, doble torn, notes)
- Navegació fins al gener de l'any següent per gestionar incidències que es poden arrossegar
- Estats de dia: laboral, festiu, vacances, assumptes propis, flexibilitat i altres
- Resums setmanals amb còmput d’hores i flexibilitat guanyada
- Introducció manual del resum setmanal com a alternativa als horaris diaris
- Canvi d’any guiat amb còpia de seguretat i gestió del romanent d’AP i FX
- Gestió de **flexibilitat** (acumulada fins a 25h) i consum per dia
- Caixa **Altres** per guardar anotacions lliures relacionades amb l'horari
- Exportació / importació (JSON) i **reset** complet de dades

---

## Versió 2.0 · Calendari plurianual

Durant el desembre, tria **+ Crear** al selector d’anys per preparar l’any següent. Revisa els períodes horaris i els festius variables i locals. El calendari actual continuarà actiu fins que confirmis el canvi amb la còpia obligatòria. Si prefereixes esperar, l’assistent et permetrà crear el calendari al gener.

Pots consultar i editar els anys anteriors amb confirmació. Cada absència de gener té una data i un any d’imputació. Les hores pendents ja resten del saldo disponible. A **Romanent** pots obrir les sol·licituds pendents i gestionar-les.

La còpia JSON inclou tots els anys. Importar una còpia substitueix tot l’històric. Les dades de la versió 1.8 es converteixen en obrir l’aplicació o importar una còpia. Només es poden recuperar els registres que contingui la còpia.

### Σ Wrapped

A partir del 15 de desembre, obre **Wrapped** des de la capçalera o des de **Gràfics**. Per veure un any anterior, tria’l al selector. El resum de l’any en curs és provisional. Pots pausar la reproducció, avançar o retrocedir amb les fletxes, lliscar el dit i descarregar la targeta final en PNG.

Les hores sumen els torns complets dels dies laborables, sense afegir els permisos. Cada resum manual substitueix els torns de la setmana i es compta el divendres. Les estadístiques d’entrada i sortida requereixen fitxatges diaris. La distribució del teletreball es basa en l’horari configurat. La targeta inclou el nom i els totals, sense notes ni dates de permisos.

## 🆕 Versió 1.8

La versió **1.8** incorpora un procés guiat per preparar l’any següent i permet introduir el còmput d’hores directament per setmana.

- Còpia de seguretat obligatòria abans de confirmar el canvi d’any.
- Conservació de l’històric anual i del romanent disponible d’AP i FX.
- Manteniment de la setmana compartida entre desembre i gener i de les absències ja introduïdes.
- Càrrega automàtica dels festius oficials que mantenen una data fixa cada any.
- Resum setmanal manual amb hores teòriques, treballades, diferència, observacions i vista compacta dels dies.
- Vacances, AP, FX i Altres continuen gestionant-se per dia quan la setmana té còmput manual.
- Integració dels resums manuals al balanç mensual sense duplicar les hores diàries.

---

## 🆕 Versió 1.6

La versió **1.6** afegeix una caixa **Altres** a la capçalera de l'aplicació.

Permet escriure anotacions en text pla sobre aspectes de l'horari que encara no tenen un dia concret assignat, com compensacions pendents, jornades especials o recordatoris vinculats al control horari.

També millora el gràfic de **Distribució**, que ara permet alternar entre una vista per **dies** i una vista per **hores**.

---

## 🆕 Versió 1.5

La versió **1.5** afegeix el mes de **gener de l'any següent** al calendari per poder gestionar conceptes que es poden aplicar més enllà del 31 de desembre.

Condicions aplicades:

- **Vacances:** només es poden fer servir fins al **31 de desembre** de l'any del calendari.
- **Assumptes personals (AP):** es poden fer servir fins al **15 de gener** de l'any següent i, excepcionalment, fins al **31 de gener** si no s'han pogut fer per necessitats del servei.
- **Flexibilitat horària:** es pot fer servir fins al **15 de gener** de l'any següent com a màxim.

---

## 🧱 Tecnologies

- Vite + React + TypeScript
- Tailwind CSS
- shadcn/ui + Radix UI
- TanStack Query + React Router

---

## 🚀 Com començar (local)

Requisits: **Node.js** (recomanat via nvm)

```bash
# 1) Clona el repositori
git clone <URL_DEL_REPO>

# 2) Entra a la carpeta
cd <NOM_CARPETA>

# 3) Instal·la dependències
npm install

# 4) Engega el servidor de desenvolupament
npm run dev
```

Altres scripts útils:

```bash
npm run build     # genera /dist
npm run preview   # previsualitza el build localment
npm run test      # executa tests amb Vitest
```

---

## 🔐 On es guarden les dades?

L’aplicació **guarda la informació al navegador** (sense backend), via **localStorage**.
Les dades horàries no s’envien a cap servidor. El desplegament de Vercel utilitza
**Vercel Web Analytics** per recollir estadístiques de visita anònimes i sense galetes.

Claus utilitzades:

- `control-horari-v2` amb l’any actiu, les configuracions i les referències als registres
- `control-horari-v2-days-AAAA-a` o `-b` per als registres diaris
- `control-horari-config` i `control-horari-days` com a còpia original de la migració
- `control-horari-onboarding-step`

### Què implica això?
- ✅ Les dades queden **al teu dispositiu** i al **perfil** del navegador
- ⚠️ Si canvies d’ordinador o de perfil, **no hi seran** (a menys que exportis/importis)

### Com comprovar-ho (Brave / Chrome)
1. Obre l’app
2. Fes clic dret → **Inspecciona**
3. Ves a **Application**
4. Mira:
   - **Local Storage** → `https://control-horari-educacio.vercel.app`
   - **IndexedDB** *(no s’utilitza actualment)*
   - **Session Storage**

---

## 🤝 Contribuir

Issues són benvinguts.

---

## 🧾 Llicència i atribució

Aquest projecte es distribueix sota la **Apache License 2.0**.

- Llicència: `LICENSE` (Apache-2.0)
- Atribució: `NOTICE` (crèdits i avisos)

Autoria: **Rafa Barrachina** (GitHub: `@rbarrachina`)
Versió actual: **1.8**

Si redistribueixes el projecte (o una derivació), cal conservar aquests avisos i el crèdit de l’autor.
