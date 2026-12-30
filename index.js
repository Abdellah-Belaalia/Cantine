"use strict";

// Les donnees de l'application sont gardees ici puis sauvegardees dans le navigateur.
const jours = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];
const emplacements = [
  { cle: "entree", nom: "Entrée", categorie: "Entrée" },
  { cle: "plat", nom: "Plat principal", categorie: "Plat principal" },
  { cle: "dessert", nom: "Dessert", categorie: "Dessert" }
];
let recettes = [];
let menu = [];
let modeSombre = false;
let recetteGlissee = null;
const cleSauvegarde = "youcode-cantine-v2";

const planning = document.getElementById("week-planner");
const gardeManger = document.getElementById("pantry-list");
const fenetre = document.getElementById("modal");
const formulaire = document.getElementById("recipe-form");

// Cree une ligne de menu vide pour chaque jour.
function creerMenuVide() {
  const nouveauMenu = [];
  for (let jour = 0; jour < jours.length; jour++) {
    nouveauMenu.push({ entree: null, plat: null, dessert: null });
  }
  return nouveauMenu;
}

function chargerDonnees() {
  menu = creerMenuVide();
  let donnees = localStorage.getItem(cleSauvegarde);
  const ancienneReserve = localStorage.getItem("recettes");
  if (!donnees && ancienneReserve) donnees = JSON.stringify({ recettes: JSON.parse(ancienneReserve) });
  if (!donnees) return;

  try {
    const sauvegarde = JSON.parse(donnees);
    const recettesSauvegardees = sauvegarde.recettes || sauvegarde.recipes || [];
    for (let index = 0; index < recettesSauvegardees.length; index++) {
      const ancienne = recettesSauvegardees[index];
      recettes.push({
        id: Number(ancienne.id),
        nom: ancienne.nom || ancienne.name || ancienne.nomPlat,
        categorie: ancienne.categorie || ancienne.category || ancienne.categorieEl,
        prix: Number(ancienne.prix || ancienne.price || ancienne.prixPlat),
        qualite: ancienne.qualite || ancienne.quality || ancienne.badgeQual
      });
    }

    if (sauvegarde.menu) {
      for (let jour = 0; jour < jours.length; jour++) {
        if (Array.isArray(sauvegarde.menu)) {
          if (sauvegarde.menu[jour]) menu[jour] = sauvegarde.menu[jour];
        } else if (sauvegarde.menu[jour]) {
          menu[jour] = sauvegarde.menu[jour];
        }
      }
    }
    modeSombre = sauvegarde.modeSombre === true || sauvegarde.dark === true;
  } catch (erreur) {
    recettes = [];
    menu = creerMenuVide();
    modeSombre = false;
  }
}
function sauvegarderDonnees() {
  localStorage.setItem(cleSauvegarde, JSON.stringify({
    recettes: recettes,
    menu: menu,
    modeSombre: modeSombre
  }));
}

function trouverRecette(id) {
  for (let index = 0; index < recettes.length; index++) {
    if (recettes[index].id === Number(id)) return recettes[index];
  }
  return null;
}

function trouverAffectation(id) {
  for (let jour = 0; jour < menu.length; jour++) {
    for (let index = 0; index < emplacements.length; index++) {
      const cle = emplacements[index].cle;
      if (Number(menu[jour][cle]) === Number(id)) {
        return { jour: jour, emplacement: emplacements[index] };
      }
    }
  }
  return null;
}

function prixDuJour(jour) {
  let total = 0;
  for (let index = 0; index < emplacements.length; index++) {
    const recette = trouverRecette(menu[jour][emplacements[index].cle]);
    if (recette) total += Number(recette.prix);
  }
  return total;
}

function prixTexte(prix) {
  return Number(prix).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " DH";
}

// Echappe le texte saisi par l'utilisateur avant de l'ajouter au HTML.
function texteSecurise(texte) {
  return String(texte)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function optionsRecettes(jour, emplacement, recetteChoisie) {
  let html = '<option value="">En réserve</option>';

  for (let index = 0; index < recettes.length; index++) {
    const recette = recettes[index];
    const affectation = trouverAffectation(recette.id);
    const dejaAffecteeAilleurs = affectation &&
      (affectation.jour !== jour || affectation.emplacement.cle !== emplacement.cle);

    if (recette.categorie !== emplacement.categorie || dejaAffecteeAilleurs) continue;

    const selectionnee = Number(recetteChoisie) === Number(recette.id) ? " selected" : "";
    html += '<option value="' + recette.id + '"' + selectionnee + '>';
    html += texteSecurise(recette.nom) + " - " + prixTexte(recette.prix) + "</option>";
  }
  return html;
}

function afficherPlanning() {
  let html = "";
  for (let jour = 0; jour < jours.length; jour++) {
    const complet = menu[jour].entree && menu[jour].plat && menu[jour].dessert;
    html += '<article class="day-card" data-day="' + jour + '">';
    html += '<div class="day-header"><h3>' + jours[jour] + '</h3>';
    html += '<span class="day-ready">' + (complet ? "Pr\u00eat" : "\u00c0 compléter") + '</span></div>';

    for (let index = 0; index < emplacements.length; index++) {
      const emplacement = emplacements[index];
      const idSelect = "meal-" + jour + "-" + emplacement.cle;
      html += '<div class="meal-slot"><label for="' + idSelect + '">' + emplacement.nom + '</label>';
      html += '<select id="' + idSelect + '" data-day="' + jour + '" data-slot="' + emplacement.cle + '"';
      html += ' aria-label="' + emplacement.nom + ' du ' + jours[jour] + '">';
      html += optionsRecettes(jour, emplacement, menu[jour][emplacement.cle]);
      html += '</select></div>';
    }

    const total = prixDuJour(jour);
    html += '<div class="day-total"><span>Total jour</span><strong>';
    html += prixTexte(total) + ' / 50 DH</strong></div></article>';
  }
  planning.innerHTML = html;
}

function afficherGardeManger() {
  const recherche = document.getElementById("search").value.toLowerCase().trim();
  const categorieChoisie = document.getElementById("category-filter").value;
  let html = "";
  let nombreAffiche = 0;

  for (let index = 0; index < recettes.length; index++) {
    const recette = recettes[index];
    const correspondAuNom = recette.nom.toLowerCase().includes(recherche);
    const correspondACategorie = categorieChoisie === "all" || recette.categorie === categorieChoisie;
    if (!correspondAuNom || !correspondACategorie) continue;

    nombreAffiche++;
    const affectation = trouverAffectation(recette.id);
    const classe = affectation ? " assigned" : "";
    let emplacementTexte = "Disponible - glisser vers un créneau";
    if (affectation) emplacementTexte = "AssignÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â© : " + jours[affectation.jour] + " - " + affectation.emplacement.nom;

    html += '<article class="recipe-card' + classe + '" data-recipe-id="' + recette.id + '"';
    html += ' draggable="' + (!affectation) + '" tabindex="0">';
    html += '<div class="recipe-top"><h3>' + texteSecurise(recette.nom) + '</h3>';
    html += '<span class="quality">' + texteSecurise(recette.qualite) + '</span></div>';
    html += '<div class="recipe-meta">' + texteSecurise(recette.categorie) + ' - ' + prixTexte(recette.prix) + '</div>';
    html += '<div class="assigned-note">' + emplacementTexte + '</div><div class="recipe-actions">';
    if (affectation) {
      html += '<button class="small-button" type="button" disabled>Modifier</button>';
    } else {
      html += '<button class="small-button" type="button" data-action="edit" data-id="' + recette.id + '">Modifier</button>';
    }
    html += '<button class="small-button danger" type="button" data-action="delete" data-id="' + recette.id + '">Supprimer</button>';
    html += '</div></article>';
  }

  if (nombreAffiche === 0) {
    if (recettes.length === 0) html = '<div class="empty-state">Votre garde-manger est vide. Ajoutez une recette.</div>';
    else html = '<div class="empty-state">Aucune recette ne correspond ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â  la recherche.</div>';
  }
  gardeManger.innerHTML = html;
}

function afficherTableau() {
  let html = '<table class="menu-table"><thead><tr><th>Jour</th>';
  for (let index = 0; index < emplacements.length; index++) {
    html += '<th>' + emplacements[index].nom + '</th>';
  }
  html += '<th>Total</th></tr></thead><tbody>';

  for (let jour = 0; jour < jours.length; jour++) {
    html += '<tr><th>' + jours[jour] + '</th>';
    for (let index = 0; index < emplacements.length; index++) {
      const recette = trouverRecette(menu[jour][emplacements[index].cle]);
      html += '<td>' + (recette ? texteSecurise(recette.nom) : "-") + '</td>';
    }
    html += '<td><strong>' + prixTexte(prixDuJour(jour)) + '</strong></td></tr>';
  }
  document.getElementById("table-wrap").innerHTML = html + '</tbody></table>';
}

function afficherStatistiques() {
  let joursComplets = 0;
  let coutSemaine = 0;
  let vegetarienDansMenu = false;
  let platsEnReserve = 0;

  for (let jour = 0; jour < jours.length; jour++) {
    if (menu[jour].entree && menu[jour].plat && menu[jour].dessert) joursComplets++;
    coutSemaine += prixDuJour(jour);
  }
  for (let index = 0; index < recettes.length; index++) {
    const affectation = trouverAffectation(recettes[index].id);
    if (!affectation) platsEnReserve++;
    if (recettes[index].qualite === "Végétarien" && affectation) vegetarienDansMenu = true;
  }

  document.getElementById("days-ready").textContent = joursComplets + "/5";
  document.getElementById("recipe-count").textContent = platsEnReserve;
  document.getElementById("pantry-count").textContent = recettes.length;
  document.getElementById("week-cost").textContent = prixTexte(coutSemaine);
  document.getElementById("today-cost").textContent = prixTexte(prixDuJour(0));
  document.getElementById("balance-status").textContent = vegetarienDansMenu ? "Objectif atteint" : "À compléter";
}

function afficherTout() {
  document.body.classList.toggle("dark", modeSombre);
  afficherPlanning();
  afficherGardeManger();
  afficherTableau();
  afficherStatistiques();
  document.getElementById("theme-toggle").textContent = modeSombre ? "Mode clair" : "Mode sombre";
}

function montrerToast(message, erreur) {
  const conteneur = document.getElementById("toasts");
  const toast = document.createElement("div");
  toast.className = erreur ? "toast error" : "toast";
  const texte = document.createElement("span");
  texte.textContent = message;
  const boutonFermer = document.createElement("button");
  boutonFermer.type = "button";
  boutonFermer.textContent = "x";
  boutonFermer.setAttribute("aria-label", "Fermer le message");
  boutonFermer.addEventListener("click", function () { toast.remove(); });
  toast.appendChild(texte);
  toast.appendChild(boutonFermer);
  conteneur.appendChild(toast);
  setTimeout(function () { toast.remove(); }, 5000);
}

function viderErreurs() {
  const champs = ["name", "category", "price", "quality"];
  for (let index = 0; index < champs.length; index++) {
    const champ = champs[index];
    let input = document.getElementById("recipe-" + champ);
    if (champ === "name") input = document.getElementById("recipe-name");
    input.removeAttribute("aria-invalid");
    document.getElementById(champ + "-error").textContent = "";
  }
}

function validerFormulaire() {
  const nom = document.getElementById("recipe-name").value.trim();
  const categorie = document.getElementById("recipe-category").value;
  const prix = Number(document.getElementById("recipe-price").value);
  const prixSaisi = document.getElementById("recipe-price").value !== "";
  const qualite = document.getElementById("recipe-quality").value;
  const nomValide = /^.{3,30}$/.test(nom);
  const categorieValide = categorie !== "";
  const prixValide = prixSaisi && prix > 0;
  const qualiteValide = qualite !== "";
  const valide = nomValide && categorieValide && prixValide && qualiteValide;

  viderErreurs();
  if (!nomValide) afficherErreur("name", "recipe-name", "Saisissez un nom de 3 ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â  30 caractÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¨res.");
  if (!categorieValide) afficherErreur("category", "recipe-category", "Choisissez une catÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©gorie.");
  if (!prixValide) afficherErreur("price", "recipe-price", "Saisissez un prix supÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©rieur ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â  0 DH.");
  if (!qualiteValide) afficherErreur("quality", "recipe-quality", "Choisissez un badge.");
  document.getElementById("save-recipe").disabled = !valide;
  return valide;
}

function afficherErreur(nomChamp, idInput, message) {
  document.getElementById(idInput).setAttribute("aria-invalid", "true");
  document.getElementById(nomChamp + "-error").textContent = message;
}

function ouvrirFenetre(recette) {
  formulaire.reset();
  viderErreurs();
  document.getElementById("recipe-id").value = recette ? recette.id : "";
  if (recette) {
    document.getElementById("recipe-name").value = recette.nom;
    document.getElementById("recipe-category").value = recette.categorie;
    document.getElementById("recipe-price").value = recette.prix;
    document.getElementById("recipe-quality").value = recette.qualite;
  }
  document.getElementById("modal-title").textContent = recette ? "Modifier une recette" : "Ajouter une recette";
  fenetre.hidden = false;
  validerFormulaire();
  document.getElementById("recipe-name").focus();
}

function fermerFenetre() {
  fenetre.hidden = true;
}

function associerRecette(jour, cleEmplacement, idRecette) {
  let emplacement = null;
  for (let index = 0; index < emplacements.length; index++) {
    if (emplacements[index].cle === cleEmplacement) emplacement = emplacements[index];
  }
  if (!emplacement) return;

  const ancienneRecette = menu[jour][cleEmplacement];
  if (!idRecette) {
    menu[jour][cleEmplacement] = null;
    sauvegarderDonnees();
    afficherTout();
    montrerToast("Recette remise en rÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©serve.", false);
    return;
  }

  const recette = trouverRecette(idRecette);
  if (!recette || recette.categorie !== emplacement.categorie) {
    afficherTout();
    montrerToast("Choisissez une recette de la bonne catÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©gorie.", true);
    return;
  }

  const affectation = trouverAffectation(recette.id);
  if (affectation && (affectation.jour !== jour || affectation.emplacement.cle !== cleEmplacement)) {
    afficherTout();
    montrerToast("Cette recette est dÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©jÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â  dans le menu.", true);
    return;
  }

  menu[jour][cleEmplacement] = recette.id;
  if (prixDuJour(jour) > 50) {
    menu[jour][cleEmplacement] = ancienneRecette;
    afficherTout();
    montrerToast("Le budget maximum est de 50 DH par jour.", true);
    return;
  }
  sauvegarderDonnees();
  afficherTout();
  montrerToast("Recette ajoutÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©e au menu de " + jours[jour] + ".", false);
}

function supprimerRecette(id) {
  const recette = trouverRecette(id);
  if (!recette) return;
  if (!confirm("Supprimer ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â« " + recette.nom + " ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â» du garde-manger et du menu ?")) return;

  recettes = recettes.filter(function (item) { return item.id !== recette.id; });
  for (let jour = 0; jour < menu.length; jour++) {
    for (let index = 0; index < emplacements.length; index++) {
      const cle = emplacements[index].cle;
      if (Number(menu[jour][cle]) === recette.id) menu[jour][cle] = null;
    }
  }
  sauvegarderDonnees();
  afficherTout();
  montrerToast("Recette supprimÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€šÃ‚Â ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¾Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡Ãƒâ€šÃ‚Â¬ÃƒÆ’Ã¢â‚¬Â¦Ãƒâ€šÃ‚Â¡ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©e.", false);
}

function completerSemaine() {
  let ajoutees = 0;
  for (let jour = 0; jour < jours.length; jour++) {
    for (let index = 0; index < emplacements.length; index++) {
      const emplacement = emplacements[index];
      if (menu[jour][emplacement.cle]) continue;
      for (let recetteIndex = 0; recetteIndex < recettes.length; recetteIndex++) {
        const recette = recettes[recetteIndex];
        if (recette.categorie !== emplacement.categorie || trouverAffectation(recette.id)) continue;
        if (prixDuJour(jour) + Number(recette.prix) > 50) continue;
        menu[jour][emplacement.cle] = recette.id;
        ajoutees++;
        break;
      }
    }
  }
  sauvegarderDonnees();
  afficherTout();
  if (ajoutees) montrerToast(ajoutees + " recette(s) ajoutee(s) au menu.", false);
  else montrerToast("Aucun creneau ne peut etre complete.", true);
}

// Validation pendant la saisie et enregistrement du formulaire.
formulaire.addEventListener("input", validerFormulaire);
formulaire.addEventListener("change", validerFormulaire);
formulaire.addEventListener("submit", function (evenement) {
  evenement.preventDefault();
  if (!validerFormulaire()) return;

  const id = Number(document.getElementById("recipe-id").value);
  const recette = {
    id: id || Date.now(),
    nom: document.getElementById("recipe-name").value.trim(),
    categorie: document.getElementById("recipe-category").value,
    prix: Number(document.getElementById("recipe-price").value),
    qualite: document.getElementById("recipe-quality").value
  };
  let trouvee = false;
  for (let index = 0; index < recettes.length; index++) {
    if (recettes[index].id === id) {
      recettes[index] = recette;
      trouvee = true;
    }
  }
  if (!trouvee) recettes.push(recette);

  sauvegarderDonnees();
  afficherTout();
  fermerFenetre();
  montrerToast(trouvee ? "Recette modifiee." : "Recette ajoutee.", false);
});

document.getElementById("open-modal").addEventListener("click", function () { ouvrirFenetre(null); });
document.getElementById("complete-week").addEventListener("click", completerSemaine);
document.getElementById("search").addEventListener("input", afficherGardeManger);
document.getElementById("category-filter").addEventListener("change", afficherGardeManger);

// Les boutons des cartes sont geres ici avec la delegation d'evenements.
document.addEventListener("click", function (evenement) {
  const bouton = evenement.target.closest("[data-action]");
  if (bouton) {
    evenement.stopPropagation();
    if (bouton.dataset.action === "close-modal") fermerFenetre();
    if (bouton.dataset.action === "delete") supprimerRecette(Number(bouton.dataset.id));
    if (bouton.dataset.action === "edit") ouvrirFenetre(trouverRecette(Number(bouton.dataset.id)));
    return;
  }

  const carte = evenement.target.closest(".recipe-card");
  if (carte) {
    const affectation = trouverAffectation(Number(carte.dataset.recipeId));
    if (affectation) {
      const select = document.getElementById("meal-" + affectation.jour + "-" + affectation.emplacement.cle);
      select.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
});

// Un clic sur le fond ferme la fenetre, un clic dedans ne la ferme pas.
fenetre.addEventListener("click", function (evenement) {
  if (evenement.target === fenetre) fermerFenetre();
});
document.addEventListener("keydown", function (evenement) {
  if (evenement.key === "Escape" && !fenetre.hidden) fermerFenetre();
});

// Cliquer sur un repas du menu fait clignoter sa recette dans le garde-manger.
planning.addEventListener("click", function (evenement) {
  const select = evenement.target.closest("select[data-day][data-slot]");
  if (!select || !select.value) return;
  const carteRecette = gardeManger.querySelector('[data-recipe-id="' + select.value + '"]');
  if (!carteRecette) return;
  carteRecette.scrollIntoView({ behavior: "smooth", block: "center" });
  carteRecette.classList.remove("highlight");
  void carteRecette.offsetWidth;
  carteRecette.classList.add("highlight");
  setTimeout(function () { carteRecette.classList.remove("highlight"); }, 3000);
});
// Un seul listener gere tous les choix du planning.
planning.addEventListener("change", function (evenement) {
  const select = evenement.target.closest("select[data-day][data-slot]");
  if (select) associerRecette(Number(select.dataset.day), select.dataset.slot, Number(select.value));
});

// Glisser une recette disponible vers l'un des menus.
gardeManger.addEventListener("dragstart", function (evenement) {
  const carte = evenement.target.closest(".recipe-card");
  if (!carte || carte.classList.contains("assigned")) return;
  recetteGlissee = Number(carte.dataset.recipeId);
  evenement.dataTransfer.setData("text/plain", recetteGlissee);
});
planning.addEventListener("dragover", function (evenement) {
  if (evenement.target.closest("select[data-slot]")) evenement.preventDefault();
});
planning.addEventListener("drop", function (evenement) {
  const select = evenement.target.closest("select[data-day][data-slot]");
  if (!select) return;
  evenement.preventDefault();
  associerRecette(Number(select.dataset.day), select.dataset.slot, recetteGlissee);
  recetteGlissee = null;
});

// Boutons pour passer de la vue cartes a la vue tableau.
document.querySelector(".view-switch").addEventListener("click", function (evenement) {
  const bouton = evenement.target.closest("[data-view]");
  if (!bouton) return;
  const tableauVisible = bouton.dataset.view === "table";
  planning.hidden = tableauVisible;
  document.getElementById("table-wrap").hidden = !tableauVisible;
  document.querySelectorAll(".view-button").forEach(function (item) {
    item.classList.toggle("active", item === bouton);
  });
});

document.getElementById("theme-toggle").addEventListener("click", function () {
  modeSombre = !modeSombre;
  sauvegarderDonnees();
  afficherTout();
});

chargerDonnees();
afficherTout();
