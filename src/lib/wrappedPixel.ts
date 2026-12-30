import type { WrappedStats } from "./wrapped";
const glyph: Record<string, string> = {
    "A": "0eee0 ee0ee ee0ee eeeee ee0ee ee0ee ee0ee",
    "0": "0eee0 e00ee e00ee e00ee e00ee e00ee 0eee0",
    "1": "00e00 0ee00 eee00 0ee00 0ee00 0ee00 eeee0",
    "2": "eeee0 000ee 000ee 0eee0 ee000 ee000 eeeee",
    "3": "eeee0 000ee 000ee 0eee0 000ee 000ee eeee0",
    "4": "e00ee e00ee e00ee eeeee 000ee 000ee 000ee",
    "5": "eeeee ee000 ee000 eeee0 000ee 000ee eeee0",
    "6": "0eeee ee000 ee000 eeee0 ee0ee ee0ee 0eee0",
    "7": "eeeee 000ee 00ee0 00ee0 0ee00 0ee00 0ee00",
    "8": "0eee0 ee0ee ee0ee 0eee0 ee0ee ee0ee 0eee0",
    "9": "0eee0 ee0ee ee0ee 0eeee 000ee 000ee eeee0",
    "H": "ee0ee ee0ee ee0ee eeeee ee0ee ee0ee ee0ee",
    "D": "eeee0 ee0ee ee0ee ee0ee ee0ee ee0ee eeee0",
    "I": "eeee 0ee0 0ee0 0ee0 0ee0 0ee0 eeee",
    "E": "eeeee ee000 ee000 eeee0 ee000 ee000 eeeee",
    "S": "0eeee ee000 ee000 0eee0 000ee 000ee eeee0",
    "%": "ee00e ee00e 000e0 00e00 0e000 e00ee e00ee",
    ":": "00 ee ee 00 ee ee 00",
    ".": "00 00 00 00 00 ee ee",
    " ": "0 0 0 0 0 0 0"
};
export function word(c: HTMLCanvasElement, value: string) {
    const ctx = c.getContext("2d");
    if (!ctx)
        return;
    c.width = [...value].reduce((w, ch) => w + glyph[ch].split(" ")[0].length + 1, 0) * 3;
    c.height = 26;
    for (const [dx, dy, color] of [[2, 4, "#291436"], [1, 3, "#9b4865"], [0, 2, "#ee8350"], [0, 0, "#ffdd83"]] as const) {
        let x = 0;
        for (const ch of value) {
            const rows = glyph[ch].split(" ");
            rows.forEach((row, y) => [...row].forEach((v, i) => { if (v === "e") {
                ctx.fillStyle = !dy && y < 2 ? "#fff5ce" : color;
                ctx.fillRect(x + dx + 3 * i, dy + 3 * y, 3, 3);
            } }));
            x += 3 * (rows[0].length + 1);
        }
    }
}
export function drawPixel(ctx: CanvasRenderingContext2D, s: WrappedStats, slide: number, frame: number) {
    const monthly = s.months;
    function rect(x: number, y: number, w: number, h: number, c: string) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
    function disc(x: number, y: number, r: number, c: string) { for (let i = -r; i <= r; i++) {
        const l = Math.floor(Math.sqrt(r * r - i * i));
        rect(x - l, y + i, 2 * l + 1, 1, c);
    } }
    const night = "#160f31", deep = "#261742", mid = "#493165", light = "#896092", cream = "#ffe4a8", mint = "#69f8c5";
    function sprite(x: number, y: number, rows: string[], colors: Record<string, string>, scale = 1) { rows.forEach((row, i) => [...row].forEach((ch, j) => { if (colors[ch])
        rect(x + j * scale, y + i * scale, scale, scale, colors[ch]); })); }
    const palette = { a: night, b: deep, c: mid, d: light, e: "#ed9274", f: cream, g: "#a55062", h: "#ffbb72", i: "#24988d", j: "#4cc5a1", k: mint, l: "#f56982" };
    function drawMonitor(n: number, t: number) {
        ctx.save();
        ctx.translate(237, 104);
        const pink = "#ff8a96", dark = "#132d46", green = "#25968d";
        function line(x: number, y: number, a: number, b: number, color: string, w = 1) {
            const steps = Math.max(1, Math.abs(a - x), Math.abs(b - y));
            for (let i = 0; i <= steps; i++)
                rect(x + (a - x) * i / steps, y + (b - y) * i / steps, w, w, color);
        }
        function number(value: string, y: number, color: string, scale = 1) {
            let x = -Math.floor((value.length * 6 - 1) * scale / 2);
            for (const ch of value) {
                glyph[ch].split(" ").forEach((row, j) => [...row].forEach((v, k) => { if (v === "e")
                    rect(x + k * scale, y + j * scale, scale, scale, color); }));
                x += 6 * scale;
            }
        }
        function sparkle(x: number, y: number) {
            const r = t % 10 < 5 ? 2 : 1;
            rect(x - r, y, r * 2 + 1, 1, cream);
            rect(x, y - r, 1, 2 * r + 1, cream);
        }
        if (!s.count && [2, 3, 4, 5, 9].includes(n)) {
            rect(-5, 0, 11, 2, cream);
            ctx.restore();
            return;
        }
        switch (n) {
            case 0:
                rect(-17, -11, 35, 24, mint);
                rect(-15, -4, 31, 15, dark);
                for (const x of [-11, 9])
                    rect(x, -14, 3, 7, cream);
                number(String(s.year), 0, cream);
                break;
            case 1: {
                let sum = 0, x = -19, y = 13;
                rect(-19, 13, 39, 1, green);
                rect(-19, -13, 1, 26, green);
                monthly.forEach((v, i) => {
                    sum += v;
                    const a = -18 + (i + 1) * 3, b = 12 - Math.round(24 * sum / Math.max(1, s.total));
                    line(x, y, a, b, mint, 2);
                    rect(a, b + 2, 1, Math.max(0, 11 - b), green);
                    x = a;
                    y = b;
                });
                sparkle(x, y);
                break;
            }
            case 2:
                for (let y = -14; y <= 14; y++)
                    for (let x = -14; x <= 14; x++) {
                        const r = x * x + y * y;
                        if (r <= 196 && r >= 65)
                            rect(x, y, 1, 1, (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI) < 2 * Math.PI * s.office / s.count ? mint : cream);
                    }
                number(String(Math.round(100 * s.office / s.count)), -3, mint);
                break;
            case 3: {
                const [hour, minute] = s.earliest.split(":").map(Number);
                const a = (hour + minute / 60) * Math.PI / 6, b = minute * Math.PI / 30;
                disc(0, 0, 14, cream);
                disc(0, 0, 12, dark);
                for (let i = 0; i < 12; i++)
                    rect(11 * Math.cos(i * Math.PI / 6), 11 * Math.sin(i * Math.PI / 6), 1, 1, cream);
                line(0, 0, Math.round(7 * Math.sin(a)), -Math.round(7 * Math.cos(a)), mint, 2);
                line(0, 0, Math.round(10 * Math.sin(b)), -Math.round(10 * Math.cos(b)), cream, 2);
                disc(0, 0, 1, pink);
                sparkle(17, -10);
                break;
            }
            case 4:
                s.early.forEach((v, i) => {
                    const x = -19 + i * 8, h = Math.round(v * 20 / Math.max(1, ...s.early));
                    if (h)
                        rect(x, 10 - h, 6, h, i === s.earlyDay ? cream : mint);
                    rect(x, 11, 6, 2, green);
                });
                if (s.earlyCount)
                    sparkle(-16 + s.earlyDay * 8, -13);
                break;
            case 5:
                rect(-19, -13, 39, 16, mint);
                rect(-17, -11, 35, 12, dark);
                number(s.usual, -9, cream);
                number(String(s.repetitions), 6, mint);
                for (const x of [-14, 12])
                    rect(x, 9, 3, 1, mint);
                break;
            case 6:
                monthly.forEach((v, i) => {
                    const h = Math.round(v * 22 / Math.max(1, ...monthly));
                    rect(-17 + i * 3, 13 - h, 2, h, i === s.busiest ? cream : mint);
                });
                if (s.total)
                    rect(-17 + s.busiest * 3, -14, 2, 3, cream);
                break;
            case 7:
                disc(0, -6, 8, cream);
                for (let i = 0; i < 4; i++)
                    for (let x = -20; x < 20; x++)
                        rect(x, 2 + i * 4 + Math.sin((x + t + i * 3) / 3), 1, 2, i % 2 ? green : mint);
                number(String(s.streak), -9, dark);
                break;
            case 8: {
                const percent = Math.max(0, Math.min(100, Math.round(s.flex / 15)));
                rect(-19, -12, 36, 14, mint);
                rect(-17, -10, 32, 10, dark);
                rect(17, -8, 3, 6, mint);
                for (let i = 0; i < Math.round(percent / 10); i++)
                    rect(-16 + i * 3, -9, 2, 8, cream);
                number(percent + "%", 6, mint);
                break;
            }
            case 9:
                number(Math.round(100 * s.repetitions / s.count) + "%", -11, cream);
                for (let i = 0; i < s.count; i++)
                    rect(-16 + i % 34, 0 + Math.floor(i / 34) * 2, 1, 1, i < s.repetitions ? cream : green);
                break;
            case 10:
                s.cells.forEach(cell => rect(Number(cell.date.slice(8)) - 16, Number(cell.date.slice(5, 7)) * 2 - 13, 1, 1, cell.worked ? mint : "#33657a"));
                break;
            case 11:
                sprite(-15, -14, ["..fffffffff..", "ffhhhhhhhhhff", "f.hfffffhhh.f", "f.hffffhhhh.f", ".ffhhhhhhhff.", "...fhhhhhf...", "....fhhhf....", ".....fff.....", "......h......", "......h......", "....fffff....", "...hhhhhhh...", "..ggggggggg.."], palette, 2);
                sparkle(-17, -7);
                sparkle(14, 3);
                sparkle(17, -11);
                break;
        }
        ctx.restore();
    }
    const t = frame, phase = slide === 3 || slide === 4 ? 1 : slide === 7 ? 2 : slide === 9 || slide === 11 ? 3 : 0;
    const skies = [["#201840", "#42356f", "#774986", "#c26694", "#fb8685", "#ffae72", "#ffe296"], ["#252350", "#3f5399", "#657ccc", "#a883ca", "#f19eae", "#ffd29a", "#fff2c4"], ["#1b577b", "#238fb0", "#36b5bc", "#70dbc2", "#ffe3a2", "#ffb76a", "#ff965c"], ["#121235", "#1c1954", "#24276b", "#39367f", "#50478f", "#7956a3", "#b774af"]][phase];
    for (let y = 0; y < 130; y++) {
        const f = Math.min(5.99, y / 16), k = Math.floor(f);
        rect(0, y, 320, 1, skies[k]);
        if (f - k > 0.5)
            for (let x = y % 2; x < 320; x += 2)
                rect(x, y, 1, 1, skies[k + 1]);
        if (f - k > 0.76)
            rect(0, y, 320, 1, skies[k + 1]);
    }
    for (let i = 0; i < 60; i++) {
        const x = i * 157 % 320, y = i * 31 % 53;
        if ((i + t) % 13 < 2) {
            rect(x - 1, y, 3, 1, cream);
            rect(x, y - 1, 1, 3, cream);
        }
        else
            rect(x, y, 1, 1, i % 3 ? light : cream);
    }
    const sun = phase === 3 ? 49 : 66;
    disc(190, sun, 23, phase === 3 ? "#ac92d7" : "#ffc477");
    disc(190, sun, 21, phase === 3 ? "#fce4f1" : "#fff1b0");
    for (let i = 0; i < 6; i++)
        rect(165, sun + 4 + i * 3, 50, 1, skies[4]);
    for (let i = 0; i < 9; i++) {
        const x = (i * 67 + Math.floor(t / 5)) % 380 - 38, y = 32 + (17 * i) % 44;
        for (let j = 0; j < 4; j++)
            rect(x + j * 5, y - j * 2, 37 - j * 8, 2, skies[3]);
        rect(x - 5, y + 2, 49, 1, skies[5]);
    }
    for (let layer = 0; layer < 3; layer++)
        for (let x = 0; x < 320; x += 2) {
            const y = 83 + layer * 11 + Math.round(5 * Math.sin(x / 11 + layer) + 4 * Math.cos(x / 23) + 2 * Math.sin(x / 5));
            rect(x, y, 2, 55, ["#965780", "#684478", "#422e68"][layer]);
        }
    for (let i = 0, x = 0; x < 320; i++) {
        const w = 7 + i * 17 % 11, y = 89 + i * 23 % 29;
        rect(x, y, w, 55, mid);
        rect(x, y, w, 1, "#da7885");
        rect(x + 2, y - 3, 4, 3, mid);
        if (i % 3 === 0) {
            rect(x + 3, y - 11, 1, 9, mid);
            rect(x + 3, y - 12, 1, 1, t % 8 < 4 ? "#ff808c" : cream);
        }
        for (let a = 2; a < w - 1; a += 4)
            for (let b = y + 4; b < 128; b += 5)
                rect(x + a, b, 2, 2, (a * b + i) % 7 < 3 ? "#ffb37d" : deep);
        x += w + 1;
    }
    for (const x of [133, 273, 310]) {
        rect(x, 0, 5, 138, deep);
        rect(x, 0, 1, 138, light);
    }
    rect(0, 125, 320, 19, deep);
    rect(0, 125, 320, 2, light);
    rect(0, 142, 320, 38, night);
    rect(0, 142, 320, 2, "#ec9379");
    rect(0, 144, 320, 10, "#985061");
    for (let i = 0; i < 38; i++)
        rect(i * 71 % 320, 144 + i * 17 % 10, 6 + i % 16, 1, i % 2 ? "#c86d67" : "#693b5a");
    // CRT, inset screen and keyboard
    rect(204, 140, 68, 6, deep);
    rect(227, 128, 22, 12, mid);
    rect(219, 138, 42, 5, night);
    rect(219, 138, 42, 2, light);
    rect(204, 81, 69, 52, night);
    rect(207, 78, 63, 58, night);
    rect(205, 81, 65, 49, light);
    rect(208, 79, 59, 53, "#bf7890");
    rect(207, 80, 59, 1, cream);
    rect(206, 82, 2, 46, "#ffb687");
    rect(267, 83, 4, 47, mid);
    rect(211, 84, 53, 40, deep);
    rect(213, 86, 49, 36, "#142d45");
    rect(216, 88, 43, 32, "#15505b");
    for (let y = 89; y < 120; y += 3)
        rect(216, y, 43, 1, "#194458");
    rect(214, 126, 17, 2, mid);
    rect(256, 126, 4, 2, mint);
    drawMonitor(slide, t);
    rect(206, 146, 62, 7, deep);
    rect(209, 144, 56, 6, "#dd92a0");
    for (let i = 0; i < 13; i++)
        rect(211 + i * 4, 145, 3, 3, mid);
    rect(227, 148, 19, 1, cream);
    // Plant and ceramic pot
    for (let i = 0; i < 9; i++) {
        const side = i % 2 ? 1 : -1;
        for (let j = 0; j < 18 + i * 2; j++) {
            const x = 291 + Math.round(side * j * (i % 4 + 1) / 7), y = 127 - j;
            const w = Math.floor(4 * Math.sin(j * Math.PI / (18 + i * 2)));
            rect(x - w, y, w * 2 + 1, 1, i % 2 ? "#126478" : "#238487");
            rect(x, y, w, 1, i % 3 ? "#5cce9d" : "#80e1ab");
        }
    }
    rect(281, 126, 21, 17, deep);
    rect(279, 124, 25, 5, "#ffbe80");
    rect(282, 129, 17, 12, "#dc746a");
    rect(295, 129, 5, 12, "#a74b66");
    rect(284, 130, 2, 9, cream);
    // Cat, tail and blinking eyes
    for (let i = 0; i < 19; i++) {
        const y = 136 + Math.round(4 * Math.sin(i / 5 + t / 6));
        rect(148 + i, y, 4, 5, night);
        rect(148 + i, y, 4, 1, light);
    }
    disc(169, 132, 12, night);
    rect(160, 134, 25, 9, night);
    sprite(161, 110, ["a........a", "aa......aa", "aca.aa.aca", "acaaaaaaca", "aaaaaaaaaa", "aaaaaaaaaa", "aaaaaaaaaa", "aaaaaaaaaa", ".aaaaaaaa.", "..aaaaaa..", "..aaffaa..", "..aaffaa..", "..aaaaaa..", "..aaaaaa..", "..ffaaaf.."], palette, 2);
    for (const x of [166, 175]) {
        rect(x, 121, 3, t % 29 < 2 ? 1 : 4, cream);
        rect(x + 1, 121, 1, 3, night);
    }
    rect(171, 126, 2, 1, "#f59694");
    rect(163, 141, 7, 2, cream);
    rect(175, 141, 6, 2, cream);
    rect(188, 129, 13, 14, deep);
    rect(188, 129, 12, 12, cream);
    rect(189, 131, 10, 2, "#682e48");
    rect(200, 132, 4, 6, cream);
    rect(200, 133, 2, 4, mid);
    rect(191, 136, 6, 3, "#ff7662");
    for (let i = 0; i < 14; i++)
        rect(194 + Math.sin((i + t) / 3) * 2, 127 - i, 2, 1, "#ffebc99a");
}
