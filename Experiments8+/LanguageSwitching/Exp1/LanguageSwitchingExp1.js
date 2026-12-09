// Language Switching Exp 1
//
// Cognitive Flexibility in Language and Task Switching
//
// Between-subjects task (set via ?version=1 or ?version=2; random if omitted):
//   Version 1: Living / Non-Living categorization (response-to-finger randomized)
//   Version 2: Size categorization (smaller vs. larger than a basketball; SNARC-fixed: small = left finger, large = right finger)
//
// Keys: S/D (left hand: middle/index) and J/K (right hand: index/middle)
// Language-to-hand mapping (English vs. German) is randomized per participant.
//
// Block structure:
//   2 practice blocks (1 Free + 1 yoked Forced, 16 trials each)
//   12 experimental blocks (6 alternating Free -> yoked Forced pairs, 80 trials each = 960 exp trials)
//
// Free blocks:
//   Each trial shows 1 English + 1 German word (distinct concepts, |len_eng - len_ger| <= 2)
//   above/below a central fixation cross (top/bottom randomized). All 160 concepts are exhausted
//   without replacement in each 80-trial Free block.
//
// Forced blocks:
//   Yoked trial-by-trial to the immediately preceding Free block: exact same chosen target word,
//   language, position, and order, with the non-chosen word replaced by "#"s of equal length.
//
// End manipulation check:
//   10 randomly selected words (5 English, 5 German) categorized carefully (< 7/10 flagged).

////////////////////////////////////////////////////////////////////////
//         Initialize JsPsych and Define Canvas Properties            //
////////////////////////////////////////////////////////////////////////

const jsPsych = initJsPsych({
    on_finish: function () {},
});

const CANVAS_COLOUR = "rgba(200, 200, 200, 1)";
const CANVAS_SIZE = [720, 1280];

// Helper: uppercase while preserving German ß (e.g., Strauß -> STRAUß)
function to_upper_keep_eszett(str) {
    "use strict";
    return str.replace(/ß/g, "\u0000").toUpperCase().replace(/\u0000/g, "ß");
}

// Version / Task selection: ?version=1 (living) or ?version=2 (size); random if omitted
const URL_VERSION = Number(jsPsych.data.urlVariables().version);
const VERSION = [1, 2].includes(URL_VERSION) ? URL_VERSION : Math.random() < 0.5 ? 1 : 2;
const TASK = VERSION === 1 ? "living" : "size";

// Language-to-hand mapping: left hand (S/D) vs. right hand (J/K)
const LANG_HAND_ORDER = shuffle(["eng", "ger"]);
const LEFT_LANG = LANG_HAND_ORDER[0];
const RIGHT_LANG = LANG_HAND_ORDER[1];

// Category-to-finger mapping (left finger = S/J, right finger = D/K)
// Size task: SNARC-fixed (small always on left side of each hand)
// Living task: randomized per participant (consistent across both hands)
const CAT_ORDER = TASK === "size" ? ["small", "large"] : shuffle(["living", "nonliving"]);

const CAT_LABELS_DE = {
    living: "Lebendig",
    nonliving: "Nicht lebendig",
    small: "Kleiner als ein Basketball",
    large: "Größer als ein Basketball",
};

const CAT_SHORT_DE = {
    living: "Lebendig",
    nonliving: "Nicht lebendig",
    small: "Kleiner",
    large: "Größer",
};

const LANG_LABELS_DE = {
    eng: "Englisch",
    ger: "Deutsch",
};

// Experiment Parameters
const PRMS = {
    ntrls_prac: 16, // trials per practice block (1 Free + 1 yoked Forced)
    ntrls_exp: 80, // trials per experimental block (exhausts all 160 concepts per Free block)
    n_prac_pairs: 1, // 1 Free + 1 Forced practice pair = 2 practice blocks
    n_exp_pairs: 6, // 6 Free + 6 Forced experimental pairs = 12 experimental blocks
    n_manip_check: 10, // manipulation check words at the end (5 eng + 5 ger)
    max_len_diff: 2, // maximum character-length difference between English and German pair
    fix_size: 15, // fixation cross half-length (px)
    fix_width: 4, // fixation cross line width (px)
    fix_colour: "black",
    fix_duration: 500, // ms
    word_font: "bold 44px Arial",
    word_colour: "black",
    word_y_offset: 70, // px above/below center fixation cross
    // Response timing:
    // Set too_slow to null for self-paced trials, or to a duration in ms (e.g., 3000) to enforce a timeout
    too_slow: null,
    // Set too_fast to 0 to disable, or to a duration in ms (e.g., 150) to flag anticipatory responses
    too_fast: 0,
    error_feedback_duration: 2000, // ms for error feedback + correct mapping reminder
    iti: 500, // ms blank grey screen
    feedback_font: "bold 40px Arial",
    feedback_subfont: "bold 26px Arial",
    resp_keys_left: ["s", "d"], // middle, index finger (left hand)
    resp_keys_right: ["j", "k"], // index, middle finger (right hand)
    resp_keys: ["s", "d", "j", "k"],
    ctrl: 1,
    cblk: 1,
};

// Key lookup helper: given language ("eng"/"ger") and category value, return correct key
function get_key_for(lang, category) {
    "use strict";
    const hand_keys = lang === LEFT_LANG ? PRMS.resp_keys_left : PRMS.resp_keys_right;
    const finger_idx = CAT_ORDER.indexOf(category);
    return hand_keys[finger_idx];
}

// Language lookup helper: given pressed key, return language ("eng"/"ger")
function get_lang_for_key(key) {
    "use strict";
    const k = key.toLowerCase();
    if (PRMS.resp_keys_left.includes(k)) return LEFT_LANG;
    if (PRMS.resp_keys_right.includes(k)) return RIGHT_LANG;
    return null;
}

// Category lookup helper: given pressed key, return selected category
function get_cat_for_key(key) {
    "use strict";
    const k = key.toLowerCase();
    if (k === PRMS.resp_keys_left[0] || k === PRMS.resp_keys_right[0]) return CAT_ORDER[0];
    if (k === PRMS.resp_keys_left[1] || k === PRMS.resp_keys_right[1]) return CAT_ORDER[1];
    return null;
}

// Store experiment-level properties
jsPsych.data.addProperties({
    version: VERSION,
    task: TASK,
    left_lang: LEFT_LANG,
    right_lang: RIGHT_LANG,
    left_finger_cat: CAT_ORDER[0],
    right_finger_cat: CAT_ORDER[1],
    resp_mapping: `S=${LEFT_LANG}:${CAT_ORDER[0]}, D=${LEFT_LANG}:${CAT_ORDER[1]}, J=${RIGHT_LANG}:${CAT_ORDER[0]}, K=${RIGHT_LANG}:${CAT_ORDER[1]}`,
});

////////////////////////////////////////////////////////////////////////
//                     Wordlist & Pairing Logic                       //
////////////////////////////////////////////////////////////////////////

// Prepare words with uppercase display string (preserving ß)
const WORDS_PREPARED = WORDLIST.map((w) => ({
    ...w,
    display: to_upper_keep_eszett(w.word),
    display_len: to_upper_keep_eszett(w.word).length,
}));

const WORDS_BY_ID = {};
for (const w of WORDS_PREPARED) {
    if (!WORDS_BY_ID[w.id]) WORDS_BY_ID[w.id] = {};
    WORDS_BY_ID[w.id][w.lang] = w;
}
const ALL_CONCEPT_IDS = Object.keys(WORDS_BY_ID).map(Number);
const MAX_ENG_LEN = Math.max(...ALL_CONCEPT_IDS.map((id) => WORDS_BY_ID[id].eng.display_len));

// Any concept whose German word is longer than MAX_ENG_LEN + max_len_diff cannot match any English word
// within +/-2 characters, so it must be placed on the English side of the 80/80 split.
const MUST_BE_ENG_IDS = ALL_CONCEPT_IDS.filter(
    (id) => WORDS_BY_ID[id].ger.display_len > MAX_ENG_LEN + PRMS.max_len_diff,
);
const FLEXIBLE_IDS = ALL_CONCEPT_IDS.filter((id) => !MUST_BE_ENG_IDS.includes(id));

// Randomized bipartite matching ensuring all 80 pairs satisfy |len(eng) - len(ger)| <= PRMS.max_len_diff
function generate_80_length_matched_pairs() {
    "use strict";
    const n_pairs = ALL_CONCEPT_IDS.length / 2; // 80

    for (let attempt = 0; attempt < 200; attempt++) {
        const flex = shuffle(FLEXIBLE_IDS);
        const n_more_eng = n_pairs - MUST_BE_ENG_IDS.length;
        const eng_ids = shuffle(MUST_BE_ENG_IDS.concat(flex.slice(0, n_more_eng)));
        const ger_ids = shuffle(flex.slice(n_more_eng));

        // Build randomized adjacency lists
        const adj = new Map();
        for (const eid of eng_ids) {
            const elen = WORDS_BY_ID[eid].eng.display_len;
            const candidates = ger_ids.filter(
                (gid) => Math.abs(elen - WORDS_BY_ID[gid].ger.display_len) <= PRMS.max_len_diff,
            );
            adj.set(eid, shuffle(candidates));
        }

        // Order English nodes by fewest candidates first for fast matching
        const ordered_eng = eng_ids.slice().sort((a, b) => adj.get(a).length - adj.get(b).length);
        const match_ger = new Map();

        function dfs(u, visited) {
            for (const v of adj.get(u)) {
                if (!visited.has(v)) {
                    visited.add(v);
                    if (!match_ger.has(v) || dfs(match_ger.get(v), visited)) {
                        match_ger.set(v, u);
                        return true;
                    }
                }
            }
            return false;
        }

        let matched = 0;
        for (const u of ordered_eng) {
            if (dfs(u, new Set())) matched++;
            else break;
        }

        if (matched === n_pairs) {
            const pairs = [];
            for (const [gid, eid] of match_ger.entries()) {
                pairs.push({
                    eng: WORDS_BY_ID[eid].eng,
                    ger: WORDS_BY_ID[gid].ger,
                });
            }
            return shuffle(pairs);
        }
    }
    throw new Error("Could not construct 80 length-matched word pairs within max_len_diff.");
}

function generate_free_block_trials(n_trials, is_prac) {
    "use strict";
    const pairs = generate_80_length_matched_pairs().slice(0, n_trials);

    // Balanced top/bottom assignment for English vs. German
    const positions = shuffle(
        Array(Math.floor(n_trials / 2))
            .fill("top")
            .concat(Array(Math.ceil(n_trials / 2)).fill("bottom")),
    );

    return pairs.map((p, idx) => {
        const eng_pos = positions[idx];
        const ger_pos = eng_pos === "top" ? "bottom" : "top";
        const eng_cat = p.eng[TASK];
        const ger_cat = p.ger[TASK];
        return {
            block_type: "free",
            is_prac: is_prac ? 1 : 0,
            eng_id: p.eng.id,
            eng_word: p.eng.display,
            eng_len: p.eng.display_len,
            eng_freq: p.eng.frequency,
            eng_living: p.eng.living,
            eng_size: p.eng.size,
            eng_cat: eng_cat,
            eng_correct_key: get_key_for("eng", eng_cat),
            eng_pos: eng_pos,
            ger_id: p.ger.id,
            ger_word: p.ger.display,
            ger_len: p.ger.display_len,
            ger_freq: p.ger.frequency,
            ger_living: p.ger.living,
            ger_size: p.ger.size,
            ger_cat: ger_cat,
            ger_correct_key: get_key_for("ger", ger_cat),
            ger_pos: ger_pos,
            top_text: eng_pos === "top" ? p.eng.display : p.ger.display,
            bottom_text: eng_pos === "bottom" ? p.eng.display : p.ger.display,
            len_diff: Math.abs(p.eng.display_len - p.ger.display_len),
        };
    });
}

// Runtime yoking state: populated during each Free block, consumed by the immediately following Forced block
let yoked_queue = [];
let current_forced_trials = [];
let prev_chosen_lang = null;

////////////////////////////////////////////////////////////////////////
//                      Mapping Reminder Text                         //
////////////////////////////////////////////////////////////////////////

function mapping_html_table() {
    "use strict";
    return `
        <table style="margin: 0 auto; border-collapse: collapse; font-size: 26px; text-align: center;">
            <tr>
                <th style="padding: 8px 24px; border-bottom: 2px solid black;" colspan="2">
                    Linke Hand: ${LANG_LABELS_DE[LEFT_LANG]}
                </th>
                <th style="padding: 8px 24px;"></th>
                <th style="padding: 8px 24px; border-bottom: 2px solid black;" colspan="2">
                    Rechte Hand: ${LANG_LABELS_DE[RIGHT_LANG]}
                </th>
            </tr>
            <tr>
                <td style="padding: 8px 18px;"><b>S</b> (Mittelfinger)<br>${CAT_SHORT_DE[CAT_ORDER[0]]}</td>
                <td style="padding: 8px 18px;"><b>D</b> (Zeigefinger)<br>${CAT_SHORT_DE[CAT_ORDER[1]]}</td>
                <td style="padding: 8px 24px;"></td>
                <td style="padding: 8px 18px;"><b>J</b> (Zeigefinger)<br>${CAT_SHORT_DE[CAT_ORDER[0]]}</td>
                <td style="padding: 8px 18px;"><b>K</b> (Mittelfinger)<br>${CAT_SHORT_DE[CAT_ORDER[1]]}</td>
            </tr>
        </table>`;
}

////////////////////////////////////////////////////////////////////////
//                      Experiment Instructions                       //
////////////////////////////////////////////////////////////////////////

const TASK_DESC_DE =
    TASK === "living"
        ? `Ihre Aufgabe ist es zu entscheiden, ob das gewählte Wort etwas <b>Lebendiges</b> oder etwas <b>Nicht-Lebendiges</b> bezeichnet.`
        : `Ihre Aufgabe ist es zu entscheiden, ob das bezeichnete Objekt <b>kleiner</b> oder <b>größer als ein Basketball</b> ist.`;

const WELCOME_INSTRUCTIONS = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    stimulus: generate_formatted_html({
        text: `Willkommen zu unserem Experiment!<br><br>
Die Teilnahme ist freiwillig, Sie können das Experiment jederzeit abbrechen.
Bitte stellen Sie sicher, dass Sie sich in einer ruhigen Umgebung befinden und genügend Zeit haben,
das Experiment konzentriert durchzuführen.<br><br>
Informationen zur Versuchspersonenstunde erhalten Sie nach dem Experiment.<br><br>
Drücken Sie die Leertaste, um fortzufahren.`,
        align: "left",
        color: "black",
        fontsize: 28,
        bold: true,
    }),
    choices: [" "],
    post_trial_gap: 500,
};

const TASK_INSTRUCTIONS = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    stimulus: generate_formatted_html({
        text: `${TASK_DESC_DE}<br><br>
In jedem Durchgang erscheinen gleichzeitig zwei Wörter in Großbuchstaben über und unter einem Fixationskreuz:
ein <b>englisches</b> und ein <b>deutsches</b> Wort.<br><br>
Jede Sprache ist einer Hand zugeordnet:<br>
${mapping_html_table()}<br>
<b>Freie Blöcke:</b> Sie dürfen in jedem Durchgang frei wählen, auf welches der beiden Wörter (Englisch oder Deutsch) Sie reagieren.<br>
<b>Vorgegebene Blöcke:</b> Eines der beiden Wörter ist durch „#“-Zeichen ersetzt. Reagieren Sie bitte auf das angezeigte Wort mit der passenden Hand.<br><br>
Reagieren Sie bitte so schnell und so genau wie möglich.<br><br>
Drücken Sie die Leertaste, um mit einer kurzen Übung zu beginnen.`,
        align: "left",
        color: "black",
        fontsize: 26,
        bold: false,
    }),
    choices: [" "],
    post_trial_gap: 500,
};

function make_block_start(block_display_num, total_display_blocks, block_type, is_prac) {
    "use strict";
    const label_prac = is_prac
        ? `Übungsblock ${block_display_num} von ${total_display_blocks}`
        : `Block ${block_display_num} von ${total_display_blocks}`;
    const type_title = block_type === "free" ? "FREIE WAHL" : "VORGEGEBENE SPRACHE";
    const type_desc =
        block_type === "free"
            ? "In diesem Block dürfen Sie in jedem Durchgang frei wählen, ob Sie auf das englische oder das deutsche Wort reagieren."
            : "In diesem Block ist ein Wort durch „#“-Zeichen ersetzt. Bitte reagieren Sie auf das sichtbare Wort mit der entsprechenden Hand.";

    return {
        type: jsPsychHtmlKeyboardResponse,
        canvas_size: CANVAS_SIZE,
        choices: [" "],
        stimulus: generate_formatted_html({
            text: `${label_prac}: <b>${type_title}</b><br><br>
${type_desc}<br><br>
${mapping_html_table()}<br>
Drücken Sie die Leertaste, um den Block zu starten.`,
            align: "center",
            color: "black",
            fontsize: 26,
            bold: false,
        }),
        on_start: function () {
            prev_chosen_lang = null;
            if (block_type === "free") {
                yoked_queue = [];
            } else {
                current_forced_trials = yoked_queue.slice();
            }
        },
        post_trial_gap: 500,
    };
}

const PRACTICE_END_SCREEN = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    choices: [" "],
    stimulus: generate_formatted_html({
        text: `Die Übungsphase ist abgeschlossen!<br><br>
Es folgen nun ${PRMS.n_exp_pairs * 2} Experimentalblöcke (jeweils ${PRMS.ntrls_exp} Durchgänge),
die abwechselnd aus <b>Freier Wahl</b> und <b>Vorgegebener Sprache</b> bestehen.<br><br>
Drücken Sie die Leertaste, um mit dem Experiment zu beginnen.`,
        align: "center",
        color: "black",
        fontsize: 28,
        bold: true,
    }),
    post_trial_gap: 500,
};

////////////////////////////////////////////////////////////////////////
//                        Canvas Drawing Parts                        //
////////////////////////////////////////////////////////////////////////

function canvas_style(ctx) {
    "use strict";
    ctx.fillStyle = CANVAS_COLOUR;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2);
    return ctx;
}

function draw_fixation_cross(ctx) {
    "use strict";
    ctx.beginPath();
    ctx.lineWidth = PRMS.fix_width;
    ctx.strokeStyle = PRMS.fix_colour;
    ctx.moveTo(-PRMS.fix_size, 0);
    ctx.lineTo(PRMS.fix_size, 0);
    ctx.moveTo(0, -PRMS.fix_size);
    ctx.lineTo(0, PRMS.fix_size);
    ctx.stroke();
}

function draw_fixation(c) {
    "use strict";
    let ctx = c.getContext("2d");
    ctx = canvas_style(ctx);
    draw_fixation_cross(ctx);
}

function draw_word_pair(c, args) {
    "use strict";
    let ctx = c.getContext("2d");
    ctx = canvas_style(ctx);
    draw_fixation_cross(ctx);

    ctx.font = PRMS.word_font;
    ctx.fillStyle = PRMS.word_colour;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(args.top_text, 0, -PRMS.word_y_offset);
    ctx.fillText(args.bottom_text, 0, PRMS.word_y_offset);
}

function draw_iti(c) {
    "use strict";
    let ctx = c.getContext("2d");
    canvas_style(ctx);
}

function draw_error_feedback(c, args) {
    "use strict";
    let ctx = c.getContext("2d");
    ctx = canvas_style(ctx);

    ctx.fillStyle = "black";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = PRMS.feedback_font;
    ctx.fillText(args.header, 0, -110);

    ctx.font = PRMS.feedback_subfont;
    ctx.fillText(
        `Linke Hand (${LANG_LABELS_DE[LEFT_LANG]}):   S = ${CAT_SHORT_DE[CAT_ORDER[0]]}   |   D = ${CAT_SHORT_DE[CAT_ORDER[1]]}`,
        0,
        0,
    );
    ctx.fillText(
        `Rechte Hand (${LANG_LABELS_DE[RIGHT_LANG]}):   J = ${CAT_SHORT_DE[CAT_ORDER[0]]}   |   K = ${CAT_SHORT_DE[CAT_ORDER[1]]}`,
        0,
        55,
    );
}

////////////////////////////////////////////////////////////////////////
//                         Trial Components                           //
////////////////////////////////////////////////////////////////////////

const FIXATION_CROSS = {
    type: jsPsychCanvasKeyboardResponse,
    stimulus: draw_fixation,
    canvas_size: CANVAS_SIZE,
    choices: "NO_KEYS",
    response_ends_trial: false,
    trial_duration: PRMS.fix_duration,
};

const ITI = {
    type: jsPsychCanvasKeyboardResponse,
    stimulus: draw_iti,
    canvas_size: CANVAS_SIZE,
    choices: "NO_KEYS",
    response_ends_trial: false,
    trial_duration: PRMS.iti,
};

// Error feedback shown ONLY when corr_code !== 1 (2000 ms with mapping reminder)
const ERROR_FEEDBACK = {
    type: jsPsychCanvasKeyboardResponse,
    stimulus: draw_iti,
    canvas_size: CANVAS_SIZE,
    choices: "NO_KEYS",
    response_ends_trial: false,
    trial_duration: PRMS.error_feedback_duration,
    on_start: function (trial) {
        const dat = jsPsych.data.get().last(1).values()[0];
        let header = "Falsch!";
        if (dat.corr_code === 3) header = "Zu langsam!";
        else if (dat.corr_code === 4) header = "Zu schnell!";
        trial.stimulus = function (c) {
            draw_error_feedback(c, { header: header });
        };
    },
};

const CONDITIONAL_ERROR_FEEDBACK = {
    timeline: [ERROR_FEEDBACK],
    conditional_function: function () {
        const dat = jsPsych.data.get().last(1).values()[0];
        return dat.corr_code !== 1;
    },
};

function code_free_trial(dat) {
    "use strict";
    let corr_code = 0;
    let chosen_lang = null;
    let chosen_cat = null;
    let yoked_lang = null;
    let target_word = null;
    let target_id = null;
    let target_len = null;
    let target_freq = null;
    let target_living = null;
    let target_size = null;
    let target_cat = null;
    let target_pos = null;
    let correct_key = null;
    let rt_out = dat.rt;

    if (dat.response === null) {
        // Timeout (only possible if PRMS.too_slow is set to a numeric value)
        corr_code = 3;
        rt_out = PRMS.too_slow;
        // Fallback yoking if participant timed out; keep chosen_lang = null in data
        yoked_lang = Math.random() < 0.5 ? "eng" : "ger";
    } else {
        chosen_lang = get_lang_for_key(dat.response);
        chosen_cat = get_cat_for_key(dat.response);
        yoked_lang = chosen_lang;
    }

    if (yoked_lang === "eng") {
        target_id = dat.eng_id;
        target_word = dat.eng_word;
        target_len = dat.eng_len;
        target_freq = dat.eng_freq;
        target_living = dat.eng_living;
        target_size = dat.eng_size;
        target_cat = dat.eng_cat;
        target_pos = dat.eng_pos;
        correct_key = dat.eng_correct_key;
    } else {
        target_id = dat.ger_id;
        target_word = dat.ger_word;
        target_len = dat.ger_len;
        target_freq = dat.ger_freq;
        target_living = dat.ger_living;
        target_size = dat.ger_size;
        target_cat = dat.ger_cat;
        target_pos = dat.ger_pos;
        correct_key = dat.ger_correct_key;
    }

    if (dat.response !== null) {
        const is_correct = jsPsych.pluginAPI.compareKeys(dat.response, correct_key);
        if (PRMS.too_fast > 0 && dat.rt <= PRMS.too_fast) {
            corr_code = 4;
        } else if (PRMS.too_slow !== null && dat.rt >= PRMS.too_slow) {
            corr_code = 3;
        } else if (is_correct) {
            corr_code = 1;
        } else {
            corr_code = 2;
        }
    }

    let lang_transition;
    if (chosen_lang === null) {
        lang_transition = "timeout";
    } else {
        lang_transition =
            prev_chosen_lang === null ? "first" : chosen_lang === prev_chosen_lang ? "repeat" : "switch";
        prev_chosen_lang = chosen_lang;
    }

    // Enqueue yoked stimulus for the immediately following Forced block
    const mask = "#".repeat(target_len);
    yoked_queue.push({
        block_type: "forced",
        is_prac: dat.is_prac,
        target_lang: yoked_lang,
        target_id: target_id,
        target_word: target_word,
        target_len: target_len,
        target_freq: target_freq,
        target_living: target_living,
        target_size: target_size,
        target_cat: target_cat,
        target_pos: target_pos,
        correct_key: correct_key,
        mask_text: mask,
        top_text: target_pos === "top" ? target_word : mask,
        bottom_text: target_pos === "bottom" ? target_word : mask,
    });

    jsPsych.data.addDataToLastTrial({
        date: Date(),
        rt: rt_out,
        block_num: PRMS.cblk,
        trial_num: PRMS.ctrl,
        chosen_lang: chosen_lang,
        chosen_cat: chosen_cat,
        target_lang: yoked_lang,
        target_id: target_id,
        target_word: target_word,
        target_len: target_len,
        target_freq: target_freq,
        target_living: target_living,
        target_size: target_size,
        target_cat: target_cat,
        target_pos: target_pos,
        correct_key: correct_key,
        lang_transition: lang_transition,
        corr_code: corr_code,
    });
}

function code_forced_trial(dat) {
    "use strict";
    const yoked = current_forced_trials[dat.yoked_idx];
    let corr_code = 0;
    let chosen_lang = null;
    let chosen_cat = null;
    let wrong_hand = 0;
    let rt_out = dat.rt;

    if (dat.response === null) {
        corr_code = 3;
        rt_out = PRMS.too_slow;
    } else {
        chosen_lang = get_lang_for_key(dat.response);
        chosen_cat = get_cat_for_key(dat.response);
        wrong_hand = chosen_lang !== yoked.target_lang ? 1 : 0;

        const is_correct = jsPsych.pluginAPI.compareKeys(dat.response, yoked.correct_key);
        if (PRMS.too_fast > 0 && dat.rt <= PRMS.too_fast) {
            corr_code = 4;
        } else if (PRMS.too_slow !== null && dat.rt >= PRMS.too_slow) {
            corr_code = 3;
        } else if (is_correct) {
            corr_code = 1;
        } else {
            corr_code = 2;
        }
    }

    const lang_transition =
        prev_chosen_lang === null ? "first" : yoked.target_lang === prev_chosen_lang ? "repeat" : "switch";
    prev_chosen_lang = yoked.target_lang;

    jsPsych.data.addDataToLastTrial({
        date: Date(),
        rt: rt_out,
        block_num: PRMS.cblk,
        trial_num: PRMS.ctrl,
        is_prac: yoked.is_prac,
        target_lang: yoked.target_lang,
        target_id: yoked.target_id,
        target_word: yoked.target_word,
        target_len: yoked.target_len,
        target_freq: yoked.target_freq,
        target_living: yoked.target_living,
        target_size: yoked.target_size,
        target_cat: yoked.target_cat,
        target_pos: yoked.target_pos,
        correct_key: yoked.correct_key,
        mask_text: yoked.mask_text,
        chosen_lang: chosen_lang,
        chosen_cat: chosen_cat,
        wrong_hand: wrong_hand,
        lang_transition: lang_transition,
        corr_code: corr_code,
    });
}

const FREE_STIMULUS = {
    type: jsPsychCanvasKeyboardResponse,
    stimulus: function () {},
    canvas_size: CANVAS_SIZE,
    choices: PRMS.resp_keys,
    response_ends_trial: true,
    wait_for_key_release: true,
    trial_duration: PRMS.too_slow,
    data: {
        stim_type: "ls",
        block_type: jsPsych.timelineVariable("block_type"),
        is_prac: jsPsych.timelineVariable("is_prac"),
        eng_id: jsPsych.timelineVariable("eng_id"),
        eng_word: jsPsych.timelineVariable("eng_word"),
        eng_len: jsPsych.timelineVariable("eng_len"),
        eng_freq: jsPsych.timelineVariable("eng_freq"),
        eng_living: jsPsych.timelineVariable("eng_living"),
        eng_size: jsPsych.timelineVariable("eng_size"),
        eng_cat: jsPsych.timelineVariable("eng_cat"),
        eng_correct_key: jsPsych.timelineVariable("eng_correct_key"),
        eng_pos: jsPsych.timelineVariable("eng_pos"),
        ger_id: jsPsych.timelineVariable("ger_id"),
        ger_word: jsPsych.timelineVariable("ger_word"),
        ger_len: jsPsych.timelineVariable("ger_len"),
        ger_freq: jsPsych.timelineVariable("ger_freq"),
        ger_living: jsPsych.timelineVariable("ger_living"),
        ger_size: jsPsych.timelineVariable("ger_size"),
        ger_cat: jsPsych.timelineVariable("ger_cat"),
        ger_correct_key: jsPsych.timelineVariable("ger_correct_key"),
        ger_pos: jsPsych.timelineVariable("ger_pos"),
        len_diff: jsPsych.timelineVariable("len_diff"),
    },
    on_start: function (trial) {
        const top_text = jsPsych.evaluateTimelineVariable("top_text");
        const bottom_text = jsPsych.evaluateTimelineVariable("bottom_text");
        trial.stimulus = function (c) {
            draw_word_pair(c, { top_text: top_text, bottom_text: bottom_text });
        };
    },
    on_finish: function (dat) {
        code_free_trial(dat);
        PRMS.ctrl += 1;
    },
};

const FORCED_STIMULUS = {
    type: jsPsychCanvasKeyboardResponse,
    stimulus: function () {},
    canvas_size: CANVAS_SIZE,
    choices: PRMS.resp_keys,
    response_ends_trial: true,
    wait_for_key_release: true,
    trial_duration: PRMS.too_slow,
    data: {
        stim_type: "ls",
        block_type: "forced",
        yoked_idx: jsPsych.timelineVariable("yoked_idx"),
    },
    on_start: function (trial) {
        const idx = jsPsych.evaluateTimelineVariable("yoked_idx");
        const yoked = current_forced_trials[idx];
        trial.stimulus = function (c) {
            draw_word_pair(c, { top_text: yoked.top_text, bottom_text: yoked.bottom_text });
        };
    },
    on_finish: function (dat) {
        code_forced_trial(dat);
        PRMS.ctrl += 1;
    },
};

function make_block_feedback(block_display_num, total_display_blocks, is_prac) {
    "use strict";
    return {
        type: jsPsychHtmlKeyboardResponse,
        stimulus: "",
        choices: [" "],
        response_ends_trial: true,
        on_start: function (trial) {
            const block_dvs = calculate_block_performance({
                filter_options: { stim_type: "ls", block_num: PRMS.cblk },
            });
            let text = block_feedback_text(
                block_display_num,
                total_display_blocks,
                block_dvs.mean_rt,
                block_dvs.error_rate,
                "de",
            );
            if (is_prac) {
                text = text.replace("Block:", "Übungsblock:");
            }
            text = text.replace(
                "Drücke eine beliebige Taste, um fortzufahren!",
                "Drücken Sie die Leertaste, um fortzufahren!",
            );
            trial.stimulus = `<div style="color: black; font-size: 30px;">${text}</div>`;
        },
        on_finish: function () {
            PRMS.ctrl = 1;
            PRMS.cblk += 1;
        },
        post_trial_gap: 500,
    };
}

////////////////////////////////////////////////////////////////////////
//                     End Manipulation Check                         //
////////////////////////////////////////////////////////////////////////

function generate_manip_check_trials() {
    "use strict";
    const chosen_ids = shuffle(ALL_CONCEPT_IDS).slice(0, PRMS.n_manip_check);
    const half = Math.floor(PRMS.n_manip_check / 2);
    const trials = chosen_ids.map((id, idx) => {
        const lang = idx < half ? "eng" : "ger";
        const item = WORDS_BY_ID[id][lang];
        return {
            target_id: item.id,
            target_word: item.display,
            target_lang: lang,
            target_len: item.display_len,
            target_freq: item.frequency,
            target_living: item.living,
            target_size: item.size,
            target_cat: item[TASK],
        };
    });
    return shuffle(trials);
}

const MANIP_CHECK_INTRO = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    choices: [" "],
    stimulus: generate_formatted_html({
        text: `Fast geschafft!<br><br>
Zum Abschluss bitten wir Sie, noch ${PRMS.n_manip_check} einzelne Wörter in Ruhe und sorgfältig zu kategorisieren.<br>
Hierbei gibt es keinen Zeitdruck – klicken Sie einfach auf die passende Kategorie.<br><br>
Drücken Sie die Leertaste, um fortzufahren.`,
        align: "center",
        color: "black",
        fontsize: 28,
        bold: true,
    }),
    post_trial_gap: 500,
};

const MANIP_CHECK_TRIAL = {
    type: jsPsychHtmlButtonResponse,
    stimulus: function () {
        const word = jsPsych.evaluateTimelineVariable("target_word");
        return `<div style="font-size: 48px; font-weight: bold; margin-bottom: 40px;">${word}</div>`;
    },
    choices: [CAT_LABELS_DE[CAT_ORDER[0]], CAT_LABELS_DE[CAT_ORDER[1]]],
    data: {
        stim_type: "ls",
        block_type: "manip_check",
        is_prac: 0,
        target_id: jsPsych.timelineVariable("target_id"),
        target_word: jsPsych.timelineVariable("target_word"),
        target_lang: jsPsych.timelineVariable("target_lang"),
        target_len: jsPsych.timelineVariable("target_len"),
        target_freq: jsPsych.timelineVariable("target_freq"),
        target_living: jsPsych.timelineVariable("target_living"),
        target_size: jsPsych.timelineVariable("target_size"),
        target_cat: jsPsych.timelineVariable("target_cat"),
    },
    on_finish: function (dat) {
        const chosen_cat = CAT_ORDER[dat.response];
        const is_correct = chosen_cat === dat.target_cat ? 1 : 0;
        jsPsych.data.addDataToLastTrial({
            date: Date(),
            block_num: PRMS.cblk,
            trial_num: PRMS.ctrl,
            chosen_cat: chosen_cat,
            corr_code: is_correct === 1 ? 1 : 2,
        });
        PRMS.ctrl += 1;
    },
};

////////////////////////////////////////////////////////////////////////
//                     Save Data & Simulation Mode                    //
////////////////////////////////////////////////////////////////////////

const IS_LOCAL_HOST = ["localhost", "127.0.0.1", "[::1]", ""].includes(window.location.hostname);
const RAW_SIMULATE = jsPsych.data.urlVariables().simulate;
const SIMULATION_MODE =
    IS_LOCAL_HOST && (RAW_SIMULATE === "data-only" || RAW_SIMULATE === "visual") ? RAW_SIMULATE : null;

const DIR_NAME = get_dir_name();
const EXP_NAME = get_file_name();
const VP_NUM = get_time();

function save() {
    "use strict";
    const mc_trials = jsPsych.data.get().filter({ block_type: "manip_check" });
    const mc_score = mc_trials.filter({ corr_code: 1 }).count();

    jsPsych.data.addProperties({
        vp_num: VP_NUM,
        manip_check_score: mc_score,
        manip_check_pass: mc_score >= 7 ? 1 : 0,
    });

    const data_fn = `${DIR_NAME}data/version${VERSION}/${EXP_NAME}_${VP_NUM}`;
    const interaction_fn = `${DIR_NAME}interaction_data/version${VERSION}/${EXP_NAME}_interaction_${VP_NUM}`;
    save_data_server("/Common8+/write_data.php", data_fn, { stim_type: "ls" });
    save_interaction_data("/Common8+/write_data.php", interaction_fn);
    if (SIMULATION_MODE) {
        save_data_local(data_fn, { stim_type: "ls" });
    }
}

const SAVE_DATA = {
    type: jsPsychCallFunction,
    func: save,
    post_trial_gap: 1000,
};

////////////////////////////////////////////////////////////////////////
//                    Generate and Run Experiment                     //
////////////////////////////////////////////////////////////////////////

function generate_exp() {
    "use strict";
    let exp = [];

    if (!SIMULATION_MODE) {
        exp.push(fullscreen(true));
        exp.push(browser_check(CANVAS_SIZE));
        exp.push(WELCOME_INSTRUCTIONS);
        exp.push(vp_info_form("/Common8+/vpInfoForm_de.html"));
        exp.push(resize_browser("de_sie"));
        exp.push(mouse_cursor(false));
        exp.push(TASK_INSTRUCTIONS);
    }

    const total_prac_blocks = PRMS.n_prac_pairs * 2;
    const total_exp_blocks = PRMS.n_exp_pairs * 2;

    // 1. Practice pair (1 Free + 1 yoked Forced)
    let prac_blk_display = 1;
    for (let p = 0; p < PRMS.n_prac_pairs; p++) {
        // Practice Free
        exp.push(make_block_start(prac_blk_display, total_prac_blocks, "free", true));
        exp.push({
            timeline: [FIXATION_CROSS, FREE_STIMULUS, CONDITIONAL_ERROR_FEEDBACK, ITI],
            timeline_variables: generate_free_block_trials(PRMS.ntrls_prac, true),
        });
        exp.push(make_block_feedback(prac_blk_display, total_prac_blocks, true));
        prac_blk_display += 1;

        // Practice Forced (yoked)
        exp.push(make_block_start(prac_blk_display, total_prac_blocks, "forced", true));
        exp.push({
            timeline: [FIXATION_CROSS, FORCED_STIMULUS, CONDITIONAL_ERROR_FEEDBACK, ITI],
            timeline_variables: Array.from({ length: PRMS.ntrls_prac }, (_, i) => ({ yoked_idx: i })),
        });
        exp.push(make_block_feedback(prac_blk_display, total_prac_blocks, true));
        prac_blk_display += 1;
    }

    exp.push(PRACTICE_END_SCREEN);

    // 2. Experimental pairs (6 Free + 6 yoked Forced = 12 blocks)
    let exp_blk_display = 1;
    for (let pair = 0; pair < PRMS.n_exp_pairs; pair++) {
        // Experimental Free
        exp.push(make_block_start(exp_blk_display, total_exp_blocks, "free", false));
        exp.push({
            timeline: [FIXATION_CROSS, FREE_STIMULUS, CONDITIONAL_ERROR_FEEDBACK, ITI],
            timeline_variables: generate_free_block_trials(PRMS.ntrls_exp, false),
        });
        exp.push(make_block_feedback(exp_blk_display, total_exp_blocks, false));
        exp_blk_display += 1;

        // Experimental Forced (yoked)
        exp.push(make_block_start(exp_blk_display, total_exp_blocks, "forced", false));
        exp.push({
            timeline: [FIXATION_CROSS, FORCED_STIMULUS, CONDITIONAL_ERROR_FEEDBACK, ITI],
            timeline_variables: Array.from({ length: PRMS.ntrls_exp }, (_, i) => ({ yoked_idx: i })),
        });
        exp.push(make_block_feedback(exp_blk_display, total_exp_blocks, false));
        exp_blk_display += 1;
    }

    // 3. End Manipulation Check (10 random words)
    if (!SIMULATION_MODE) {
        exp.push(mouse_cursor(true));
        exp.push(MANIP_CHECK_INTRO);
    }
    exp.push({
        timeline: [MANIP_CHECK_TRIAL],
        timeline_variables: generate_manip_check_trials(),
    });

    // 4. Save & End
    exp.push(SAVE_DATA);
    if (!SIMULATION_MODE) {
        exp.push(
            end_message(
                "de_sie",
                "<h2>Das Experiment ist beendet. Vielen Dank für Ihre Teilnahme!</h2>" +
                    "<h2>Drücken Sie eine beliebige Taste, um das Experiment zu beenden.</h2>",
            ),
        );
        exp.push(fullscreen(false));
    }

    return exp;
}

const EXP = generate_exp();

if (SIMULATION_MODE) {
    jsPsych.simulate(EXP, SIMULATION_MODE);
} else {
    jsPsych.run(EXP);
}

