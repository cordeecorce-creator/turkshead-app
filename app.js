/*
 * Knot diagram generator
 * Original math: based on "knot.js" by John Allwine (2008), distributed via IGKT.org without license.
 * This implementation (c) 2025 François Lafortune — a complete ES6 rewrite, new UI, and new features.
 * Licensed under MIT.
 */


/* Helper function to compute gcd */
function gcd(x, y) {
    if (y === 0) return x;
    return gcd(y, x % y);
}

// HalfCycle class
class HalfCycle {
    constructor() {
        this.from_pin = 0;
        this.to_pin = 0;
        this.run_list = [];
    }

    run_list_str() {
        const compressed = [];
        for (let i = 0; i < this.run_list.length; i++) {
            if (compressed.length === 0 || compressed[compressed.length - 1].uo !== this.run_list[i]) {
                compressed.push({ uo: this.run_list[i], count: 1 });
            } else {
                compressed[compressed.length - 1].count++;
            }
        }
        return compressed.map(r => `${r.uo}${r.count}`).join(' ');
    }
}

// Knot class
class Knot {
    constructor(parts, bights, sobre, coding) {
        this.parts = parts;
        this.bights = bights;
        this.coding_part = coding;
        this.sobre = sobre;
        this.solve();
    }

    fill_coding() {
        this.coding = '';
        for (let i = 0; i < this.parts - 1; i++) {
            this.coding += this.coding_part[i % this.coding_part.length];
        }
    }

    check_conditions() {
        if (this.parts > 0 && this.bights > 0) {
            if (gcd(this.parts, this.bights) !== 1) {
                throw new Error('parts and bights must have a gcd of 1');
            }
        } else {
            throw new Error('parts and bights must be greater than 0');
        }
    }

    solve() {
        this.check_conditions();
        this.fill_coding();
        
        this.n = Math.floor(this.parts / this.bights);
        this.r = this.parts % this.bights;
        this.v = this.bights - this.r;
        this.cbn = [];
        this.top_cbn = [];
        this.bot_cbn = [];
        this.top_uo = [];
        this.bot_uo = [];
        this.half_cycles = [];
        this.pins = [];
        
        this.fill_cbn();
        this.fill_uo();
        this.fill_pins();
        this.fill_half_cycles();
    }

    fill_cbn() {
        for (let c = 0; c < this.bights; c++) {
            this.cbn[(c * this.v) % this.bights] = c;
        }
        for (let c = 0; c < this.parts - 1; c++) {
            this.top_cbn[c] = this.cbn[(c + 1) % this.bights];
            this.bot_cbn[this.parts - 1 - c - 1] = this.cbn[(c + 1) % this.bights];
        }
    }

    fill_uo() {
        for (let i = 0; i < this.parts - 1; i++) {
            if (this.coding[i] === '\\') {
                this.top_uo.push(this.sobre ? 'O' : 'U');
                this.bot_uo.push(this.sobre ? 'U' : 'O');
            } else {
                this.top_uo.push(this.sobre ? 'U' : 'O');
                this.bot_uo.push(this.sobre ? 'O' : 'U');
            }
        }
    }

    fill_pins() {
        this.pins.push(1);
        const m = 2 * this.bights;
        
        if (this.parts % 2) {
            for (let i = 1; i < m; i++) {
                const r = (i * this.parts) % m;
                this.pins.push(Math.floor(r / 2) + 1);
            }
        } else {
            for (let i = 1; i < m; i++) {
                let r = (i * this.parts) % m;
                if (r === 0) {
                    r = (i * this.parts + 1) % m;
                    this.pins.push(Math.floor(r / 2) + 1);
                } else if (i % 2) {
                    this.pins.push(Math.floor(r / 2) + 1);
                } else {
                    this.pins.push(Math.floor((r + 1) / 2) + 1);
                }
            }
        }
        this.pins.push(1);
    }

    fill_half_cycles() {
        let hc = new HalfCycle();
        hc.from_pin = this.pins[0];
        hc.to_pin = this.pins[1];
        this.half_cycles.push(hc);

        for (let hc_num = 2; hc_num <= 2 * this.bights; hc_num++) {
            hc = new HalfCycle();
            hc.from_pin = this.pins[hc_num - 1];
            hc.to_pin = this.pins[hc_num];

            const cbn = (hc_num - 2 - (hc_num % 2)) / 2;

            if (hc_num % 2) {
                for (let i = 0; i < this.top_uo.length; i++) {
                    if (this.top_cbn[i] <= cbn) {
                        hc.run_list.push(this.top_uo[i]);
                    }
                }
            } else {
                for (let i = this.bot_uo.length - 1; i >= 0; i--) {
                    if (this.bot_cbn[i] <= cbn) {
                        hc.run_list.push(this.bot_uo[i]);
                    }
                }
            }
            this.half_cycles.push(hc);
        }
    }
}

// KnotPiece class
class KnotPiece {
    constructor(opts) {
        Object.assign(this, opts);
    }

    draw_miter(ctx, x, y, isBottom) {
        const l = this.diagram.part_dist * 0.5;
        const w = this.diagram.strand_width * 0.5;
        const costheta = Math.cos(this.diagram.angle);
        const sintheta = Math.sin(this.diagram.angle);

        const sign = isBottom ? 1 : -1;

        ctx.save();
        ctx.lineWidth = 1;
        ctx.fillStyle = this.diagram.hc_colors[this.hc] || this.diagram.miter_color;

        ctx.beginPath();
        ctx.moveTo(x + l * costheta - w * sintheta, y + sign * (l * sintheta + w * costheta));
        ctx.lineTo(x + l * costheta + w * sintheta, y + sign * (l * sintheta - w * costheta));
        ctx.quadraticCurveTo(x, y - sign * (w / costheta), 
                           x - l * costheta - w * sintheta, y + sign * (l * sintheta - w * costheta));
        ctx.lineTo(x - l * costheta + w * sintheta, y + sign * (l * sintheta + w * costheta));
        ctx.quadraticCurveTo(x, y + sign * (w / costheta),
                           x + l * costheta - w * sintheta, y + sign * (l * sintheta + w * costheta));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    drawStrand(ctx, x, y, angle) {
        ctx.save();
        
        if (this.uo === 'O') {
            ctx.fillStyle = this.diagram.hc_colors[this.hc] || this.diagram.over_color;
            ctx.globalCompositeOperation = 'source-over';
        } else {
            ctx.fillStyle = this.diagram.hc_colors[this.hc] || this.diagram.under_color;
            ctx.globalCompositeOperation = 'destination-over';
        }
        
        ctx.lineWidth = 1;
        ctx.translate(x, y);
        ctx.rotate(angle);

        const halfDist = this.diagram.part_dist * 0.5;
        const halfWidth = this.diagram.strand_width * 0.5;

        if (this.uo === 'O') {
            ctx.fillRect(-halfDist - 0.5, -halfWidth, this.diagram.part_dist + 1, this.diagram.strand_width);
        }

        ctx.beginPath();
        ctx.moveTo(-halfDist, -halfWidth);
        ctx.lineTo(halfDist, -halfWidth);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-halfDist, halfWidth);
        ctx.lineTo(halfDist, halfWidth);
        ctx.stroke();

        if (this.uo === 'U') {
            ctx.fillRect(-halfDist - 0.5, -halfWidth, this.diagram.part_dist + 1, this.diagram.strand_width);
        }

        ctx.restore();
    }

    draw(ctx) {
        const x = this.x;
        const y = this.y;

        switch(this.type) {
            case 'up':
                this.drawStrand(ctx, x, y, this.diagram.angle);
                if (x < 0) {
                    this.drawStrand(ctx, x + this.diagram.width, y, this.diagram.angle);
                } else if (x > this.diagram.width) {
                    this.drawStrand(ctx, x - this.diagram.width, y, this.diagram.angle);
                }
                break;
            
            case 'down':
                this.drawStrand(ctx, x, y, -this.diagram.angle);
                if (x < 0) {
                    this.drawStrand(ctx, x + this.diagram.width, y, -this.diagram.angle);
                } else if (x > this.diagram.width) {
                    this.drawStrand(ctx, x - this.diagram.width, y, -this.diagram.angle);
                }
                break;
            
            case 'right':
                this.drawStrand(ctx, x, y, Math.PI / 2 + this.diagram.angle);
                if (y > 0) {
                    this.drawStrand(ctx, x, y - this.diagram.height, Math.PI / 2 + this.diagram.angle);
                } else if (y < -this.diagram.height) {
                    this.drawStrand(ctx, x, y + this.diagram.height, Math.PI / 2 + this.diagram.angle);
                }
                break;
            
            case 'left':
                this.drawStrand(ctx, x, y, Math.PI / 2 - this.diagram.angle);
                if (y > 0) {
                    this.drawStrand(ctx, x, y - this.diagram.height, Math.PI / 2 - this.diagram.angle);
                } else if (y < -this.diagram.height) {
                    this.drawStrand(ctx, x, y + this.diagram.height, Math.PI / 2 - this.diagram.angle);
                }
                break;
            
            case 'top_miter':
                this.draw_miter(ctx, x, y, false);
                if (x < 0) {
                    this.draw_miter(ctx, x + this.diagram.width, y, false);
                } else if (x > this.diagram.width) {
                    this.draw_miter(ctx, x - this.diagram.width, y, false);
                }
                break;
            
            case 'bottom_miter':
                this.draw_miter(ctx, x, y, true);
                if (x < 0) {
                    this.draw_miter(ctx, x + this.diagram.width, y, true);
                } else if (x > this.diagram.width) {
                    this.draw_miter(ctx, x - this.diagram.width, y, true);
                }
                break;
            
            case 'right_miter':
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(-Math.PI / 2);
                this.draw_miter(ctx, 0, 0, false);
                ctx.restore();
                
                if (y > 0) {
                    ctx.save();
                    ctx.translate(x, y - this.diagram.height);
                    ctx.rotate(-Math.PI / 2);
                    this.draw_miter(ctx, 0, 0, false);
                    ctx.restore();
                } else if (y < -this.diagram.height) {
                    ctx.save();
                    ctx.translate(x, y + this.diagram.height);
                    ctx.rotate(-Math.PI / 2);
                    this.draw_miter(ctx, 0, 0, false);
                    ctx.restore();
                }
                break;
            
            case 'left_miter':
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(-Math.PI / 2);
                this.draw_miter(ctx, 0, 0, true);
                ctx.restore();
                
                if (y > 0) {
                    ctx.save();
                    ctx.translate(x, y - this.diagram.height);
                    ctx.rotate(-Math.PI / 2);
                    this.draw_miter(ctx, 0, 0, true);
                    ctx.restore();
                } else if (y < -this.diagram.height) {
                    ctx.save();
                    ctx.translate(x, y + this.diagram.height);
                    ctx.rotate(-Math.PI / 2);
                    this.draw_miter(ctx, 0, 0, true);
                    ctx.restore();
                }
                break;
        }
    }
}

// KnotDiagram class
class KnotDiagram {
    constructor(opts) {
        Object.assign(this, opts);
        this.calc_knot();
    }

    update_opts(opts) {
        Object.assign(this, opts);
        this.calc_knot();
    }

    calc_knot() {
        if (this.orient === 'vertical') {
            this.bight_dist = this.width / this.knot.bights;
        } else {
            this.bight_dist = this.height / this.knot.bights;
        }

        const to_pin = this.knot.half_cycles[0].to_pin + 
                      Math.floor(this.knot.n / 2) * this.knot.bights;
        const adj = (to_pin - 1 + 0.5 * (this.knot.parts % 2)) * this.bight_dist;

        const hyp = this.orient === 'vertical'
            ? Math.sqrt(adj * adj + this.height * this.height)
            : Math.sqrt(adj * adj + this.width * this.width);

        this.part_dist = hyp / this.knot.parts;
        this.angle = Math.acos(adj / hyp);

        if (this.orient === 'vertical') {
            this.dx = this.part_dist * Math.cos(this.angle);
            this.dy = this.part_dist * Math.sin(this.angle);
            this.absolute_height = this.height + this.strand_width / Math.cos(this.angle) + 40;
            this.absolute_width = this.width;
        } else {
            this.dx = this.part_dist * Math.sin(this.angle);
            this.dy = -this.part_dist * Math.cos(this.angle);
            this.absolute_width = this.width + this.strand_width / Math.cos(this.angle) + 40;
            this.absolute_height = this.height;
        }

        this.half_cycles = [];
        let startx = 0;
        let starty = 0;

        for (let i = 0; i < this.knot.half_cycles.length; i++) {
            this.half_cycles[i] = [];
            
            for (let j = 0; j < this.knot.parts - 1; j++) {
                let over;
                if (i % 2) {
                    over = (this.knot.sobre && this.knot.coding[this.knot.coding.length - 1 - j] === '\\') ||
                           (!this.knot.sobre && this.knot.coding[this.knot.coding.length - 1 - j] === '/');
                } else {
                    over = (this.knot.sobre && this.knot.coding[j] === '\\') ||
                           (!this.knot.sobre && this.knot.coding[j] === '/');
                }
                if (i % 2) over = !over;

                let x, y, type;
                if (this.orient === 'vertical') {
                    x = (startx + (j + 1) * this.dx) % this.width;
                    y = starty + ((i % 2) ? -1 : 1) * (j + 1) * this.dy;
                    type = (i % 2) ? 'down' : 'up';
                } else {
                    x = startx + ((i % 2) ? -1 : 1) * (j + 1) * this.dx;
                    y = (starty + (j + 1) * this.dy) % this.height;
                    type = (i % 2) ? 'left' : 'right';
                }

                this.half_cycles[i].push(new KnotPiece({
                    diagram: this,
                    x, y, type,
                    uo: over ? 'O' : 'U',
                    hc: i
                }));
            }

            let type;
            if (this.orient === 'vertical') {
                startx = (startx + this.knot.parts * this.dx) % this.width;
                starty = starty + ((i % 2) ? -1 : 1) * this.knot.parts * this.dy;
                type = (i % 2) ? 'bottom_miter' : 'top_miter';
            } else {
                startx = startx + ((i % 2) ? -1 : 1) * this.knot.parts * this.dx;
                starty = (starty + this.knot.parts * this.dy) % this.height;
                type = (i % 2) ? 'left_miter' : 'right_miter';
            }

            this.half_cycles[i].push(new KnotPiece({
                diagram: this,
                x: startx,
                y: starty,
                type,
                uo: 'U',
                hc: i
            }));
        }
    }

    set_transform(ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        
        if (this.swap_bight_order) {
            ctx.scale(1, -1);
            if (this.orient === 'vertical') {
                ctx.translate(0, -this.height - (this.strand_width * 0.5 / Math.cos(this.angle) + 20));
            } else {
                ctx.translate(this.strand_width * 0.5 / Math.cos(this.angle) + 20, 0);
            }
        } else {
            if (this.orient === 'vertical') {
                ctx.scale(-1, -1);
                ctx.translate(-this.absolute_width, -this.height - (this.strand_width * 0.5 / Math.cos(this.angle) + 20));
            } else {
                ctx.scale(1, 1);
                ctx.translate(this.strand_width * 0.5 / Math.cos(this.angle) + 20, this.absolute_height);
            }
        }
    }

    clear(ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
    }

    draw(ctx) {
        for (let i = 0; i < this.half_cycles.length; i++) {
            for (let j = 0; j < this.half_cycles[i].length; j++) {
                this.half_cycles[i][j].draw(ctx);
            }
        }
    }

    draw_hc(ctx, hc_num) {
        for (let i = 0; i <= hc_num && i < this.half_cycles.length; i++) {
            for (let j = 0; j < this.half_cycles[i].length; j++) {
                this.half_cycles[i][j].draw(ctx);
            }
        }
    }
}

// KnotUI class
class KnotUI {
    constructor() {
       this.default_params = {
    parts: 11,
    bights: 7,
    coding: '\\/',
    sobre: false,
    width: 500,
    height: 400,
    strand_width: 10,
    over_color: '#82df76',
    miter_color: '#7acf6f',
    under_color: '#62aa59',
    orient: 'vertical',
    swap_bight_order: false,
    show_colors: false,
    hc_palette_mode: "none",
    hc_start_color: "#fbff00",
    hc_end_color: "#0000ff"
};


        this.directions = {
            vertical: ['bottom', 'top'],
            horizontal: ['left', 'right']
        };

        this.elements = {};
        this.error = null;
        
        this.init();
    }

    interpolateColor(c1, c2, factor) {
    const parseHex = c => c.match(/\w\w/g).map(x => parseInt(x, 16));
    const [r1,g1,b1] = parseHex(c1);
    const [r2,g2,b2] = parseHex(c2);
    const r = Math.round(r1 + (r2 - r1) * factor);
    const g = Math.round(g1 + (g2 - g1) * factor);
    const b = Math.round(b1 + (b2 - b1) * factor);
    return `rgb(${r},${g},${b})`;
}

randomDistinctColor(i) {
    const hue = (i * 137.508) % 360; // golden angle
    return `hsl(${hue}, 70%, 50%)`;
}
generatePalette(numCycles, mode, startColor, endColor) {
    if (mode === "none") return [];

    const colors = [];

    if (mode === "gradient") {
        for (let i = 0; i < numCycles; i++) {
            colors.push(this.interpolateColor(startColor, endColor, i/(numCycles-1)));
        }
    } else if (mode === "alternating") {
        for (let i = 0; i < numCycles; i++) {
            colors.push(i % 2 === 0 ? startColor : endColor);
        }
    } else if (mode === "step") {
        for (let i = 0; i < numCycles; i++) {
            colors.push(this.interpolateColor(startColor, endColor, i/numCycles));
        }
    } else if (mode === "distinct") {
        for (let i = 0; i < numCycles; i++) {
            colors.push(this.randomDistinctColor(i));
        }
    } else if (mode === "rainbow") {
        for (let i = 0; i < numCycles; i++) {
            const hue = (i * 360 / numCycles) % 360;
            colors.push(`hsl(${hue}, 80%, 50%)`);
        }
    } else if (mode === "warm") {
        for (let i = 0; i < numCycles; i++) {
            const hue = 20 + (i * 30) % 60; // reds/oranges/yellows
            colors.push(`hsl(${hue}, 80%, 50%)`);
        }
    } else if (mode === "cool") {
        for (let i = 0; i < numCycles; i++) {
            const hue = 180 + (i * 40) % 120; // blues/greens
            colors.push(`hsl(${hue}, 80%, 50%)`);
        }
    } else if (mode === "random") {
        for (let i = 0; i < numCycles; i++) {
            const hue = Math.floor(Math.random() * 360);
            colors.push(`hsl(${hue}, 80%, 50%)`);
        }
    } else if (mode === "triadic") {
        const hues = [0, 120, 240];
        for (let i = 0; i < numCycles; i++) {
            colors.push(`hsl(${hues[i % 3]}, 80%, 50%)`);
        }
    } else if (mode === "mono") {
        const [r,g,b] = startColor.match(/\w\w/g).map(x => parseInt(x,16));
        for (let i = 0; i < numCycles; i++) {
            const factor = i / (numCycles - 1);
            const rr = Math.round(r * (1-factor) + 255*factor);
            const gg = Math.round(g * (1-factor) + 255*factor);
            const bb = Math.round(b * (1-factor) + 255*factor);
            colors.push(`rgb(${rr},${gg},${bb})`);
        }
    }

    return colors;
}


updatePalettePreview() {
    const mode = document.getElementById("hc_palette_mode").value;
    const startColor = document.getElementById("hc_start_color").value;
    const endColor   = document.getElementById("hc_end_color").value;
    const canvas = document.getElementById("palette_preview");
    const ctx = canvas.getContext("2d");

    const colors = this.generatePalette(20, mode, startColor, endColor);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (colors.length === 0) return;

    const step = canvas.width / colors.length;
    for (let i = 0; i < colors.length; i++) {
        ctx.fillStyle = colors[i];
        ctx.fillRect(i * step, 0, step, canvas.height);
    }
}

    parseQueryString() {
        const params = {};
        const search = window.location.search.substring(1);
        if (!search) return params;
        
        const pairs = search.split('&');
        for (let pair of pairs) {
            const [key, value] = pair.split('=').map(decodeURIComponent);
            const num = parseFloat(value);
            if (!isNaN(num)) {
                params[key] = num;
            } else if (value === 'true') {
                params[key] = true;
            } else if (value === 'false') {
                params[key] = false;
            } else {
                params[key] = value;
            }
        }
        return params;
    }

    init() {
        const qry_params = this.parseQueryString();
        this.params = { ...this.default_params, ...qry_params };
        
        try {
            this.knot = new Knot(
                this.params.parts,
                this.params.bights,
                this.params.sobre,
                this.params.coding
            );
        } catch (err) {
            this.error = err.message;
        }

        if (!this.error) {
            document.title = `Turks Heads - ${this.knot.parts}x${this.knot.bights} ${this.knot.coding_part}`;
        }

   let hc_colors = [];

// Palette mode takes precedence
const modeInit = document.getElementById("hc_palette_mode")?.value || "none";
if (modeInit !== "none") {
    const startColorInit = document.getElementById("hc_start_color")?.value || "#ff0000";
    const endColorInit   = document.getElementById("hc_end_color")?.value || "#0000ff";
    hc_colors = this.generatePalette(this.knot.half_cycles.length, modeInit, startColorInit, endColorInit);
} else {
    // fallback: manual params from URL (old behavior)
    for (let key in this.params) {
        const match = key.match(/hc(\d+)_color/);
        if (match) {
            const hc_num = parseInt(match[1]);
            hc_colors[hc_num - 1] = this.params[key];
        }
    }
}


        if (!this.error) {
            this.diagram = new KnotDiagram({
                knot: this.knot,
                width: this.params.width,
                height: this.params.height,
                under_color: this.params.under_color,
                over_color: this.params.over_color,
                miter_color: this.params.miter_color,
                strand_width: this.params.strand_width,
                orient: this.params.orient,
                swap_bight_order: this.params.swap_bight_order,
                hc_colors
            });
        }

        this.init_elements();
        this.connect_events();

        if (!this.error) {
            this.update_half_cycles();
            this.update_diagram();
        }
    }

    init_elements() {
        const $ = id => document.getElementById(id);
        
        this.elements = {
            parts: $('parts'),
            bights: $('bights'),
            coding: $('coding'),
            sobre: $('sobre'),
            width: $('width'),
            height: $('height'),
            strand_width: $('strand_width'),
            over_color: $('over_color'),
            under_color: $('under_color'),
            miter_color: $('miter_color'),
            orient: $('orient'),
            swap_bight_order: $('swap_bight_order'),
            half_cycle: $('half_cycle'),
            from_pin: $('from_pin'),
            to_pin: $('to_pin'),
            run_list: $('run_list'),
            next: $('next'),
            prev: $('prev'),
            generate: $('generate'),
            half_cycles: $('half_cycles'),
            canvas: $('knot_diagram'),
            error: $('error'),
            toggle_show_colors: $('toggle_show_colors'),
            clear_colors: $('clear_colors'),
            half_cycle_color_panel: $('half_cycle_color_panel')
        };

        this.elements.parts.value = this.params.parts;
        this.elements.bights.value = this.params.bights;
        this.elements.coding.value = this.params.coding;
        this.elements.sobre.checked = this.params.sobre;
        this.elements.width.value = this.params.width;
        this.elements.height.value = this.params.height;
        this.elements.strand_width.value = this.params.strand_width;
        this.elements.over_color.value = this.params.over_color;
        this.elements.under_color.value = this.params.under_color;
        this.elements.miter_color.value = this.params.miter_color;
        this.elements.orient.value = this.params.orient;
        this.elements.swap_bight_order.checked = this.params.swap_bight_order;
// Palette controls
const paletteModeEl = document.getElementById("hc_palette_mode");
const startColorEl  = document.getElementById("hc_start_color");
const endColorEl    = document.getElementById("hc_end_color");

if (paletteModeEl) paletteModeEl.value = this.params.hc_palette_mode || "none";
if (startColorEl)  startColorEl.value  = this.params.hc_start_color || "#ff0000";
if (endColorEl)    endColorEl.value    = this.params.hc_end_color || "#0000ff";
this.updatePalettePreview();

       

        if (!this.error) {
            this.elements.half_cycle.value = this.knot.half_cycles.length;
            
            const dir = (this.knot.half_cycles.length + 1) % 2;
            const hc = this.knot.half_cycles[this.knot.half_cycles.length - 1];
            
            this.elements.from_pin.textContent = 
                `${this.directions[this.diagram.orient][dir]} pin ${hc.from_pin}`;
            this.elements.to_pin.textContent = 
                `${this.directions[this.diagram.orient][1 - dir]} pin ${hc.to_pin}`;
            this.elements.run_list.textContent = hc.run_list_str();

            this.elements.half_cycle_colors = [];
           
        }

        if (this.error) {
            this.elements.error.textContent = this.error;
        }
    }

    connect_events() {
        const textInputs = [
            'parts', 'bights', 'coding', 'width', 'height', 
            'strand_width', 'over_color', 'under_color', 'miter_color'
        ];

        textInputs.forEach(id => {
            this.elements[id].addEventListener('keydown', e => {
                if (e.key === 'Enter') this.update_url();
            });
        });

        if (this.elements.half_cycle_colors) {
            this.elements.half_cycle_colors.forEach(input => {
                input.addEventListener('keydown', e => {
                    if (e.key === 'Enter') this.update_url();
                });
            });
        }
        ["hc_palette_mode","hc_start_color","hc_end_color"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", () => this.updatePalettePreview());
});

     

        this.elements.next.addEventListener('click', () => {
            const current = parseInt(this.elements.half_cycle.value);
            this.elements.half_cycle.value = (current % this.knot.half_cycles.length) + 1;
            this.update_half_cycle();
        });

        this.elements.prev.addEventListener('click', () => {
            const current = parseInt(this.elements.half_cycle.value);
            this.elements.half_cycle.value = 
                ((current - 2 + this.knot.half_cycles.length) % this.knot.half_cycles.length) + 1;
            this.update_half_cycle();
        });

        this.elements.half_cycle.addEventListener('keydown', e => {
            if (e.key === 'Enter') this.update_half_cycle();
        });

        this.elements.generate.addEventListener('click', () => {
            this.update_url();
        });
    }

    update_params() {
        const params = { ...this.parseQueryString() };
        params.show_colors = this.show_colors;
        params.width = parseInt(this.elements.width.value);
        params.height = parseInt(this.elements.height.value);
        params.parts = parseInt(this.elements.parts.value);
        params.bights = parseInt(this.elements.bights.value);
        params.coding = this.elements.coding.value.replace(/[^\\/]/g, '');
        params.sobre = this.elements.sobre.checked;
        params.over_color = this.elements.over_color.value;
        params.under_color = this.elements.under_color.value;
        params.miter_color = this.elements.miter_color.value;
        params.strand_width = parseInt(this.elements.strand_width.value);
        params.orient = this.elements.orient.value;
        params.swap_bight_order = this.elements.swap_bight_order.checked;
        params.hc_palette_mode = document.getElementById("hc_palette_mode")?.value || "none";
        params.hc_start_color  = document.getElementById("hc_start_color")?.value || "#ff0000";
        params.hc_end_color    = document.getElementById("hc_end_color")?.value || "#0000ff";

        if (this.elements.half_cycle_colors) {
            for (let i = 0; i < this.elements.half_cycle_colors.length; i++) {
                const color_key = `hc${i + 1}_color`;
                if (this.elements.half_cycle_colors[i].value) {
                    params[color_key] = this.elements.half_cycle_colors[i].value;
                } else if (params[color_key]) {
                    delete params[color_key];
                }
            }
        }

        for (let key in params) {
            if (params[key] === this.default_params[key]) {
                delete params[key];
            }
        }

        return params;
    }

   update_url() {
    const params = this.update_params();
    const queryStr = Object.entries(params)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&');

    // Update the browser URL bar without reload
    history.replaceState(null, '', '?' + queryStr);

    // Update diagram with new settings
    this.params = params;
    this.update_diagram();
}

    update_half_cycle() {
        const hc_num = parseInt(this.elements.half_cycle.value);
        const dir = (hc_num + 1) % 2;
        const hc = this.knot.half_cycles[hc_num - 1];

        this.elements.from_pin.textContent = 
            `${this.directions[this.diagram.orient][dir]} pin ${hc.from_pin}`;
        this.elements.to_pin.textContent = 
            `${this.directions[this.diagram.orient][1 - dir]} pin ${hc.to_pin}`;
        this.elements.run_list.textContent = hc.run_list_str();

        const ctx = this.elements.canvas.getContext('2d');
        this.diagram.clear(ctx);
        ctx.save();
        this.diagram.set_transform(ctx);
        this.diagram.draw_hc(ctx, hc_num - 1);
        ctx.restore();
    }

    update_half_cycles() {
        this.elements.half_cycles.innerHTML = '';
        let dir = 0;
        
        this.knot.half_cycles.forEach(hc => {
            const div = document.createElement('div');
            div.className = 'step';
            
            const str = `from ${this.directions[this.diagram.orient][dir]} pin ${hc.from_pin} ` +
                       (hc.run_list.length === 0 ? '' : (hc.run_list_str() + ' ')) +
                       `to ${this.directions[this.diagram.orient][1 - dir]} pin ${hc.to_pin}`;
            
            div.textContent = str;
            this.elements.half_cycles.appendChild(div);
            dir = 1 - dir;
        });
    }

    update_diagram() {
    try {
        const width = parseInt(this.elements.width.value);
        const height = parseInt(this.elements.height.value);
        const strand_width = parseInt(this.elements.strand_width.value);

     let hc_colors = [];
const mode = document.getElementById("hc_palette_mode")?.value || "none";
if (mode !== "none") {
    const startColor = document.getElementById("hc_start_color")?.value || "#ff0000";
    const endColor   = document.getElementById("hc_end_color")?.value || "#0000ff";
    hc_colors = this.generatePalette(this.knot.half_cycles.length, mode, startColor, endColor);
}


        this.diagram.update_opts({
            width,
            height,
            strand_width,
            over_color: this.elements.over_color.value,
            under_color: this.elements.under_color.value,
            miter_color: this.elements.miter_color.value,
            orient: this.elements.orient.value,
            swap_bight_order: this.elements.swap_bight_order.checked,
            hc_colors // ✅ inject the updated palette (or empty if none)
        });

        this.elements.canvas.width = this.diagram.absolute_width;
        this.elements.canvas.height = this.diagram.absolute_height;
        this.draw_knot();
    } catch (err) {
        console.error('Error updating diagram:', err);
    }
}


    draw_knot() {
        const ctx = this.elements.canvas.getContext('2d');
        this.diagram.clear(ctx);
        ctx.save();
        this.diagram.set_transform(ctx);
        this.diagram.draw(ctx);
        ctx.restore();
    }
}

// Initialize on page load
let knot_ui;
window.addEventListener('DOMContentLoaded', () => {
    try {
        knot_ui = new KnotUI();
    } catch (err) {
        console.error('Error initializing app:', err);
        document.getElementById('error').textContent = 'Error: ' + err.message;
    }
});
