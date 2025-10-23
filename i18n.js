const translations = {
  en: {
    parts: "Parts",
    bights: "Bights",
    coding: "Coding",
    width: "Width",
    height: "Height",
    strand_width: "Strand Width",
    orientation: "Orientation",
    top_bottom: "Top/Bottom",
    left_right: "Left/Right",
    over_color: "Over Color",
    under_color: "Under Color",
    bight_color: "Bight Color",
    sobre: "Sobre",
    swap_order: "Swap Order",
    generate: "Generate",
    half_cycle_colors: "Half Cycle Colors",
    show: "show",
    clear: "clear",
    half_cycle: "Half Cycle",
    from: "From",
    run_list: "Run List",
    to: "To",
    half_cycle_steps: "Half Cycle Steps"
  },
  fr: {
    parts: "Brins",
    bights: "Boucles",
    coding: "Codage",
    width: "Largeur",
    height: "Hauteur",
    strand_width: "Épaisseur du brin",
    orientation: "Orientation",
    top_bottom: "Haut/Bas",
    left_right: "Gauche/Droite",
    over_color: "Couleur dessus",
    under_color: "Couleur dessous",
    bight_color: "Couleur boucle",
    sobre: "Sobre",
    swap_order: "Inverser ordre",
    generate: "Générer",
    half_cycle_colors: "Couleurs demi-cycle",
    show: "afficher",
    clear: "effacer",
    half_cycle: "Demi-cycle",
    from: "De",
    run_list: "Séquence",
    to: "À",
    half_cycle_steps: "Étapes demi-cycle"
  }
};

// Update UI texts based on chosen language
function updateLanguage(lang) {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (translations[lang] && translations[lang][key]) {
      el.textContent = translations[lang][key];
    }
  });
  document.documentElement.lang = lang;
}

// Bind language switcher
document.getElementById("lang").addEventListener("change", e => {
  updateLanguage(e.target.value);
});

// Default to English on load
updateLanguage("en");
