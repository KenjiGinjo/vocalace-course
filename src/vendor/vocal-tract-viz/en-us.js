// src/en-us/data.ts
var e = [
	"p",
	"t",
	"tʃ",
	"k",
	"f",
	"θ",
	"s",
	"ʃ",
	"h"
], t = {
	vowels: [
		["iː", "see"],
		["ɪ", "sit"],
		["i", "city"],
		["e", "bed"],
		["æ", "cat"],
		["ɑː", "hot"],
		["ʊ", "book"],
		["uː", "food"],
		["u", "actual"],
		["ʌ", "cup"]
	],
	weak: [
		["ə", "about"],
		["ɝː", "bird"],
		["ɚ", "teacher"]
	],
	diph: [
		["eɪ", "day"],
		["aɪ", "my"],
		["ɔɪ", "boy"],
		["aʊ", "now"],
		["oʊ", "go"]
	],
	rvowels: [
		["ɑːr", "car"],
		["ɔːr", "more"],
		["ɪr", "here"],
		["er", "hair"],
		["ʊr", "sure"]
	],
	cons: [
		["p", "pen"],
		["b", "bag"],
		["t", "tea"],
		["d", "dog"],
		["tʃ", "cheese"],
		["dʒ", "jump"],
		["k", "key"],
		["ɡ", "girl"],
		["f", "fish"],
		["v", "van"],
		["θ", "think"],
		["ð", "this"],
		["s", "sun"],
		["z", "zoo"],
		["ʃ", "shoe"],
		["ʒ", "measure"],
		["m", "man"],
		["n", "nose"],
		["ŋ", "sing"],
		["h", "house"],
		["l", "leg"],
		["r", "red"],
		["w", "wine"],
		["j", "yes"]
	],
	flap: [["t̬", "water"], ["ɫ", "ball"]]
}, n = (e, t, n) => ({
	f: e,
	h: t,
	r: n
}), r = n(.5, .55, .2), i = (e, t, n) => ({
	t: "v",
	v: e,
	...t ? { g: t } : {},
	...n ? { rhotic: n } : {}
}), a = (e, t, n, r) => ({
	t: "c",
	p: e,
	m: t,
	vd: n,
	...r ? { back: r } : {}
}), o = {
	iː: i(n(1, 1, 0)),
	ɪ: i(n(.8, .78, 0)),
	e: i(n(.82, .52, 0)),
	æ: i(n(.85, .18, 0)),
	ʌ: i(n(.38, .3, 0)),
	ɑː: i(n(.1, .1, 0)),
	ʊ: i(n(.26, .76, .7)),
	uː: i(n(.1, .96, 1)),
	u: i(n(.16, .88, .85)),
	ə: i(n(.46, .45, 0)),
	ɚ: i(n(.5, .5, .2), void 0, !0),
	ɝː: i(n(.5, .55, .2), void 0, !0),
	i: i(n(.95, .9, 0)),
	eɪ: i(n(.82, .5, 0), n(.85, .8, 0)),
	aɪ: i(n(.6, .1, 0), n(.85, .8, 0)),
	ɔɪ: i(n(.08, .5, 1), n(.85, .8, 0)),
	oʊ: i(n(.2, .6, .8), n(.2, .85, .9)),
	aʊ: i(n(.6, .1, 0), n(.25, .8, .8)),
	ɑːr: i(n(.1, .1, 0), r, !0),
	ɔːr: i(n(.06, .55, 1), r, !0),
	ɪr: i(n(.8, .78, 0), r, !0),
	er: i(n(.82, .52, 0), r, !0),
	ʊr: i(n(.26, .76, .7), r, !0),
	p: a("bilabial", "plosive", 0),
	b: a("bilabial", "plosive", 1),
	t: a("alveolar", "plosive", 0),
	d: a("alveolar", "plosive", 1),
	tʃ: a("postalveolar", "affricate", 0),
	dʒ: a("postalveolar", "affricate", 1),
	k: a("velar", "plosive", 0),
	ɡ: a("velar", "plosive", 1),
	f: a("labiodental", "fricative", 0),
	v: a("labiodental", "fricative", 1),
	θ: a("dental", "fricative", 0),
	ð: a("dental", "fricative", 1),
	s: a("alveolar", "fricative", 0),
	z: a("alveolar", "fricative", 1),
	ʃ: a("postalveolar", "fricative", 0),
	ʒ: a("postalveolar", "fricative", 1),
	h: a("glottal", "fricative", 0),
	m: a("bilabial", "nasal", 1),
	n: a("alveolar", "nasal", 1),
	ŋ: a("velar", "nasal", 1),
	l: a("alveolar", "lateral", 1),
	ɫ: a("alveolar", "lateral", 1, !0),
	r: a("postalveolar", "approximant", 1),
	w: a("labialvelar", "approximant", 1),
	j: a("palatal", "approximant", 1),
	t̬: a("alveolar", "flap", 1)
};
function s(e) {
	return Object.prototype.hasOwnProperty.call(o, e);
}
// src/en-us/articulation.ts
var c = {
	f: .45,
	h: .4,
	tip: .05,
	round: 0,
	open: .3,
	vel: 0,
	clos: 0,
	fric: 0,
	burst: 0,
	nasal: 0,
	fv: 0,
	th: 0,
	tv: .15
}, l = (e) => ({
	...c,
	...e
});
function u(e, t) {
	let n = Math.max(.1, 1 - e.h);
	return l({
		f: e.f,
		h: e.h,
		tip: t ? .5 : .05,
		round: e.r,
		open: n,
		tv: n * .8
	});
}
var d = {
	bilabial: {
		f: .4,
		h: .35,
		tip: 0
	},
	labiodental: {
		f: .4,
		h: .35,
		tip: 0
	},
	dental: {
		f: .9,
		h: .55,
		tip: .15
	},
	alveolar: {
		f: .85,
		h: .6,
		tip: 1
	},
	postalveolar: {
		f: .78,
		h: .7,
		tip: .6
	},
	palatal: {
		f: .95,
		h: .9,
		tip: .15
	},
	velar: {
		f: .03,
		h: .97,
		tip: 0
	},
	glottal: {
		f: .4,
		h: .4,
		tip: 0
	},
	labialvelar: {
		f: .05,
		h: .9,
		tip: 0
	}
}, f = {
	bilabial: {
		open: 0,
		round: .15,
		tv: 0
	},
	labiodental: {
		open: .04,
		round: 0,
		fv: 1,
		tv: 0
	},
	dental: {
		open: .26,
		round: 0,
		th: 1,
		tv: 1
	},
	alveolar: {
		open: .26,
		round: .1,
		tv: .9
	},
	postalveolar: {
		open: .28,
		round: .5,
		tv: .55
	},
	palatal: {
		open: .24,
		round: 0,
		tv: .5
	},
	velar: {
		open: .34,
		round: .05,
		tv: .2
	},
	glottal: {
		open: .5,
		round: .05,
		tv: .4
	},
	labialvelar: {
		open: .16,
		round: 1,
		tv: .1
	}
}, p = {
	f: .3,
	h: .82,
	tip: .6
};
function m(e, t, n = !1) {
	let r = n ? p : d[e], i = t === "nasal";
	return l({
		f: r.f,
		h: r.h,
		tip: r.tip,
		vel: +!!i,
		nasal: +!!i,
		...f[e],
		...i ? {
			open: 0,
			tv: 0
		} : {}
	});
}
function h(e) {
	let t = o[e];
	if (t.t === "c") return { a: m(t.p, t.m, t.back) };
	let n = !!t.rhotic;
	return {
		a: u(t.v, !t.g && n),
		...t.g ? { b: u(t.g, n) } : {}
	};
}
var g = (e) => Math.max(120, e);
function _(e, t = 300) {
	let n = o[e], r = g(t), i = [], a = (e, t) => void i.push({
		t: e,
		s: t
	});
	if (n.t === "v") {
		let e = u(n.v, !n.g && !!n.rhotic);
		if (n.g) {
			let t = u(n.g, !!n.rhotic);
			a(0, c), a(440, e), a(440 + r * .25, e), a(440 + r, t), a(440 + r + 420, t), a(440 + r + 860, c), a(440 + r + 1340, c);
		} else a(0, c), a(440, e), a(440 + r, e), a(440 + r + 420, c), a(440 + r + 900, c);
		return i;
	}
	let s = m(n.p, n.m, n.back), l = (e) => ({
		...s,
		...e
	}), d = n.p === "bilabial";
	switch (n.m) {
		case "plosive":
			a(0, c), a(340, l({ clos: 1 })), a(900, l({ clos: 1 })), a(980, l({
				burst: 1,
				open: d ? .3 : .42
			})), a(980 + r, l({ open: d ? .22 : .36 })), a(980 + r + 420, c), a(980 + r + 900, c);
			break;
		case "affricate":
			a(0, c), a(330, l({ clos: 1 })), a(820, l({ clos: 1 })), a(930, l({ fric: 1 })), a(930 + r, l({ fric: 1 })), a(930 + r + 410, c), a(930 + r + 860, c);
			break;
		case "fricative":
			a(0, c), a(380, l({ fric: 1 })), a(380 + r, l({ fric: 1 })), a(380 + r + 400, c), a(380 + r + 840, c);
			break;
		case "nasal":
			a(0, c), a(400, l({ clos: 1 })), a(400 + r, l({ clos: 1 })), a(400 + r + 420, c), a(400 + r + 870, c);
			break;
		case "flap": {
			let e = l({
				open: .4,
				tip: .4,
				tv: .5
			});
			a(0, c), a(380, e), a(600, e), a(700, l({
				clos: 1,
				open: .32
			})), a(700 + r * .4, e), a(700 + r, e), a(700 + r + 420, c), a(700 + r + 900, c);
			break;
		}
		default: a(0, c), a(420, s), a(420 + r, s), a(420 + r + 420, c), a(420 + r + 870, c);
	}
	return i;
}
function v(e) {
	let t = o[e];
	return t.t === "c" && (t.m === "plosive" || t.m === "affricate" || t.m === "flap") ? 3 : 1;
}
var y = (e, t, n) => e + (t - e) * n;
function b(e, t) {
	let n = e[e.length - 1].t, r = (t % n + n) % n, i = 0;
	for (; i < e.length - 2 && e[i + 1].t <= r;) i++;
	let a = e[i], o = e[i + 1], s = o.t === a.t ? 0 : (r - a.t) / (o.t - a.t), c = s < .5 ? 2 * s * s : 1 - (-2 * s + 2) ** 2 / 2, l = a.s, u = o.s, d = {};
	for (let e of Object.keys(l)) d[e] = y(l[e], u[e], c);
	return d;
}
var x = {
	alveolar: .5,
	dental: .3,
	postalveolar: 1,
	palatal: 1,
	velar: 1
}, S = {
	sounding: !1,
	voiced: !1,
	contact: [0, 0],
	seal: 0,
	bilabial: !1
};
function C(e, t) {
	let n = o[e], r = n.t === "c";
	return {
		sounding: !0,
		voiced: n.t === "v" || n.vd === 1,
		contact: r ? t(n.p) : [0, 0],
		seal: r ? x[n.p] ?? 0 : 0,
		bilabial: r && n.p === "bilabial"
	};
}
function w(e, t) {
	let n = t.seal * Math.max(e.clos, e.fric * .75);
	return {
		tongueFront: e.f,
		tongueHeight: e.h,
		tipLift: e.tip,
		tipForward: e.th,
		tongueSqueeze: n,
		jawOpen: e.open,
		lipRound: e.round,
		lipClose: t.bilabial ? e.clos : 0,
		lipTuck: e.fv,
		velumLower: e.vel,
		voicing: +!!t.voiced,
		flowOral: t.sounding ? (1 - e.nasal) * (1 - e.clos * .8) : 0,
		flowNasal: t.sounding ? e.nasal : 0,
		closure: e.clos,
		friction: e.fric,
		burst: e.burst,
		contact: [t.contact[0], t.contact[1]]
	};
}
Object.freeze({
	tongueFront: .45,
	tongueHeight: .4,
	tipLift: .05,
	tipForward: 0,
	tongueSqueeze: 0,
	jawOpen: .3,
	lipRound: 0,
	lipClose: 0,
	lipTuck: 0,
	velumLower: 0,
	voicing: 0,
	flowOral: 0,
	flowNasal: 0,
	closure: 0,
	friction: 0,
	burst: 0,
	contact: [0, 0]
});
var T = Object.freeze({
	bilabial: [160, 445],
	labiodental: [208, 446],
	dental: [226, 456],
	alveolar: [275, 398],
	postalveolar: [320, 368],
	palatal: [420, 330],
	velar: [620, 328],
	glottal: [665, 938],
	labialvelar: [160, 445]
});
// src/en-us/clip.ts
function E(e, t) {
	let n = t.speech, r = _(e, n.off - n.on), i = C(e, (e) => T[e]), a = r[v(e)].t, o = a + g(n.off - n.on);
	return {
		end: r[r.length - 1].t,
		snd: Math.max(0, a - n.on),
		src: t.src,
		onsetMs: n.on,
		segments: [{
			sym: e,
			a,
			b: o
		}],
		params(e) {
			let t = w(b(r, e), i);
			return i.voiced && (t.voicing = +(e >= a && e <= o)), t;
		}
	};
}
// src/en-us/word.ts
var D = 600, O = {
	...c,
	seal: 0,
	cx: 0,
	cy: 0,
	bil: 0
}, k = (e, t, n) => t + e * n;
function A(e, t, n) {
	let r = t + n, i = e.reduce((e, t) => e + t.w, 0), a = [], s = [], c = t, l = {
		seal: 0,
		cx: 0,
		cy: 0,
		bil: 0
	};
	e.forEach((t, u) => {
		let d = c, f = u === e.length - 1 ? r : d + n * t.w / i;
		c = f;
		let p = f - d, m = o[t.sym], g = C(t.sym, (e) => T[e]);
		m.t === "c" && (l = {
			seal: g.seal,
			cx: g.contact[0],
			cy: g.contact[1],
			bil: +!!g.bilabial
		}), s.push({
			a: d,
			b: f,
			voiced: g.voiced,
			sym: t.sym
		});
		let { a: _, b: v } = h(t.sym), y = (e, t, n = _) => void a.push({
			t: e,
			s: {
				...n,
				...t,
				...l
			}
		}), b = f - p * .1;
		if (m.t === "v") v ? (y(k(p, d, .2), {}), y(k(p, d, .35), {}), y(b, {}, v)) : (y(k(p, d, .25), {}), y(b, {}));
		else switch (m.m) {
			case "plosive": {
				let e = m.p === "bilabial", t = u === 0;
				t ? (y(d - 340, { clos: 1 }), y(d - 80, { clos: 1 })) : (y(k(p, d, .12), { clos: 1 }), y(k(p, d, .55), { clos: 1 })), y(t ? k(p, d, .1) : k(p, d, .62), {
					burst: 1,
					open: e ? .3 : .42
				}), y(Math.max(f - p * .05, d + 1), {
					burst: 0,
					open: e ? .22 : .36
				});
				break;
			}
			case "affricate":
				y(k(p, d, .1), { clos: 1 }), y(k(p, d, .45), { clos: 1 }), y(k(p, d, .6), { fric: 1 }), y(b, { fric: 1 });
				break;
			case "fricative":
				y(k(p, d, .25), { fric: 1 }), y(b, { fric: 1 });
				break;
			case "nasal":
				y(k(p, d, .25), { clos: 1 }), y(b, { clos: 1 });
				break;
			case "flap": {
				let e = {
					open: .4,
					tip: .4,
					tv: .5
				};
				y(k(p, d, .1), e), y(k(p, d, .5), {
					clos: 1,
					open: .32
				}), y(b, e);
				break;
			}
			default: y(k(p, d, .25), {}), y(b, {});
		}
	});
	let u = [], d = a[0].t;
	u.push({
		t: 0,
		s: O
	}), d - 400 > 1 && u.push({
		t: d - 400,
		s: O
	});
	for (let e of a) u.push({
		t: Math.max(e.t, u[u.length - 1].t),
		s: e.s
	});
	return u.push({
		t: r + 420,
		s: O
	}, {
		t: r + 900,
		s: O
	}), {
		K: u,
		segs: s,
		te: r
	};
}
function j(e, t, n) {
	if (!t.length) throw Error("wordClip: no phones");
	let r = Math.max(240, n.off - n.on), i = n.on + D, { K: a, segs: o, te: s } = A(t, i, r), c = o.map((e) => ({
		sym: e.sym,
		a: e.a,
		b: e.b
	}));
	return {
		end: a[a.length - 1].t,
		snd: D,
		src: e,
		onsetMs: n.on,
		segments: c,
		params(e) {
			let t = b(a, e), n = e >= i && e <= s, r = w(t, {
				sounding: n,
				voiced: n && !!o.find((t) => e >= t.a && e < t.b)?.voiced,
				contact: [t.cx, t.cy],
				seal: t.seal,
				bilabial: !1
			});
			return r.lipClose = t.clos * t.bil, r;
		}
	};
}
// src/en-us/slug.ts
var M = [
	["ɑːr", "ar-open-long"],
	["ɔːr", "or-round-long"],
	["ɝː", "er-stressed-long"],
	["ɑː", "a-open-long"],
	["iː", "i-long"],
	["uː", "u-long"],
	["eɪ", "ay"],
	["aɪ", "a-eye"],
	["ɔɪ", "oi"],
	["aʊ", "a-ow"],
	["oʊ", "o-oh"],
	["ɪr", "i-short-r"],
	["ʊr", "u-shortr"],
	["tʃ", "ch"],
	["dʒ", "j-consonant"],
	["t̬", "t-flap"]
], N = {
	ɪ: "i-short",
	æ: "ae",
	ʊ: "u-short",
	ʌ: "uh",
	ə: "schwa",
	ɝ: "er-stressed",
	ɚ: "er-unstressed",
	ɑ: "a-open",
	ɔ: "aw",
	ɫ: "l-dark",
	ʃ: "sh",
	ʒ: "zh",
	θ: "th-voiceless",
	ð: "th-voiced",
	ŋ: "ng",
	ɡ: "g"
};
function P(e) {
	let t = e;
	for (let [e, n] of M) t = t.split(e).join(n);
	let n = "";
	for (let e of t) n += N[e] ?? (/[a-z0-9-]/i.test(e) ? e.toLowerCase() : "-");
	return n.replace(/-+/g, "-").replace(/^-|-$/g, "").toLowerCase();
}
export { t as CHART, c as REST, S as RESTING, o as SOUND, e as VOICELESS, C as contextFor, s as hasSound, b as sampleTimeline, P as slugOf, E as soundClip, v as soundKey, g as speechSpan, h as targetsOf, _ as timeline, w as toParams, j as wordClip };

//# sourceMappingURL=en-us.js.map