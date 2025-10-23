# Turks Head Knot Diagram Generator

An interactive web app for designing and visualizing **Turk’s Head knots**.  
Built in modern JavaScript (ES6) with a clean UI, color palette modes, and responsive layout.  

👉 [Demo on francois-lafortune.art](https://francois-lafortune.art) *(replace with your actual link once deployed)*

---

## ✨ Features

- Interactive controls: parts, bights, width, height, strand width, orientation  
- Supports custom **coding strings** (`\/`)  
- Color configuration with **palette modes**:
  - Gradient (start → end)
  - Alternating
  - Step interpolation
  - Distinct random hues
- Preview canvas with half-cycle navigation  
- Export-ready diagrams (via `<canvas>`)  
- Fully client-side, no dependencies on MochiKit or legacy libraries  

---

## 🧵 Background

This project was **inspired** by the original *knot.js* by John Allwine (2008), which was once distributed on [IGKT.org](https://igkt.org) but is no longer maintained.  

The current implementation is a **from-scratch rewrite**:
- Updated to ES6 classes and modules  
- Modern HTML/CSS (no MochiKit, no old browser APIs)  
- New UI and extended features  

Only the **mathematical method** for generating knot paths is retained, which is not subject to copyright.  
All code in this repository is © 2025 François Lafortune.

---

## 🚀 Usage

Clone or download, then open `index.html` in your browser:

```bash
git clone https://github.com/cordeecorce/turkshead-app.git
cd turkshead-app
open index.html   # or your OS equivalent
