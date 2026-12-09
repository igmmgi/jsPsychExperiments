// Gesture Conflict Exp 4.2
//
// Participants always respond to the VOICE (Ja/Nein)
// Inducer items: Head gestures (manipulated across experiment halves: MC vs. MI)
// Diagnostic items: Thumb gestures (unbiased: 50% congruent, 50% incongruent in both halves)
// Catch trials: Voice-face gender mismatch videos (NoGo, ~10% of trials)
//
// Version 1: MC first half -> MI second half
// Version 2: MI first half -> MC second half
//
// Response keys (F/J) are randomly assigned per participant

////////////////////////////////////////////////////////////////////////
//         Initialize JsPsych and Define Canvas Properties            //
////////////////////////////////////////////////////////////////////////

const jsPsych = initJsPsych({
    on_finish: function () {},
});

const CANVAS_COLOUR = "rgba(255, 255, 255, 1)";
const CANVAS_SIZE = [720, 1280];

// Experiment Parameters
const PRMS = {
    ntrls_prac: 32, // 20 inducer (10 F, 10 M) + 8 diagnostic (4 F, 4 M) + 4 catch (2 F, 2 M)
    ntrls_exp: 62, // 40 inducer (20 F, 20 M) + 16 diagnostic (8 F, 8 M) + 6 catch (3 F, 3 M) -> ~9.7% catch
    ncatch_prac: 4, // 2 F-face, 2 M-face catch trials per practice block
    ncatch_exp: 6, // 3 F-face, 3 M-face catch trials per experimental block (~9.7% of 62 trials)
    nblks_prac: 2, // 1 practice block per half
    nblks_exp: 8, // 4 experimental blocks per half
    n_videos_per_type_speaker: 2, // distinct videos for comp and incomp per speaker
    fix_size: 15, // size of fixation cross
    fix_width: 5, // width of fixation cross
    fix_colour: "black", // colour of fixation cross
    fix_duration: 500, // duration of fixation cross
    feedback_duration: [500, 1500, 1500, 1500], // feedback duration (correct, incorrect, too slow, too fast)
    too_slow: 3350,
    too_fast: 350,
    feedback_text: ["Richtig!", "Falsch!", "Zu langsam!", "Zu schnell!"],
    iti: 500, // duration of inter-trial-interval
    feedback_font: "50px Arial",
    resp_keys: ["F", "J"],
    resp_mapping: shuffle(["Nein", "Ja"]), // no/yes randomly assigned to left/right keys
    video_scale: 1,
    ctrl: 1,
    cblk: 1,
};

// 2 versions (counterbalancing order of MC vs MI halves)
const URL_VERSION = Number(jsPsych.data.urlVariables().version);
const VERSION = [1, 2].includes(URL_VERSION) ? URL_VERSION : 1;
jsPsych.data.addProperties({
    version: VERSION,
    series: "ListWideInduceDiagnostic",
    experiment: "Exp4.2",
    inducer_modality: "Head",
    diagnostic_modality: "Thumb",
    order: VERSION === 1 ? "MC_first" : "MI_first",
    resp_mapping: `${PRMS.resp_keys[0]}=${PRMS.resp_mapping[0]}, ${PRMS.resp_keys[1]}=${PRMS.resp_mapping[1]}`,
});

/* show declaration of consent */
const check_consent_form = function (elem) {
    if (document.getElementById("consent_checkbox").checked) {
        return true;
    } else {
        alert(
            "Vielen Dank für Ihr Interesse an unserem Experiment. Wenn Sie teilnehmen möchten, geben Sie uns bitte Ihr Einverständnis.",
        );
        return false;
    }
};

const HTML_CONSENT_FORM = {
    type: jsPsychExternalHtml,
    url: "consent.html",
    cont_btn: "start_experiment",
    check_fn: check_consent_form,
};

////////////////////////////////////////////////////////////////////////
//                      Experiment Instructions                       //
////////////////////////////////////////////////////////////////////////
const WELCOME_INSTRUCTIONS = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    stimulus: generate_formatted_html({
        text: `Willkommen zu unserem Experiment:<br><br>
Die Teilnahme ist freiwillig, Sie dürfen das Experiment jederzeit abbrechen.
Bitte stellen Sie sicher, dass Sie sich in einer ruhigen Umgebung befinden und genügend Zeit haben,
um das Experiment durchzuführen. Wir bitten Sie, die nächsten ca. <u>30</u> Minuten konzentriert zu arbeiten.<br><br>
Informationen zur Versuchspersonenstunde erhalten Sie nach dem Experiment.
Bei Fragen oder Problemen wenden Sie sich bitte an:<br><br>
samuel.sonntag@uni-tuebingen.de<br><br>
Drücken Sie die Leertaste, um fortzufahren.`,
        align: "left",
        color: "black",
        fontsize: 30,
        bold: true,
    }),
    choices: [" "],
    post_trial_gap: 1000,
};

const AUDIO_INSTRUCTIONS = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    stimulus: generate_formatted_html({
        text: `Das Experiment enthält Videos mit Audio-Inhalten. Bitte stellen Sie daher jetzt Ihre Lautsprecher an 
oder setzen Sie Ihre Kopfhörer auf.<br><br>
Es ist entscheidend, dass die Lautsprecher bzw. Kopfhörer während 
des gesamten Experiments angestellt sind. Wir bitten Sie, dies unbedingt zu beachten!<br><br>
Drücken Sie die Leertaste, um fortzufahren.`,
        align: "left",
        color: "black",
        fontsize: 30,
        bold: true,
    }),
    choices: [" "],
    post_trial_gap: 1000,
};

const MAPPING_INSTRUCTIONS = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    stimulus: generate_formatted_html({
        text: `Sie werden im folgenden Experiment in jedem Trial eine Antwort
geben müssen. Dafür sollen Sie die ${PRMS.resp_keys[0]}-Taste und die ${PRMS.resp_keys[1]}-Taste 
Ihrer Tastatur verwenden.<br><br>
Verwenden Sie dafür bitte Ihre beiden Zeigefinger wie folgt:<br><br>
${PRMS.resp_keys[0]}-Taste = Linker Zeigefinger 
&ensp;&ensp;
${PRMS.resp_keys[1]}-Taste = Rechter Zeigefinger<br><br>
Drücken Sie die Leertaste, um fortzufahren.`,
        align: "left",
        color: "black",
        fontsize: 30,
        bold: true,
    }),
    choices: [" "],
    post_trial_gap: 1000,
};

const TASK_INSTRUCTIONS = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    stimulus: generate_formatted_html({
        text: `Im folgenden Experiment wird Ihnen in jedem Trial ein kurzes Video präsentiert.<br><br>
Ihre Aufgabe ist es zu beurteilen, ob die Person im Video das Wort <b>JA</b> oder <b>NEIN</b> spricht.<br><br>
<b>WICHTIG:</b> Wenn jedoch die Stimme <b>nicht</b> zum Geschlecht der Person im Video passt
(z.B. eine männliche Stimme bei einer Frau oder eine weibliche Stimme bei einem Mann),
dann drücken Sie <b>KEINE Taste</b> und warten Sie einfach ab!<br><br>
Ansonsten reagieren Sie bitte so schnell und so korrekt wie möglich:<br><br>
${PRMS.resp_keys[0]}-Taste = ${PRMS.resp_mapping[0]}
&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp; 
${PRMS.resp_keys[1]}-Taste = ${PRMS.resp_mapping[1]}<br><br>
Drücken Sie die Leertaste, um fortzufahren.`,
        align: "left",
        color: "black",
        fontsize: 30,
        bold: true,
    }),
    choices: [" "],
    post_trial_gap: 1000,
};

const BLOCK_START = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    choices: [" "],
    stimulus: null,
    on_start: function (trial) {
        trial.stimulus = generate_formatted_html({
            text: `Block ${PRMS.cblk} von ${PRMS.nblks_prac + PRMS.nblks_exp}<br><br>
Entscheiden Sie: Sagt die Person JA oder NEIN?<br><br>
<b>AUSNAHME:</b> Wenn Stimme und Geschlecht der Person <u>nicht</u> zusammenpassen, <u>keine</u> Taste drücken!<br><br>
${PRMS.resp_keys[0]}-Taste = ${PRMS.resp_mapping[0]}
&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp;&ensp; 
${PRMS.resp_keys[1]}-Taste = ${PRMS.resp_mapping[1]}<br><br>
Drücken Sie die Leertaste, um fortzufahren.`,
            align: "center",
            color: "black",
            fontsize: 30,
            bold: true,
        });
    },
    post_trial_gap: 1000,
};

const MID_EXPERIMENT_BREAK = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    choices: [" "],
    stimulus: generate_formatted_html({
        text: `Sie haben die erste Hälfte des Experiments geschafft!<br><br>
Nutzen Sie diese Gelegenheit für eine kurze Pause.<br><br>
Wenn Sie bereit sind für die zweite Hälfte, drücken Sie die Leertaste, um fortzufahren.`,
        align: "center",
        color: "black",
        fontsize: 30,
        bold: true,
    }),
    post_trial_gap: 1000,
};

////////////////////////////////////////////////////////////////////////
//                              Stimuli                               //
////////////////////////////////////////////////////////////////////////

const VIDEOS_INDUCE_HEAD = [
    "../../videos/F/Deutsch/Kopf/JaKopfJa_f_processed.mp4",
    "../../videos/F/Deutsch/Kopf/JaKopfNein_f_processed.mp4",
    "../../videos/F/Deutsch/Kopf/NeinKopfJa_f_processed.mp4",
    "../../videos/F/Deutsch/Kopf/NeinKopfNein_f_processed.mp4",
    "../../videos/M/Deutsch/Kopf/JaKopfJa_m_processed.mp4",
    "../../videos/M/Deutsch/Kopf/JaKopfNein_m_processed.mp4",
    "../../videos/M/Deutsch/Kopf/NeinKopfJa_m_processed.mp4",
    "../../videos/M/Deutsch/Kopf/NeinKopfNein_m_processed.mp4",
];

const VIDEOS_DIAGNOSTIC_THUMB = [
    "../../videos/F/Deutsch/Daumen/JaDaumenHoch_f_processed.mp4",
    "../../videos/F/Deutsch/Daumen/JaDaumenRunter_f_processed.mp4",
    "../../videos/F/Deutsch/Daumen/NeinDaumenHoch_f_processed.mp4",
    "../../videos/F/Deutsch/Daumen/NeinDaumenRunter_f_processed.mp4",
    "../../videos/M/Deutsch/Daumen/JaDaumenHoch_m_processed.mp4",
    "../../videos/M/Deutsch/Daumen/JaDaumenRunter_m_processed.mp4",
    "../../videos/M/Deutsch/Daumen/NeinDaumenHoch_m_processed.mp4",
    "../../videos/M/Deutsch/Daumen/NeinDaumenRunter_m_processed.mp4",
];

const VIDEOS_CATCH = [
    "../../videos/GENDER_MISMATCH/sp_aff_hand_aff_f_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_aff_hand_neg_f_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_neg_hand_aff_f_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_neg_hand_neg_f_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_aff_head_aff_f_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_aff_head_neg_f_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_neg_head_aff_f_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_neg_head_neg_f_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_aff_hand_aff_m_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_aff_hand_neg_m_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_neg_hand_aff_m_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_neg_hand_neg_m_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_aff_head_aff_m_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_aff_head_neg_m_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_neg_head_aff_m_processed.mp4",
    "../../videos/GENDER_MISMATCH/sp_neg_head_neg_m_processed.mp4",
];

const PRELOAD_VIDEOS = {
    type: jsPsychPreload,
    video: VIDEOS_INDUCE_HEAD.concat(VIDEOS_DIAGNOSTIC_THUMB, VIDEOS_CATCH),
};

////////////////////////////////////////////////////////////////////////
//                           Exp Canvas Parts                         //
////////////////////////////////////////////////////////////////////////

function canvas_style(ctx) {
    ctx.fillStyle = CANVAS_COLOUR;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2);
    return ctx;
}

function draw_fixation(c) {
    "use strict";
    let ctx = c.getContext("2d");
    ctx = canvas_style(ctx);

    ctx.lineWidth = PRMS.fix_width;
    ctx.strokeStyle = PRMS.fix_colour;
    ctx.moveTo(-PRMS.fix_size, 0);
    ctx.lineTo(PRMS.fix_size, 0);
    ctx.stroke();
    ctx.moveTo(0, -PRMS.fix_size);
    ctx.lineTo(0, PRMS.fix_size);
    ctx.stroke();
}

const FIXATION_CROSS = {
    type: jsPsychCanvasKeyboardResponse,
    stimulus: draw_fixation,
    canvas_size: CANVAS_SIZE,
    response_ends_trial: false,
    trial_duration: PRMS.fix_duration,
};

const PLAY_VIDEO = {
    type: jsPsychVideoKeyboardResponse,
    stimulus: [],
    data: {
        stim_type: "gc",
        item_type: jsPsych.timelineVariable("item_type"),
        stim_modality: jsPsych.timelineVariable("stim_modality"),
        video: jsPsych.timelineVariable("video"),
        resp_modality: jsPsych.timelineVariable("resp_modality"),
        voice: jsPsych.timelineVariable("voice"),
        gesture: jsPsych.timelineVariable("gesture"),
        comp: jsPsych.timelineVariable("comp"),
        aff_neg: jsPsych.timelineVariable("aff_neg"),
        correct_key: jsPsych.timelineVariable("correct_key"),
        half_congruency: jsPsych.timelineVariable("half_congruency"),
        proportion_condition: jsPsych.timelineVariable("proportion_condition"),
        exp_half: jsPsych.timelineVariable("exp_half"),
        gender: jsPsych.timelineVariable("gender"),
        voice_gender: jsPsych.timelineVariable("voice_gender"),
    },
    width: Math.round(960 * PRMS.video_scale),
    height: Math.round(540 * PRMS.video_scale),
    on_start: function (trial) {
        "use strict";
        trial.stimulus = [jsPsych.evaluateTimelineVariable("video")];
    },
    choices: PRMS.resp_keys,
    response_ends_trial: true,
    wait_for_key_release: true,
    trial_ends_after_video: false,
    trial_duration: PRMS.too_slow,
    on_finish: function () {
        code_trial();
        PRMS.ctrl += 1;
    },
};

function code_trial() {
    "use strict";

    let dat = jsPsych.data.get().last(1).values()[0];

    let corr_code = 0;

    if (dat.correct_key === null) {
        // CATCH TRIAL (NoGo)
        if (dat.response === null) {
            corr_code = 1; // correct NoGo
        } else {
            corr_code = 2; // false alarm
        }
    } else {
        // NORMAL TRIAL (Go)
        dat.rt = dat.rt !== null ? dat.rt : PRMS.too_slow;
        let correct_key = jsPsych.pluginAPI.compareKeys(dat.response, dat.correct_key);

        if (correct_key && dat.rt > PRMS.too_fast && dat.rt < PRMS.too_slow) {
            corr_code = 1; // correct
        } else if (!correct_key && dat.response !== null && dat.rt > PRMS.too_fast && dat.rt < PRMS.too_slow) {
            corr_code = 2; // choice error
        } else if (dat.rt >= PRMS.too_slow) {
            corr_code = 3; // too slow
        } else if (dat.rt <= PRMS.too_fast) {
            corr_code = 4; // too fast
        }
    }

    jsPsych.data.addDataToLastTrial({
        date: Date(),
        block_num: PRMS.cblk,
        trial_num: PRMS.ctrl,
        corr_code: corr_code,
    });
}

function draw_trial_feedback(c, args) {
    "use strict";
    let ctx = c.getContext("2d");
    ctx = canvas_style(ctx);

    ctx.font = PRMS.feedback_font;
    ctx.textAlign = "center";
    ctx.fillStyle = "black";
    ctx.fillText(`${args.feedback_text}`, 0, 15);
}

const TRIAL_FEEDBACK = {
    type: jsPsychCanvasKeyboardResponse,
    stimulus: draw_iti,
    canvas_size: CANVAS_SIZE,
    response_ends_trial: false,
    trial_duration: 0,
    on_start: function (trial) {
        let dat = jsPsych.data.get().last(1).values()[0];
        trial.trial_duration = PRMS.feedback_duration[dat.corr_code - 1];
        trial.stimulus = function (c) {
            draw_trial_feedback(c, { feedback_text: PRMS.feedback_text[dat.corr_code - 1] });
        };
    },
};

const BLOCK_FEEDBACK = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: "",
    choices: [" "],
    response_ends_trial: true,
    on_start: function (trial) {
        let block_dvs = calculate_block_performance({
            filter_options: { stim_type: "gc", block_num: PRMS.cblk },
        });
        let text = block_feedback_text(
            PRMS.cblk,
            PRMS.nblks_prac + PRMS.nblks_exp,
            block_dvs.mean_rt,
            block_dvs.error_rate,
            "de",
        );
        text = text.replace("Drücke eine beliebige Taste, um fortzufahren!", "Drücken Sie die Leertaste, um fortzufahren!");
        trial.stimulus = `<div style="color: black; font-size:30px;">${text}</div>`;
    },
    on_finish: function () {
        PRMS.ctrl = 1;
        PRMS.cblk += 1;
    },
    post_trial_gap: 1000,
};

function draw_iti(c) {
    "use strict";
    let ctx = c.getContext("2d");
    canvas_style(ctx);
}

const ITI = {
    type: jsPsychCanvasKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    stimulus: draw_iti,
    response_ends_trial: false,
    trial_duration: PRMS.iti,
};

////////////////////////////////////////////////////////////////////////
//                        Trial Tables Creation                       //
////////////////////////////////////////////////////////////////////////

// prettier-ignore
const TRIAL_TABLE_INDUCE = [
    { video: VIDEOS_INDUCE_HEAD[0], item_type: "inducer", stim_modality: "head", resp_modality: "voice", voice: "yes", gesture: "yes", comp: "comp", aff_neg: "aff", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Ja")], gender: "F", voice_gender: "F" },
    { video: VIDEOS_INDUCE_HEAD[1], item_type: "inducer", stim_modality: "head", resp_modality: "voice", voice: "yes", gesture: "no", comp: "incomp", aff_neg: "aff", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Ja")], gender: "F", voice_gender: "F" },
    { video: VIDEOS_INDUCE_HEAD[2], item_type: "inducer", stim_modality: "head", resp_modality: "voice", voice: "no", gesture: "yes", comp: "incomp", aff_neg: "neg", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Nein")], gender: "F", voice_gender: "F" },
    { video: VIDEOS_INDUCE_HEAD[3], item_type: "inducer", stim_modality: "head", resp_modality: "voice", voice: "no", gesture: "no", comp: "comp", aff_neg: "neg", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Nein")], gender: "F", voice_gender: "F" },
    { video: VIDEOS_INDUCE_HEAD[4], item_type: "inducer", stim_modality: "head", resp_modality: "voice", voice: "yes", gesture: "yes", comp: "comp", aff_neg: "aff", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Ja")], gender: "M", voice_gender: "M" },
    { video: VIDEOS_INDUCE_HEAD[5], item_type: "inducer", stim_modality: "head", resp_modality: "voice", voice: "yes", gesture: "no", comp: "incomp", aff_neg: "aff", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Ja")], gender: "M", voice_gender: "M" },
    { video: VIDEOS_INDUCE_HEAD[6], item_type: "inducer", stim_modality: "head", resp_modality: "voice", voice: "no", gesture: "yes", comp: "incomp", aff_neg: "neg", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Nein")], gender: "M", voice_gender: "M" },
    { video: VIDEOS_INDUCE_HEAD[7], item_type: "inducer", stim_modality: "head", resp_modality: "voice", voice: "no", gesture: "no", comp: "comp", aff_neg: "neg", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Nein")], gender: "M", voice_gender: "M" },
];

// prettier-ignore
const TRIAL_TABLE_DIAGNOSTIC = [
    { video: VIDEOS_DIAGNOSTIC_THUMB[0], item_type: "diagnostic", stim_modality: "thumb", resp_modality: "voice", voice: "yes", gesture: "yes", comp: "comp", aff_neg: "aff", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Ja")], gender: "F", voice_gender: "F" },
    { video: VIDEOS_DIAGNOSTIC_THUMB[1], item_type: "diagnostic", stim_modality: "thumb", resp_modality: "voice", voice: "yes", gesture: "no", comp: "incomp", aff_neg: "aff", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Ja")], gender: "F", voice_gender: "F" },
    { video: VIDEOS_DIAGNOSTIC_THUMB[2], item_type: "diagnostic", stim_modality: "thumb", resp_modality: "voice", voice: "no", gesture: "yes", comp: "incomp", aff_neg: "neg", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Nein")], gender: "F", voice_gender: "F" },
    { video: VIDEOS_DIAGNOSTIC_THUMB[3], item_type: "diagnostic", stim_modality: "thumb", resp_modality: "voice", voice: "no", gesture: "no", comp: "comp", aff_neg: "neg", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Nein")], gender: "F", voice_gender: "F" },
    { video: VIDEOS_DIAGNOSTIC_THUMB[4], item_type: "diagnostic", stim_modality: "thumb", resp_modality: "voice", voice: "yes", gesture: "yes", comp: "comp", aff_neg: "aff", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Ja")], gender: "M", voice_gender: "M" },
    { video: VIDEOS_DIAGNOSTIC_THUMB[5], item_type: "diagnostic", stim_modality: "thumb", resp_modality: "voice", voice: "yes", gesture: "no", comp: "incomp", aff_neg: "aff", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Ja")], gender: "M", voice_gender: "M" },
    { video: VIDEOS_DIAGNOSTIC_THUMB[6], item_type: "diagnostic", stim_modality: "thumb", resp_modality: "voice", voice: "no", gesture: "yes", comp: "incomp", aff_neg: "neg", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Nein")], gender: "M", voice_gender: "M" },
    { video: VIDEOS_DIAGNOSTIC_THUMB[7], item_type: "diagnostic", stim_modality: "thumb", resp_modality: "voice", voice: "no", gesture: "no", comp: "comp", aff_neg: "neg", correct_key: PRMS.resp_keys[PRMS.resp_mapping.indexOf("Nein")], gender: "M", voice_gender: "M" },
];

// prettier-ignore
const TRIAL_TABLE_CATCH = [
    { video: VIDEOS_CATCH[0],  item_type: "catch", stim_modality: "thumb", resp_modality: "voice", voice: "yes", gesture: "yes", comp: "comp",   aff_neg: "aff", correct_key: null, gender: "F", voice_gender: "M" },
    { video: VIDEOS_CATCH[1],  item_type: "catch", stim_modality: "thumb", resp_modality: "voice", voice: "yes", gesture: "no",  comp: "incomp", aff_neg: "aff", correct_key: null, gender: "F", voice_gender: "M" },
    { video: VIDEOS_CATCH[2],  item_type: "catch", stim_modality: "thumb", resp_modality: "voice", voice: "no",  gesture: "yes", comp: "incomp", aff_neg: "neg", correct_key: null, gender: "F", voice_gender: "M" },
    { video: VIDEOS_CATCH[3],  item_type: "catch", stim_modality: "thumb", resp_modality: "voice", voice: "no",  gesture: "no",  comp: "comp",   aff_neg: "neg", correct_key: null, gender: "F", voice_gender: "M" },
    { video: VIDEOS_CATCH[4],  item_type: "catch", stim_modality: "head",  resp_modality: "voice", voice: "yes", gesture: "yes", comp: "comp",   aff_neg: "aff", correct_key: null, gender: "F", voice_gender: "M" },
    { video: VIDEOS_CATCH[5],  item_type: "catch", stim_modality: "head",  resp_modality: "voice", voice: "yes", gesture: "no",  comp: "incomp", aff_neg: "aff", correct_key: null, gender: "F", voice_gender: "M" },
    { video: VIDEOS_CATCH[6],  item_type: "catch", stim_modality: "head",  resp_modality: "voice", voice: "no",  gesture: "yes", comp: "incomp", aff_neg: "neg", correct_key: null, gender: "F", voice_gender: "M" },
    { video: VIDEOS_CATCH[7],  item_type: "catch", stim_modality: "head",  resp_modality: "voice", voice: "no",  gesture: "no",  comp: "comp",   aff_neg: "neg", correct_key: null, gender: "F", voice_gender: "M" },
    { video: VIDEOS_CATCH[8],  item_type: "catch", stim_modality: "thumb", resp_modality: "voice", voice: "yes", gesture: "yes", comp: "comp",   aff_neg: "aff", correct_key: null, gender: "M", voice_gender: "F" },
    { video: VIDEOS_CATCH[9],  item_type: "catch", stim_modality: "thumb", resp_modality: "voice", voice: "yes", gesture: "no",  comp: "incomp", aff_neg: "aff", correct_key: null, gender: "M", voice_gender: "F" },
    { video: VIDEOS_CATCH[10], item_type: "catch", stim_modality: "thumb", resp_modality: "voice", voice: "no",  gesture: "yes", comp: "incomp", aff_neg: "neg", correct_key: null, gender: "M", voice_gender: "F" },
    { video: VIDEOS_CATCH[11], item_type: "catch", stim_modality: "thumb", resp_modality: "voice", voice: "no",  gesture: "no",  comp: "comp",   aff_neg: "neg", correct_key: null, gender: "M", voice_gender: "F" },
    { video: VIDEOS_CATCH[12], item_type: "catch", stim_modality: "head",  resp_modality: "voice", voice: "yes", gesture: "yes", comp: "comp",   aff_neg: "aff", correct_key: null, gender: "M", voice_gender: "F" },
    { video: VIDEOS_CATCH[13], item_type: "catch", stim_modality: "head",  resp_modality: "voice", voice: "yes", gesture: "no",  comp: "incomp", aff_neg: "aff", correct_key: null, gender: "M", voice_gender: "F" },
    { video: VIDEOS_CATCH[14], item_type: "catch", stim_modality: "head",  resp_modality: "voice", voice: "no",  gesture: "yes", comp: "incomp", aff_neg: "neg", correct_key: null, gender: "M", voice_gender: "F" },
    { video: VIDEOS_CATCH[15], item_type: "catch", stim_modality: "head",  resp_modality: "voice", voice: "no",  gesture: "no",  comp: "comp",   aff_neg: "neg", correct_key: null, gender: "M", voice_gender: "F" },
];

// Shuffled without-replacement bags per face gender so all 16 mismatch videos
// are sampled evenly (across 8 exp blocks: 24 F + 24 M = every video exactly 3x)
const CATCH_BAGS = {
    prac: { F: [], M: [] },
    exp: { F: [], M: [] },
};

function draw_catch_trials(gender, n, is_prac, condition, exp_half) {
    "use strict";
    const phase = is_prac ? "prac" : "exp";
    let bag = CATCH_BAGS[phase][gender];
    let drawn = [];
    for (let i = 0; i < n; i++) {
        if (bag.length === 0) {
            bag = shuffle(TRIAL_TABLE_CATCH.filter((t) => t.gender === gender));
            CATCH_BAGS[phase][gender] = bag;
        }
        drawn.push({ ...bag.pop(), half_congruency: condition, proportion_condition: condition, exp_half: exp_half });
    }
    return drawn;
}

function create_block_trials(condition, is_prac, exp_half) {
    "use strict";
    let trials = [];

    // Inducer counts per speaker:
    // Exp: 20 per speaker -> 16 major (8 per video), 4 minor (2 per video) = 80/20 ratio
    // Prac: 10 per speaker -> 8 major (4 per video), 2 minor (1 per video) = 80/20 ratio
    const n_inducer_major = is_prac ? 8 : 16;
    const n_inducer_minor = is_prac ? 2 : 4;

    // Diagnostic counts per speaker:
    // Exp: 8 per speaker -> 4 comp (2 per video), 4 incomp (2 per video) = 50/50 ratio
    // Prac: 4 per speaker -> 2 comp (1 per video), 2 incomp (1 per video) = 50/50 ratio
    const n_diag_comp = is_prac ? 2 : 4;
    const n_diag_incomp = is_prac ? 2 : 4;

    // Catch counts per speaker (face gender):
    // Exp: 3 per speaker -> 6 catch of 62 trials (~9.7%)
    // Prac: 2 per speaker -> 4 catch of 32 trials (12.5%)
    const n_catch_per_gender = (is_prac ? PRMS.ncatch_prac : PRMS.ncatch_exp) / 2;

    for (let gender of ["F", "M"]) {
        // 1. INDUCER TRIALS
        let ind_comp = TRIAL_TABLE_INDUCE.filter((t) => t.comp === "comp" && t.gender === gender);
        let ind_incomp = TRIAL_TABLE_INDUCE.filter((t) => t.comp === "incomp" && t.gender === gender);

        let ind_major = condition === "MC" ? ind_comp : ind_incomp;
        let ind_minor = condition === "MC" ? ind_incomp : ind_comp;

        ind_major = ind_major.map((t) => ({ ...t, half_congruency: condition, proportion_condition: condition, exp_half: exp_half }));
        ind_minor = ind_minor.map((t) => ({ ...t, half_congruency: condition, proportion_condition: condition, exp_half: exp_half }));

        let reps_major = n_inducer_major / PRMS.n_videos_per_type_speaker;
        let reps_minor = n_inducer_minor / PRMS.n_videos_per_type_speaker;

        for (let i = 0; i < reps_major; i++) trials = trials.concat(ind_major);
        for (let i = 0; i < reps_minor; i++) trials = trials.concat(ind_minor);

        // 2. DIAGNOSTIC PROBE TRIALS (Unbiased 50/50 in both halves)
        let diag_comp = TRIAL_TABLE_DIAGNOSTIC.filter((t) => t.comp === "comp" && t.gender === gender);
        let diag_incomp = TRIAL_TABLE_DIAGNOSTIC.filter((t) => t.comp === "incomp" && t.gender === gender);

        diag_comp = diag_comp.map((t) => ({ ...t, half_congruency: condition, proportion_condition: condition, exp_half: exp_half }));
        diag_incomp = diag_incomp.map((t) => ({ ...t, half_congruency: condition, proportion_condition: condition, exp_half: exp_half }));

        let reps_diag_comp = n_diag_comp / PRMS.n_videos_per_type_speaker;
        let reps_diag_incomp = n_diag_incomp / PRMS.n_videos_per_type_speaker;

        for (let i = 0; i < reps_diag_comp; i++) trials = trials.concat(diag_comp);
        for (let i = 0; i < reps_diag_incomp; i++) trials = trials.concat(diag_incomp);

        // 3. CATCH TRIALS (Voice-face gender mismatch, NoGo)
        trials = trials.concat(draw_catch_trials(gender, n_catch_per_gender, is_prac, condition, exp_half));
    }

    return shuffle(trials);
}

////////////////////////////////////////////////////////////////////////
//                       Surveys & Debriefing                         //
////////////////////////////////////////////////////////////////////////

const AUDIO_QUESTION_EXPLANATION = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    stimulus: generate_formatted_html({
        text: `Fast geschafft! Wir haben nur noch ein paar letzte Fragen. In der 
Folge möchten wir von Ihnen wissen, ob Sie zu einem Zeitpunkt des Experiments
Ihren Ton ausgeschaltet haben, die Videos nicht angeschaut haben, oder ob 
technische Probleme auftraten.<br><br>
<u><i>Ihre Antwort hat keine Auswirkung auf Ihre Vergütung.</i></u><br><br>
Seien Sie daher bitte ehrlich in Ihrer Antwort, damit wir Ihren Datensatz 
gegebenenfalls von der Auswertung ausschließen können.<br><br>
Drücken Sie die Leertaste, um fortzufahren.`,
        align: "left",
        color: "black",
        fontsize: 30,
        bold: true,
    }),
    choices: [" "],
    post_trial_gap: 1000,
};

const PRACTICE_QUESTION_EXPLANATION = {
    type: jsPsychHtmlKeyboardResponse,
    canvas_size: CANVAS_SIZE,
    stimulus: generate_formatted_html({
        text: `Sie haben die Übungsphase abgeschlossen!<br><br>
Bevor das eigentliche Experiment beginnt, möchten wir kurz von Ihnen wissen, 
ob Sie bisher Ihren Ton ausgeschaltet haben, die Videos nicht beobachtet haben, 
oder ob technische Probleme auftraten.<br><br>
<u><i>Ihre Antwort hat keine Auswirkung auf Ihre Vergütung.</i></u><br><br>
Seien Sie daher bitte ehrlich in Ihrer Antwort, damit wir Ihren Datensatz 
gegebenenfalls von der Auswertung ausschließen können.<br><br>
Drücken Sie die Leertaste, um fortzufahren.`,
        align: "left",
        color: "black",
        fontsize: 30,
        bold: true,
    }),
    choices: [" "],
    post_trial_gap: 1000,
};

const AUDIO_QUESTION = {
    type: jsPsychSurvey,
    survey_json: {
        title: "Abschließende Fragen",
        showQuestionNumbers: "off",
        elements: [
            {
                type: "radiogroup",
                name: "AudioQuestion",
                isRequired: true,
                title: "Haben Sie zu einem beliebigen Zeitpunkt des Experiments den Ton abgestellt?",
                choices: ["Ja", "Nein"],
            },
            {
                type: "radiogroup",
                name: "VideoQuestion",
                isRequired: true,
                title: "Haben Sie zu einem beliebigen Zeitpunkt des Experiments das Video nicht angeschaut?",
                choices: ["Ja", "Nein"],
            },
            {
                type: "radiogroup",
                name: "TechnicalQuestion",
                isRequired: true,
                title: "Hatten Sie bei vielen Trials (mindestens 10 Trials pro Block) während der Teilnahme am Experiment technische Probleme (z.B. Video spielt nicht ab, kein Ton oder stark verzögerter Start der Wiedergabe)?",
                choices: ["Ja", "Nein"],
            },
        ],
    },
    on_finish: function () {
        let dat = jsPsych.data.get().last(1).values()[0];
        jsPsych.data.addProperties({
            audio_question: dat.response ? dat.response["AudioQuestion"] : null,
            video_question: dat.response ? dat.response["VideoQuestion"] : null,
            technical_question: dat.response ? dat.response["TechnicalQuestion"] : null,
            question_rt: dat.rt,
        });
    },
};

// URL variable to toggle simulation mode: e.g., ?simulate=data-only or ?simulate=visual
const IS_LOCAL_HOST = ["localhost", "127.0.0.1", "[::1]", ""].includes(window.location.hostname);
const RAW_SIMULATE = jsPsych.data.urlVariables().simulate;
const SIMULATION_MODE =
    IS_LOCAL_HOST && (RAW_SIMULATE === "data-only" || RAW_SIMULATE === "visual") ? RAW_SIMULATE : null;

const DIR_NAME = get_dir_name();
const EXP_NAME = get_file_name();
const VP_NUM = get_time();

let SESSION_TOKEN = null;
let COMPLETION_RESULT = { ok: false, verified: false, completion_code: null, completion_url: null };
const SESSION_TOKEN_PROMISE =
    typeof start_session_server === "function"
        ? start_session_server("/Common8+/start_session.php", DIR_NAME).then((tok) => {
              SESSION_TOKEN = tok;
              return tok;
          })
        : Promise.resolve(null);

async function save(completion_type = "full") {
    jsPsych.data.addProperties({ vp_num: VP_NUM });

    const data_fn = `${DIR_NAME}data/version${VERSION}/${EXP_NAME}_${VP_NUM}`;
    const interaction_fn = `${DIR_NAME}interaction_data/version${VERSION}/${EXP_NAME}_interaction_${VP_NUM}`;
    await SESSION_TOKEN_PROMISE;
    if (typeof save_data_server_async === "function") {
        COMPLETION_RESULT = await save_data_server_async("/Common8+/write_data.php", data_fn, { stim_type: "gc" }, {
            session_token: SESSION_TOKEN,
            completion_type: completion_type,
        });
    } else {
        save_data_server("/Common8+/write_data.php", data_fn, { stim_type: "gc" });
    }
    save_interaction_data("/Common8+/write_data.php", interaction_fn);
    if (SIMULATION_MODE) {
        save_data_local(data_fn, { stim_type: "gc" });
    }
}

const SAVE_DATA = {
    type: jsPsychCallFunction,
    async: true,
    func: function (done) {
        save("full").finally(done);
    },
    post_trial_gap: 1000,
};

const SAVE_DATA_EARLY_EXIT = {
    type: jsPsychCallFunction,
    async: true,
    func: function (done) {
        save("early_exit").finally(done);
    },
    post_trial_gap: 1000,
};

const END_SCREEN = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function () {
        const code_line = COMPLETION_RESULT.completion_code
            ? `<p><strong>Ihr Prolific-Abschlusscode lautet: ${COMPLETION_RESULT.completion_code}</strong></p>` +
              `<p><strong>Mit der Leertaste gelangen Sie zurück zu Prolific, wo Ihnen die Vergütung gutgeschrieben wird.</strong></p>`
            : `<p><strong>Ihre Daten wurden gespeichert. Falls keine automatische Weiterleitung erfolgt, kontaktieren Sie bitte die Versuchsleitung über Prolific.</strong></p>` +
              `<p><strong>Drücken Sie die Leertaste, um das Fenster zu schließen.</strong></p>`;
        return `<p><strong>Experiment beendet! Vielen Dank für Ihre Teilnahme!</strong></p>` + code_line;
    },
    response_ends_trial: true,
    choices: [" "],
    on_finish: function () {
        if (COMPLETION_RESULT.completion_url) {
            window.location.replace(COMPLETION_RESULT.completion_url);
        }
    },
};

const EARLY_EXIT_SCREEN = {
    type: jsPsychHtmlKeyboardResponse,
    stimulus: function () {
        const code_line = COMPLETION_RESULT.completion_code
            ? `<p><strong>Ihr Prolific-Code lautet: ${COMPLETION_RESULT.completion_code}</strong></p>` +
              `<p><strong>Mit der Leertaste gelangen Sie zurück zu Prolific.</strong></p>`
            : `<p><strong>Ihre Daten wurden gespeichert. Bitte kontaktieren Sie die Versuchsleitung über Prolific.</strong></p>` +
              `<p><strong>Drücken Sie die Leertaste, um das Experiment zu beenden.</strong></p>`;
        return (
            `<p><strong>Experiment beendet!</strong></p>` +
            `<p><strong>Da Probleme mit dem Video aufgetreten sind, kann das Experiment leider nicht fortgesetzt werden.</strong></p>` +
            code_line
        );
    },
    response_ends_trial: true,
    choices: [" "],
    on_finish: function () {
        if (COMPLETION_RESULT.completion_url) {
            window.location.replace(COMPLETION_RESULT.completion_url);
        } else {
            jsPsych.abortExperiment("Experiment beendet.");
        }
    },
};

const EARLY_EXIT_CONDITIONAL = {
    timeline: [SAVE_DATA_EARLY_EXIT, EARLY_EXIT_SCREEN],
    conditional_function: function () {
        let last_survey = jsPsych.data.get().last(1).values()[0];
        return last_survey.response && last_survey.response["TechnicalQuestion"] === "Ja";
    },
};

////////////////////////////////////////////////////////////////////////
//                    Generate and run experiment                     //
////////////////////////////////////////////////////////////////////////

function generate_exp() {
    "use strict";

    let exp = [];

    exp.push(HTML_CONSENT_FORM);
    exp.push(fullscreen(true));
    exp.push(browser_check(CANVAS_SIZE));
    exp.push(resize_browser());
    exp.push(welcome_message());
    exp.push(vp_info_form("/Common8+/vpInfoForm_de.html"));
    exp.push(mouse_cursor(false));
    exp.push(PRELOAD_VIDEOS);
    exp.push(WELCOME_INSTRUCTIONS);
    exp.push(AUDIO_INSTRUCTIONS);
    exp.push(MAPPING_INSTRUCTIONS);
    exp.push(TASK_INSTRUCTIONS);

    // Structure: 1 prac + 4 exp (Half 1), then break, then 1 prac + 4 exp (Half 2)
    const first_condition = VERSION === 1 ? "MC" : "MI";
    const second_condition = VERSION === 1 ? "MI" : "MC";

    const blocks = [
        { condition: first_condition, is_prac: true, exp_half: 1 },
        { condition: first_condition, is_prac: false, exp_half: 1 },
        { condition: first_condition, is_prac: false, exp_half: 1 },
        { condition: first_condition, is_prac: false, exp_half: 1 },
        { condition: first_condition, is_prac: false, exp_half: 1 },
        { condition: second_condition, is_prac: true, exp_half: 2 },
        { condition: second_condition, is_prac: false, exp_half: 2 },
        { condition: second_condition, is_prac: false, exp_half: 2 },
        { condition: second_condition, is_prac: false, exp_half: 2 },
        { condition: second_condition, is_prac: false, exp_half: 2 },
    ];

    for (let blk = 0; blk < blocks.length; blk += 1) {
        // Pause between halves before the second practice block
        if (blk === 5) {
            exp.push(MID_EXPERIMENT_BREAK);
        }

        exp.push(BLOCK_START);

        let blk_timeline = {
            timeline: [FIXATION_CROSS, PLAY_VIDEO, TRIAL_FEEDBACK, ITI],
            timeline_variables: create_block_trials(blocks[blk].condition, blocks[blk].is_prac, blocks[blk].exp_half),
        };

        exp.push(blk_timeline);
        exp.push(BLOCK_FEEDBACK);

        // Quality check questions after the very first practice block
        if (blk === 0 && !SIMULATION_MODE) {
            exp.push(mouse_cursor(true));
            exp.push(PRACTICE_QUESTION_EXPLANATION);
            exp.push(AUDIO_QUESTION);
            exp.push(EARLY_EXIT_CONDITIONAL);
            exp.push(mouse_cursor(false));
        }
    }

    // Debriefing and final save (save completes before END_SCREEN is displayed)
    if (!SIMULATION_MODE) {
        exp.push(mouse_cursor(true));
        exp.push(AUDIO_QUESTION_EXPLANATION);
        exp.push(AUDIO_QUESTION);
        exp.push(fullscreen(false));
    }
    exp.push(SAVE_DATA);
    if (!SIMULATION_MODE) {
        exp.push(END_SCREEN);
    }

    return exp;
}

const EXP = generate_exp();

if (SIMULATION_MODE) {
    jsPsych.simulate(EXP, SIMULATION_MODE);
} else {
    jsPsych.run(EXP);
}
