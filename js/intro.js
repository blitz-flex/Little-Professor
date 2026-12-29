const DURATION = 10;
const SHORT_DURATION = 2;
const ranks = [
    { name: 'Beginner', color: '#54edbf', start: 0, first: 1.04, interval: .39, keys: '7+5=', answer: '12' },
    { name: 'Intermediate', color: '#ffc65c', start: 3.2, first: 3.44, interval: .31, keys: '6×4−3=', answer: '21' },
    { name: 'Professor', color: '#a8a0ff', start: 5.94, first: 6.18, interval: .266, keys: '8×7−9+2=', answer: '49' },
];
const keys = '789÷456×123−C0=+';
const clamp = v => Math.max(0, Math.min(1, v));
function ease(v) {
    const x = clamp(v);
    return x * x * (3 - 2 * x);
}
function land(v) {
    const x = clamp(v);
    return 1 - Math.cos(6 * x) * (1 - x) ** 3;
}

// Five-bit rows for the calculator's dot matrix.
const digits = {
    0: [14,17,19,21,25,17,14], 1: [4,12,4,4,4,4,14],
    2: [14,17,1,2,4,8,31], 3: [30,1,1,14,1,1,30],
    4: [2,6,10,18,31,2,2], 5: [31,16,30,1,1,17,14],
    6: [6,8,16,30,17,17,14], 7: [31,1,2,4,8,8,8],
    8: [14,17,17,14,17,17,14], 9: [14,17,17,15,1,2,12],
    '+': [0,4,4,31,4,4,0], '×': [0,17,10,4,10,17,0],
    '−': [0,0,0,31,0,0,0], '=': [0,0,31,0,31,0,0],
};

export function createIntroScene(ctx) {
    const tau = Math.PI * 2;
    function gradient(x, y, dx, dy, ...colors) {
        const g = ctx.createLinearGradient(x, y, dx, dy);
        colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
        return g;
    }
    function box(x, y, w, h, r, fill, stroke, weight = 1) {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
            ctx.lineWidth = weight;
            ctx.strokeStyle = stroke;
            ctx.stroke();
        }
    }
    function glow(x, y, radius, color, aspect = 1) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, aspect);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        g.addColorStop(0, color);
        g.addColorStop(1, color.slice(0, 7) + '00');
        ctx.fillStyle = g;
        ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
        ctx.restore();
    }
    function label(str, x, y, size, color, weight = 800) {
        ctx.font = weight + ' ' + size + 'px Outfit, sans-serif';
        ctx.fillStyle = color;
        ctx.fillText(str, x, y);
    }
    function backdrop(t, width, height, color) {
        const font = '÷+×−=';
        for (let i = 0; i < 55; i++) {
            const x = (i * .618 % 1 - .5) * width;
            const y = height * ((i * .241 + 1 - t * .014) % 1 - .5);
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(i + t * .17);
            label(font[i % 5], 0, 0, 16 + i % 6 * 4, '#a8bce811');
            ctx.restore();
        }
        glow(0, 0, 530, color + '12');
    }
    function heading(t, index, portrait) {
        const rank = ranks[index];
        const align = portrait ? 0 : -440;
        ctx.save();
        ctx.translate(align, portrait ? 200 : -65);
        ctx.textAlign = portrait ? 'center' : 'left';
        const lines = portrait ? ['Little Professor'] : ['Little', 'Professor'];
        lines.forEach((word, i) => {
            const enter = land((t - .15 - i * .14) / .96);
            ctx.save();
            ctx.globalAlpha *= clamp(enter);
            const y = i * 96 + (1 - enter) * 60;
            const ink = gradient(portrait ? -210 : 0, 0, portrait ? 208 : 424, 0, '#6df6cd', '#72ceff', '#a8a1ff');
            label(word, 0, y, portrait ? 60 : 102, i || portrait ? ink : '#f8fafc');
            ctx.restore();
        });
        ctx.translate(0, portrait ? 90 : 211);
        ctx.globalAlpha *= ease((t - .64) / .43);
        const next = ranks[index + 1]?.start ?? DURATION + 1;
        const transition = ease((t - rank.start) / .32) * ease((next - t) / .19);
        const complete = ease((t - rank.first - (rank.keys.length - 1) * rank.interval) / .22);
        const offset = portrait ? -155 : 0;
        for (let i = 0; i < 3; i++) {
            const x = offset + i * 106;
            const end = ranks[i + 1]?.start ?? 9.38;
            const value = clamp((t - ranks[i].start) / (end - ranks[i].start));
            box(x, 0, 98, 5, 3, '#ffffff1f');
            if (value > 0) box(x, 0, 98 * value, 5, 3, ranks[i].color);
        }
        ctx.textAlign = 'left';
        ctx.translate(offset, -29);
        ctx.globalAlpha *= transition;
        ctx.translate(0, 13 * (1 - transition));
        label('0' + (index + 1), 0, 0, 22, rank.color);
        label('/', 37, 0, 19, '#566679');
        label(rank.name, 61, 0, 23, '#d9e3ef', 600);
        if (complete) {
            ctx.translate(297, 0);
            ctx.scale(complete, complete);
            box(-12, -12, 24, 24, 12, rank.color);
            ctx.beginPath();
            ctx.moveTo(-5, 0);
            ctx.lineTo(-1, 4);
            ctx.lineTo(6, -4);
            ctx.strokeStyle = '#101827';
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        ctx.restore();
    }

    function readout(str, y, pitch, ink) {
        ctx.fillStyle = ink;
        for (let i = 0; i < str.length; i++) {
            const x = (i * 6 - str.length * 3 + .5) * pitch;
            digits[str[i]].forEach((bits, row) => {
                for (let col = 0; col < 5; col++) {
                    if (bits & (16 >> col)) {
                        ctx.fillRect(x + col * pitch, y + (row - 3.5) * pitch, pitch * .87, pitch * .87);
                    }
                }
            });
        }
    }

    function display(t, rank, count, solved) {
        box(-135, -187, 270, 104, 19, '#070e1a', '#7796ad');
        box(-128, -180, 256, 90, 13, gradient(-40,-180,0,-90,'#071922','#102e37'));
        glow(0, -134, 130, rank.color + '22', .37);
        const expression = rank.keys.slice(0, count);
        if (count > 0) {
            const pitch = Math.min(8, 224 / (rank.keys.length * 6 - 1));
            readout(expression, -135 - 23 * solved, pitch + (3 - pitch) * solved, rank.color);
        } else {
            box(-15, -121, 30, 5, 2, rank.color);
        }
        if (solved > 0) {
            readout(rank.answer, -121, 6.2 * solved, '#ffffff');
            glow(0, -124, 110, rank.color + '32', .4);
        }
        const shine = -215 + 430 * clamp((t - rank.start - .2) / .83);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-128, -180, 256, 90, 13);
        ctx.clip();
        ctx.fillStyle = gradient(shine-45,-150,shine+40,-120,'#ffffff00','#ffffff15','#ffffff00');
        ctx.fillRect(-128,-180,256,90);
        ctx.restore();
    }

    function key(i, t, active, color) {
        const row = Math.floor(i / 4);
        const col = i % 4;
        const ch = keys[i];
        const enter = land((t - .15 - .086 * row - .049 * col) / .67);
        const x = (col - 1.5) * 66;
        const y = row * 58 - 14;
        box(x-30, y-23, 61, 53, 14, '#09101d', '#51637e');
        if (!enter) return;
        const equals = ch === '=';
        const operator = col === 3;
        const palette = equals ? ['#a2ffe3','#41dbb1','#0b836f'] :
            operator ? ['#a8abff','#6969dd','#353991'] : ['#475972','#293852','#172038'];
        ctx.save();
        ctx.globalAlpha *= clamp(enter);
        ctx.translate(x + (1 - enter) * (x * .84 + 65), y - (1 - enter) * 173 + 6 * active);
        ctx.rotate((enter - 1) * .65);
        box(-28, -23, 56, 50 - 6 * active, 12, palette[2]);
        box(-28,-24,56,44,12,gradient(-8,-24,5,20,...palette.slice(0,2)), '#ecfaff65');
        if (active > 0) {
            ctx.save();
            ctx.globalAlpha *= active;
            glow(0, 0, 62, color + 'aa');
            box(-28, -24, 56, 44, 12, color, '#ffffff', 2);
            ctx.restore();
        }
        const ink = active > .45 || equals ? '#0c2333' : ch === 'C' ? '#ffb28e' : '#f6faff';
        label(ch, 0, -2, operator || equals ? 33 : 25, ink, 600);
        ctx.restore();
    }

    function cap(t) {
        if (t < 7.98) return;
        const drop = land((t - 7.98) / .91);
        ctx.save();
        ctx.translate(-27, -242 - 345 * (1 - drop));
        ctx.rotate(-.38 + .74 * (1 - drop));
        ctx.fillStyle = gradient(-93,0,93,0,'#131740','#5b62cf','#2d3179','#141e49');
        ctx.fill(new Path2D('M-93 -24 L-93 49 Q-3 13 93 49 L93 -24 Z'));
        const board = new Path2D('M-164 -18 L-5 -80 Q0 -82 5 -80 L164 -18 Q172 -15 164 -12 L5 44 Q0 46 -5 44 L-164 -12 Q-172 -15 -164 -18');
        ctx.translate(0, 8);
        ctx.fillStyle = '#272d79';
        ctx.fill(board);
        ctx.translate(0, -8);
        ctx.fillStyle = gradient(-50,-90,35,33,'#b4c4ff','#797ff7','#414bb8');
        ctx.fill(board);
        ctx.strokeStyle = '#cbcaff';
        ctx.lineWidth = 2;
        ctx.stroke(board);
        ctx.strokeStyle = '#ffd268';
        ctx.lineWidth = 5;
        ctx.stroke(new Path2D('M0 -18 L127 -1 L136 11'));
        box(-12,-25,24,12,6,'#ffdd8a');
        ctx.translate(136,11);
        ctx.rotate(.15 + .8 * Math.sin(10 * (t-8.38)) * Math.exp(-2 * Math.max(0,t-8.38)));
        box(-2,0,5,52,2,'#ffcd62');
        ctx.fillStyle = gradient(-12,0,12,0,'#f69c2a','#ffe18b','#ff9c19');
        ctx.fill(new Path2D('M-6 49 L-13 86 Q0 92 13 86 L6 49 Z'));
        box(-9,39,18,18,9,'#ffd36c','#fff4b5');
        ctx.restore();
    }

    function calculator(t, index) {
        const rank = ranks[index];
        const beat = (t - rank.first) / rank.interval;
        const count = Math.min(rank.keys.length, Math.max(0, Math.floor(beat) + 1));
        const elapsed = t - rank.first - (count - 1) * rank.interval;
        const press = count ? ease((elapsed+.032)/.075) * (1-ease((elapsed-.06)/.14)) : 0;
        const solved = count === rank.keys.length ? ease(elapsed/.21) : 0;
        const casing = gradient(-152,-195,140,192,'#7192aa','#334b67','#243452','#0e1b33');
        const rim = gradient(-155,0,155,0,'#263e55','#0d1625','#52768e','#1b2a41','#10162a');
        box(-161,-179,305,403,40,rim,'#51718a');
        box(-158,-188,305,403,40,'#101d35','#080d1a',3);
        box(-155,-196,305,403,40,rim,rank.color,2);
        box(-152,-202,304,404,38,casing,gradient(-165,-197,155,210,'#e0ffff','#6484ae','#334263','#7895bf'),2);
        box(-147,-197,294,394,34,'#10203827','#ebffff20');
        display(t, rank, count, solved);
        label('LP',-119,-61,16,'#d3e8f7');
        for (let i=0; i<3; i++) {
            const x = -98 + i * 16;
            box(x,-64,12,6,3,i <= index ? ranks[i].color : '#17273d');
        }
        for (let i=0; i<9; i++) {
            box(57+i*8,-67,4,12,2,'#132237','#7084a5');
        }
        for (let i=0; i<keys.length; i++) {
            key(i, t, keys[i] === rank.keys[count-1] ? press : 0, rank.color);
        }
        cap(t);
    }

    // Separate layers let the symbols move around the calculator as it tilts.
    function symbol(i, t) {
        const [x,y,size,angle,light,mid,dark] = [
            [-211,-142,.85,-.33,'#bcffe9','#3bd8ab','#127969'],
            [217,-75,.63,.26,'#ffe8af','#ffb044','#aa5715'],
            [-226,144,.63,.29,'#dae2ff','#9696ff','#4640b2'],
            [186,194,.91,-.3,'#caf5ff','#53caff','#2b66c1'],
        ][i];
        const enter = land((t-.3-.08*i)/1.15);
        if (!enter) return;
        ctx.save();
        ctx.translate(x * (1.8 - .8 * enter) + 12*Math.cos(i+t), y + 15*Math.sin(1.9*t+i));
        ctx.scale(size*enter,size*enter);
        ctx.rotate(angle + .15 * Math.sin(t+i) + (1-enter)*2 + (i===2 ? Math.PI/4 : 0));
        glow(0, 0, 95, mid+'33');
        for (let z=8;z>=0;z-=2) {
            ctx.save();
            ctx.translate(-z*.6,z);
            const ink = z ? dark : gradient(-12,-32,12,30,light,mid);
            box(-36,-10,72,20,6,ink);
            if (i===0 || i===2) box(-10,-36,20,72,6,ink);
            if (i===1) {
                box(-10,-36,20,20,10,ink);
                box(-10,16,20,20,10,ink);
            }
            ctx.restore();
        }
        ctx.restore();
    }

    function sparks(t, index) {
        const rank = ranks[index];
        const dt = t - rank.first - (rank.keys.length - 1) * rank.interval;
        if (dt < 0 || dt > 1.45) return;
        ctx.save();
        ctx.globalAlpha *= 1 - ease((dt-.32)/1.13);
        for (let i = 0; i < (index === 2 ? 78 : 26); i++) {
            const a = i * 2.4;
            const r = 110 + (130 + i%7 * 35) * (1 - Math.exp(-dt * 3.2));
            const x = r * Math.cos(a);
            const y = r * Math.sin(a) - 70 - 165 * dt + 227 * dt * dt;
            ctx.save();
            ctx.translate(x,y);
            ctx.rotate(a+dt*6);
            ctx.scale(Math.cos(tau*dt+a),1);
            box(-3, -6, 6, 12, 2, ranks[(i+index)%3].color);
            ctx.restore();
        }
        ctx.restore();
    }

    return function drawFrame(t, width, height, elapsed = t) {
        const index = t < ranks[1].start ? 0 : t < ranks[2].start ? 1 : 2;
        const portrait = width / height < 1.24;
        const scale = portrait ? Math.min(width / 600, height / 1060) : Math.min(width / 1160, height / 740);
        ctx.save();
        ctx.fillStyle = '#0c111d';
        ctx.fillRect(0, 0, width, height);
        ctx.translate(width/2, height/2);
        ctx.scale(scale,scale);
        ctx.lineJoin = ctx.lineCap = 'round';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = ease(elapsed/.32) * (1 - ease((t-9.54)/.46));
        backdrop(t,width/scale,height/scale,ranks[index].color);
        ctx.save();
        const final = ease((t - 7.97) / .53);
        const enter = land(t / 1.13);
        ctx.translate(portrait ? 0 : 252, (portrait ? -116 : 2) + final * 29);
        glow(0,0,394,'#3c60c24d');
        glow(10,260,200,'#00020ace',.148);
        symbol(0,t);
        symbol(1,t);
        sparks(t,index);
        ctx.save();
        ctx.translate(0,Math.sin(t*2.4)*8 + (1-enter)*228);
        ctx.rotate(.14 + Math.sin(t*1.28)*.074 + (1-enter)*.6 - final*.065);
        const zoom = (.65+.35*enter)*(1-.065*final);
        ctx.scale(zoom, zoom);
        calculator(t,index);
        ctx.restore();
        symbol(2,t);
        symbol(3,t);
        ctx.restore();
        heading(t,index,portrait);
        ctx.restore();
    };
}

export function animateIntro(canvas, onFinish, returning = false) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        onFinish();
        return () => {};
    }
    const draw = createIntroScene(ctx);
    // Replay the graduation finale at normal speed on return visits.
    const duration = returning ? SHORT_DURATION : DURATION;
    const started = performance.now();
    // A background tab can throttle animation frames. Keep the menu deadline independent.
    const deadline = window.setTimeout(finish, duration * 1000);
    let frame;

    function resize() {
        const density = Math.min(2, window.devicePixelRatio || 1, 1920 / canvas.clientWidth);
        canvas.width = Math.round(canvas.clientWidth * density);
        canvas.height = Math.round(canvas.clientHeight * density);
    }

    function finish() {
        window.clearTimeout(deadline);
        cancelAnimationFrame(frame);
        window.removeEventListener('resize', resize);
        onFinish();
    }

    function render(now) {
        const elapsed = Math.max(0, (now - started) / 1000);
        if (elapsed >= duration) {
            finish();
            return;
        }
        draw(DURATION - duration + elapsed, canvas.width, canvas.height, elapsed);
        frame = requestAnimationFrame(render);
    }

    resize();
    window.addEventListener('resize', resize);
    frame = requestAnimationFrame(render);
    return finish;
}
